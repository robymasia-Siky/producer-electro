#!/usr/bin/env python3
"""Unlimited offline audio/WAV analyzer for Producer Electro & ACE-Step datasets.

Extracts accurate BPM, musical key/scale (Krumhansl-Schmuckler chroma profile),
duration, sample rate, channels, RMS/Peak/Dynamic Range dBFS, spectral centroid,
brightness, and energy descriptors with ZERO track count limits.

Works with librosa/soundfile when available, falls back cleanly to pure-Python
RIFF WAV parsing + NumPy FFT (or stdlib math when NumPy is absent).
"""

from __future__ import annotations

import argparse
import json
import math
import os
import struct
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

try:
    import numpy as np  # type: ignore

    HAS_NUMPY = True
except Exception:
    np = None
    HAS_NUMPY = False

try:
    import librosa  # type: ignore

    HAS_LIBROSA = True
except Exception:
    librosa = None
    HAS_LIBROSA = False

try:
    import soundfile as sf  # type: ignore

    HAS_SOUNDFILE = True
except Exception:
    sf = None
    HAS_SOUNDFILE = False


NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
# Krumhansl-Schmuckler pitch class profiles (1990)
MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]
MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]


def _rotate_list(vals: List[float], shift: int) -> List[float]:
    n = len(vals)
    shift = shift % n
    return vals[shift:] + vals[:shift]


def _pearson(a: List[float], b: List[float]) -> float:
    n = len(a)
    ma = sum(a) / n
    mb = sum(b) / n
    num = sum((x - ma) * (y - mb) for x, y in zip(a, b))
    da = math.sqrt(sum((x - ma) ** 2 for x in a))
    db = math.sqrt(sum((y - mb) ** 2 for y in b))
    if da <= 1e-12 or db <= 1e-12:
        return 0.0
    return num / (da * db)


def _classify_brightness(centroid_hz: float) -> str:
    if centroid_hz <= 0:
        return "balanced"
    if centroid_hz < 950:
        return "dark"
    if centroid_hz < 1750:
        return "warm"
    if centroid_hz < 2900:
        return "balanced"
    if centroid_hz < 4400:
        return "bright"
    return "crisp"


def _classify_energy(rms_db: float, bpm: float) -> str:
    if rms_db < -24.0 and bpm < 105:
        return "ambient"
    if rms_db < -17.5 or bpm < 112:
        return "chill"
    if rms_db < -12.0 or bpm < 124:
        return "groovy"
    if rms_db < -8.5 and bpm < 138:
        return "energetic"
    return "peak-time"


