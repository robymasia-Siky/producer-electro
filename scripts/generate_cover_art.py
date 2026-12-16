#!/usr/bin/env python3
"""Local GPU/CPU Cover Art generator using stabilityai/sdxl-turbo via diffusers.

Optimized for 8 GB VRAM GPUs (RTX 4060) with float16 + cpu offload.
"""

from __future__ import annotations

import argparse
from pathlib import Path
import sys


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate local cover art with SDXL-Turbo")
    parser.add_argument("--prompt", default="", help="Image prompt")
    parser.add_argument("--negative-prompt", default="", help="Negative prompt")
    parser.add_argument("--output", default="", help="Output PNG path")
    parser.add_argument("--width", type=int, default=768)
    parser.add_argument("--height", type=int, default=768)
    parser.add_argument("--steps", type=int, default=4)
    parser.add_argument("--setup-only", action="store_true", help="Download/cache model only")
    args = parser.parse_args()

    print("PROGRESS 15 Caricamento PyTorch & Diffusers...", flush=True)
    import torch  # type: ignore
    from diffusers import AutoPipelineForText2Image  # type: ignore

    model_id = "stabilityai/sdxl-turbo"
    use_cuda = torch.cuda.is_available()
    dtype = torch.float16 if use_cuda else torch.float32

    print("PROGRESS 35 Caricamento modello stabilityai/sdxl-turbo...", flush=True)
    pipe = AutoPipelineForText2Image.from_pretrained(
        model_id,
        torch_dtype=dtype,
        variant="fp16" if use_cuda else None,
    )

    if use_cuda:
        try:
            pipe.enable_model_cpu_offload()
        except Exception:
            pipe = pipe.to("cuda")
    else:
        pipe = pipe.to("cpu")

    if args.setup_only:
        print("PROGRESS 100 Modello SDXL-Turbo pronto in cache locale!", flush=True)
        return 0

    if not args.prompt.strip() or not args.output.strip():
        print("ERROR Prompt o path output mancante.", file=sys.stderr, flush=True)
        return 1

    print("PROGRESS 65 Sintesi immagine Cover Art su GPU...", flush=True)
    steps = max(1, min(12, args.steps))
    w = max(512, min(1024, (args.width // 64) * 64))
    h = max(512, min(1024, (args.height // 64) * 64))

    result = pipe(
        prompt=args.prompt.strip(),
        negative_prompt=args.negative_prompt.strip() or None,
        num_inference_steps=steps,
        guidance_scale=0.0,
        width=w,
        height=h,
    )
    img = result.images[0]

    out_path = Path(args.output)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(str(out_path), format="PNG")
    print(f"PROGRESS 100 Cover Art salvata: {out_path.name}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
