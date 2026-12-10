import type { ProducerConfig } from '../types/producer.ts';

export interface MixAdviceItem {
  id: string;
  severity: 'warning' | 'tip' | 'ok';
  title: string;
  detail: string;
}

export function analyzeMixClashes(config: ProducerConfig): MixAdviceItem[] {
  const items: MixAdviceItem[] = [];
  const mix = config.mixMastering;

  const bassInstruments = config.selectedInstruments.filter((i) => i.role === 'Bass');

  // 1. Sub Mono & Multi-Bass clash
  if (bassInstruments.length >= 2 && (!mix.subMono.enabled || mix.subMono.value === 'Wide Stereo Sub')) {
    items.push({
      id: 'multi-bass-wide-sub',
      severity: 'warning',
      title: 'Rischio fango & fase sotto i 120 Hz',
      detail: `Hai ${bassInstruments.length} strumenti su ruolo Bass senza Sub Mono attivo: in club rischi cancellazioni di fase. Attiva "Mono <120Hz".`,
    });
  } else if (mix.subMono.enabled && mix.subMono.value !== 'Wide Stereo Sub') {
    items.push({
      id: 'sub-mono-safe',
      severity: 'ok',
      title: `Sub-Bass protetto (${mix.subMono.value})`,
      detail: 'Le ultra-basse frequenze sono centrate in mono per impianti da club.',
    });
  }

  // 2. Kick + Bass without Sidechain
  if (mix.kickCharacter.enabled && mix.bassTexture.enabled && !mix.sidechain.enabled) {
    items.push({
      id: 'no-sidechain',
      severity: 'warning',
      title: 'Kick e Bass competono sul transiente',
      detail: 'Hai Kick e Bass Texture attivi ma Sidechain in Bypass: attiva il Sidechain Ducking per evitare masking.',
    });
  }

  // 3. Dub / Vocal Reverb Washout
  if (
    (config.mainGenre === 'Dub' || config.subGenre.toLowerCase().includes('dub')) &&
    config.vocalMode !== 'instrumental' &&
    mix.reverbEngine.enabled &&
    (mix.reverbEngine.value === 'Massive Shimmer Hall' || mix.reverbEngine.value === 'Spring Dub Tank')
  ) {
    items.push({
      id: 'dub-vocal-wash',
      severity: 'tip',
      title: 'Attenzione intelligibilità voce in Dub',
      detail: 'Con voci attive, Suno/Udio possono impastare il cantato se il riverbero è globale: il motore lo confinerà nei [Dub Breakdown].',
    });
  }

  // 4. Loudness -6 LUFS without True Peak Ceiling
  if (
    mix.loudnessTarget.enabled &&
    mix.loudnessTarget.value === 'Festival -6 LUFS' &&
    !mix.headroomCeiling.enabled
  ) {
    items.push({
      id: 'lufs-ceiling',
      severity: 'tip',
      title: 'Master -6 LUFS senza True Peak Ceiling',
      detail: 'Attiva "True Peak Ceiling" (-0.3 dBTP o -1.0 dBTP) per evitare inter-sample clipping su CDJ e streaming.',
    });
  }

  // 5. Heavy Reverb + Bone Dry contradiction or Hyper-Wide on Club
  if (mix.stereoWidth.enabled && mix.stereoWidth.value === 'Hyper-Wide Binaural' && !mix.midSide.enabled) {
    items.push({
      id: 'binaural-ms',
      severity: 'tip',
      title: 'Hyper-Wide senza controllo Mid/Side',
      detail: 'Attiva "Mid / Side Matrix → Focused Center Punch" per non perdere impatto sul kick centrale.',
    });
  }

  if (items.length === 0) {
    items.push({
      id: 'mix-balanced',
      severity: 'ok',
      title: 'Catena Mix & Mastering bilanciata',
      detail: 'Nessuna collisione critica rilevata tra strumenti e moduli attivi.',
    });
  }

  return items;
}