def _parse_wav_riff_window(
    file_path: str, max_seconds: float = 75.0
) -> Tuple[Optional[List[float]], int, int, int, float]:
    """Read RIFF/WAVE header + center analysis window without loading multi-GB files."""
    with open(file_path, "rb") as f:
        header = f.read(12)
        if len(header) < 12 or header[0:4] != b"RIFF" or header[8:12] != b"WAVE":
            raise ValueError("Not a valid RIFF/WAVE file")

        audio_format = 1
        channels = 2
        sample_rate = 44100
        bits_per_sample = 16
        data_offset = 0
        data_size = 0

        file_size = os.path.getsize(file_path)
        pos = 12
        while pos + 8 <= file_size:
            f.seek(pos)
            ck = f.read(8)
            if len(ck) < 8:
                break
            ck_id = ck[0:4]
            ck_size = struct.unpack("<I", ck[4:8])[0]
            payload_pos = pos + 8

            if ck_id == b"fmt " and ck_size >= 16:
                fmt_bytes = f.read(min(ck_size, 40))
                audio_format, channels, sample_rate, _, _, bits_per_sample = struct.unpack(
                    "<HHIIHH", fmt_bytes[:16]
                )
                if audio_format == 65534 and len(fmt_bytes) >= 26:
                    sub_fmt = struct.unpack("<H", fmt_bytes[24:26])[0]
                    audio_format = sub_fmt
            elif ck_id == b"data":
                data_offset = payload_pos
                data_size = min(ck_size, max(0, file_size - payload_pos))
                break

            pos = payload_pos + ck_size + (ck_size & 1)

        if data_offset <= 0 or sample_rate <= 0 or channels <= 0 or bits_per_sample <= 0:
            raise ValueError("Missing fmt/data chunk in WAV")

        bytes_per_sample = max(1, bits_per_sample // 8)
        frame_bytes = bytes_per_sample * channels
        total_frames = data_size // frame_bytes
        duration_sec = total_frames / float(sample_rate)

        max_frames = int(sample_rate * max_seconds)
        if total_frames <= max_frames:
            start_frame = 0
            read_frames = total_frames
        else:
            # Sample slightly past intro (at 20% mark) where groove & harmony settle
            start_frame = max(0, min(total_frames - max_frames, int(total_frames * 0.2)))
            read_frames = max_frames

        f.seek(data_offset + start_frame * frame_bytes)
        raw = f.read(read_frames * frame_bytes)

    if not raw:
        return [], sample_rate, channels, bits_per_sample, duration_sec

    mono = _decode_pcm_to_mono(raw, audio_format, channels, bits_per_sample)
    return mono, sample_rate, channels, bits_per_sample, duration_sec


def _decode_pcm_to_mono(
    raw: bytes, audio_format: int, channels: int, bits_per_sample: int
) -> Any:
    """Decode raw PCM/Float interleaved bytes into mono [-1, 1] signal."""
    if HAS_NUMPY and np is not None:
        if audio_format == 3 and bits_per_sample == 32:
            arr = np.frombuffer(raw, dtype="<f4")
        elif audio_format == 3 and bits_per_sample == 64:
            arr = np.frombuffer(raw, dtype="<f8").astype(np.float32)
        elif bits_per_sample == 8:
            arr = (np.frombuffer(raw, dtype=np.uint8).astype(np.float32) - 128.0) / 128.0
        elif bits_per_sample == 16:
            arr = np.frombuffer(raw, dtype="<i2").astype(np.float32) / 32768.0
        elif bits_per_sample == 24:
            b = np.frombuffer(raw, dtype=np.uint8)
            usable = (len(b) // 3) * 3
            b = b[:usable].reshape(-1, 3).astype(np.int32)
            signed = b[:, 0] | (b[:, 1] << 8) | (b[:, 2] << 16)
            signed = np.where(signed >= 0x800000, signed - 0x1000000, signed)
            arr = signed.astype(np.float32) / 8388608.0
        elif bits_per_sample == 32:
            arr = np.frombuffer(raw, dtype="<i4").astype(np.float32) / 2147483648.0
        else:
            arr = np.frombuffer(raw, dtype="<i2").astype(np.float32) / 32768.0

        usable_len = (len(arr) // channels) * channels
        if usable_len == 0:
            return np.zeros(0, dtype=np.float32)
        arr = arr[:usable_len].reshape(-1, channels)
        return np.mean(arr, axis=1).astype(np.float32)

    # Pure Python fallback (downsample aggressively for speed if needed)
    bps = max(1, bits_per_sample // 8)
    frame_bytes = bps * channels
    n_frames = len(raw) // frame_bytes
    stride = max(1, n_frames // 200000)
    samples: List[float] = []
    for i in range(0, n_frames, stride):
        base = i * frame_bytes
        acc = 0.0
        for ch in range(channels):
            off = base + ch * bps
            if audio_format == 3 and bits_per_sample == 32:
                val = struct.unpack_from("<f", raw, off)[0]
            elif bits_per_sample == 16:
                val = struct.unpack_from("<h", raw, off)[0] / 32768.0
            elif bits_per_sample == 24:
                b0, b1, b2 = raw[off], raw[off + 1], raw[off + 2]
                v = b0 | (b1 << 8) | (b2 << 16)
                if v & 0x800000:
                    v -= 0x1000000
                val = v / 8388608.0
            elif bits_per_sample == 32:
                val = struct.unpack_from("<i", raw, off)[0] / 2147483648.0
            elif bits_per_sample == 8:
                val = (raw[off] - 128) / 128.0
            else:
                val = 0.0
            acc += val
        samples.append(acc / channels)
    return samples


def _detect_key_numpy(y: Any, sr: int) -> str:
    """Estimate musical key (e.g. 'A minor') via STFT chroma + Krumhansl-Schmuckler."""
    if HAS_LIBROSA and librosa is not None:
        try:
            chroma = librosa.feature.chroma_cqt(y=y, sr=sr)
            chroma_mean = chroma.mean(axis=1).tolist()
        except Exception:
            chroma_mean = _chroma_fft_numpy(y, sr)
    else:
        chroma_mean = _chroma_fft_numpy(y, sr)

    if sum(chroma_mean) <= 1e-9:
        return "Unknown"

    best_score = -999.0
    best_key = "C major"
    for root in range(12):
        maj_r = _pearson(chroma_mean, _rotate_list(MAJOR_PROFILE, 12 - root))
        if maj_r > best_score:
            best_score = maj_r
            best_key = f"{NOTE_NAMES[root]} major"
        min_r = _pearson(chroma_mean, _rotate_list(MINOR_PROFILE, 12 - root))
        if min_r > best_score:
            best_score = min_r
            best_key = f"{NOTE_NAMES[root]} minor"
    return best_key


def _chroma_fft_numpy(y: Any, sr: int) -> List[float]:
    n_fft = 4096
    hop = 2048
    chroma = np.zeros(12, dtype=np.float64)
    if len(y) < n_fft:
        return chroma.tolist()
    win = np.hanning(n_fft).astype(np.float32)
    freqs = np.fft.rfftfreq(n_fft, d=1.0 / sr)
    valid = (freqs >= 55.0) & (freqs <= 2200.0)
    valid_freqs = freqs[valid]
    midi = 69.0 + 12.0 * np.log2(valid_freqs / 440.0)
    pitch_classes = np.mod(np.rint(midi).astype(np.int32), 12)

    max_frames = min(120, (len(y) - n_fft) // hop + 1)
    step = max(1, ((len(y) - n_fft) // hop + 1) // max_frames)
    for idx in range(0, len(y) - n_fft + 1, hop * step):
        seg = y[idx : idx + n_fft] * win
        mag = np.abs(np.fft.rfft(seg))[valid]
        np.add.at(chroma, pitch_classes, mag)
    return chroma.tolist()


def _detect_bpm_numpy(y: Any, sr: int) -> int:
    if HAS_LIBROSA and librosa is not None:
        try:
            tempo, _ = librosa.beat.beat_track(y=y, sr=sr)
            t_val = float(np.atleast_1d(tempo)[0])
            if 55.0 <= t_val <= 200.0:
                return int(round(t_val))
        except Exception:
            pass

    hop = max(128, sr // 172)  # ~172 Hz envelope resolution (~0.5 BPM lag precision)
    win = hop * 8  # ~46ms RMS integration window eliminates sub-bass carrier aliasing
    if len(y) < win + hop * 250:
        return 124
    y2 = y.astype(np.float64) ** 2
    csum = np.cumsum(np.insert(y2, 0, 0.0))
    idx = np.arange(0, len(y) - win, hop)
    env = np.sqrt(np.maximum(0.0, (csum[idx + win] - csum[idx]) / float(win)))
    diff = np.maximum(0.0, np.diff(env, prepend=env[0]))
    diff = diff - np.mean(diff)

    env_sr = sr / float(hop)
    min_bpm = 72
    max_bpm = 178
    best_bpm = 124
    best_score = -1.0

    acf = np.correlate(diff, diff, mode="full")[len(diff) - 1 :]
    n_acf = len(acf)
    for bpm in range(min_bpm, max_bpm + 1):
        lag = int(round((60.0 / bpm) * env_sr))
        if 1 <= lag < n_acf - 20:
            # Normalize by overlap count so shorter lags don't bias shorter tracks
            norm_acf = float(acf[lag]) / float(n_acf - lag)
            half_lag = lag * 2
            norm_half = (
                float(acf[half_lag]) / float(n_acf - half_lag)
                if half_lag < n_acf - 10
                else 0.0
            )
            score = norm_acf + 0.35 * norm_half
            if 115 <= bpm <= 145:
                score *= 1.12
            if score > best_score:
                best_score = score
                best_bpm = bpm

    if best_bpm < 88:
        best_bpm *= 2
    elif best_bpm > 168:
        best_bpm = int(round(best_bpm / 2.0))
    return int(best_bpm)


def _compute_centroid_numpy(y: Any, sr: int) -> float:
    n_fft = 2048
    if len(y) < n_fft:
        return 1800.0
    win = np.hanning(n_fft).astype(np.float32)
    freqs = np.fft.rfftfreq(n_fft, d=1.0 / sr)
    hop = max(n_fft, len(y) // 48)
    centroids: List[float] = []
    for idx in range(0, len(y) - n_fft + 1, hop):
        mag = np.abs(np.fft.rfft(y[idx : idx + n_fft] * win))
        denom = float(np.sum(mag))
        if denom > 1e-8:
            centroids.append(float(np.sum(freqs * mag)) / denom)
    return float(sum(centroids) / len(centroids)) if centroids else 1800.0


def analyze_single_file(file_path: str) -> Dict[str, Any]:
    path_obj = Path(file_path)
    ext = path_obj.suffix.lower()
    bits_per_sample = 16
    channels = 2
    sample_rate = 44100
    duration_sec = 0.0
    y: Any = None
    engine = "python-fft"

    if ext == ".wav":
        y, sample_rate, channels, bits_per_sample, duration_sec = _parse_wav_riff_window(file_path)
    elif HAS_SOUNDFILE and sf is not None:
        info = sf.info(file_path)
        sample_rate = int(info.samplerate)
        channels = int(info.channels)
        duration_sec = float(info.duration)
        max_frames = int(sample_rate * 75)
        start = int(info.frames * 0.2) if info.frames > max_frames else 0
        data, _ = sf.read(file_path, start=start, frames=min(info.frames, max_frames), dtype="float32")
        if data.ndim > 1:
            y = data.mean(axis=1)
        else:
            y = data
        engine = "python-librosa" if HAS_LIBROSA else "python-fft"
    elif HAS_LIBROSA and librosa is not None:
        y, sample_rate = librosa.load(file_path, sr=None, mono=True, duration=75.0)
        duration_sec = float(librosa.get_duration(path=file_path))
        engine = "python-librosa"
    else:
        raise RuntimeError(f"Format {ext} requires soundfile or librosa; WAV is natively supported.")

    if HAS_LIBROSA and engine == "python-fft":
        engine = "python-librosa"

    if HAS_NUMPY and np is not None and len(y) > 0:
        arr = y if isinstance(y, np.ndarray) else np.array(y, dtype=np.float32)
        rms = float(np.sqrt(np.mean(arr * arr)))
        peak = float(np.max(np.abs(arr)))
        rms_db = round(20.0 * math.log10(max(rms, 1e-6)), 2)
        peak_db = round(20.0 * math.log10(max(peak, 1e-6)), 2)
        dynamic_range_db = round(max(0.0, peak_db - rms_db), 2)
        bpm = _detect_bpm_numpy(arr, sample_rate)
        keyscale = _detect_key_numpy(arr, sample_rate)
        centroid = round(_compute_centroid_numpy(arr, sample_rate), 1)
    else:
        arr_list = list(y) if y else [0.0]
        sq = sum(v * v for v in arr_list) / max(1, len(arr_list))
        peak = max((abs(v) for v in arr_list), default=0.0)
        rms_db = round(20.0 * math.log10(max(math.sqrt(sq), 1e-6)), 2)
        peak_db = round(20.0 * math.log10(max(peak, 1e-6)), 2)
        dynamic_range_db = round(max(0.0, peak_db - rms_db), 2)
        bpm = None
        keyscale = "Unknown"
        centroid = None
        engine = "python-rms"

    brightness = _classify_brightness(centroid) if centroid is not None else None
    energy = _classify_energy(rms_db, bpm if bpm is not None else 124) if bpm is not None else None

    return {
        "filePath": str(path_obj),
        "sampleRate": int(sample_rate),
        "channels": int(channels),
        "bitsPerSample": int(bits_per_sample),
        "durationSec": round(float(duration_sec), 2),
        "bpm": int(bpm) if bpm is not None else None,
        "keyscale": keyscale,
        "timesignature": "4/4",
        "rmsDb": rms_db,
        "peakDb": peak_db,
        "dynamicRangeDb": dynamic_range_db,
        "spectralCentroidHz": centroid,
        "brightness": brightness,
        "energy": energy,
        "analysisEngine": engine,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Analyze unlimited audio/WAV tracks for ACE-Step LoRA datasets")
    parser.add_argument("--input-json", required=True, help="JSON file containing {\"files\": [...]}")
    parser.add_argument("--output", required=True, help="Output JSON file path")
    args = parser.parse_args()

    with open(args.input_json, "r", encoding="utf-8") as f:
        payload = json.load(f)

    files: List[str] = payload.get("files", [])
    total = len(files)
    results: List[Dict[str, Any]] = []

    for idx, fp in enumerate(files, start=1):
        try:
            res = analyze_single_file(fp)
            res["ok"] = True
            results.append(res)
        except Exception as exc:
            results.append({"filePath": fp, "ok": False, "error": str(exc)})
        if idx % 5 == 0 or idx == total:
            print(f"PROGRESS {idx}/{total}", flush=True)

    out_path = Path(args.output)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps({"results": results}, ensure_ascii=False), encoding="utf-8")
    print(f"DONE {len(results)}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
