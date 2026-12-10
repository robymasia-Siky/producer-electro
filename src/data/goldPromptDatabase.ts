import type { LearnedExample } from '../types/producer.ts';

/**
 * Curated Gold-Standard Suno v6 & Udio Prompt Database
 * Built from web-researched Suno v6 / Udio electronic & reggae/dub best practices:
 * - Front-loaded genre + BPM + key + drum/bass foundation
 * - Zero artist names (pure synthesis/production descriptors)
 * - Dub "wash-out" avoidance (clean style box, heavy delay/reverb in [Dub Breakdown])
 */
export const GOLD_PROMPT_DATABASE: LearnedExample[] = [
  {
    id: 'gold-suno-deep-house',
    source: 'curated',
    targetPlatform: 'suno',
    mainGenre: 'House',
    subGenre: 'Deep House',
    bpm: 122,
    vocalMode: 'hooks',
    stylePrompt:
      'Deep House, 122 BPM, F minor, 5:30 Club Mix, four-on-the-floor groove, warm Rhodes Mk1 chords, deep analog sub-bass, subtle gated vocal chops, SSL G-Bus glue, late night club atmosphere',
    arrangementAndLyrics:
      '[Intro: 16-bar DJ-friendly percussive mix-in, filtered kick, warm vinyl texture]\n\n[Build-up: Rhodes chord swell, white noise sweep, swung 16th hi-hats]\n\n[Drop: full warm sub-bass pocket, Classic 4/4 Pump sidechain, Rhodes stabs]\n[Vocal Hook: Dub Tape Delay]\nLose yourself in the night\n\n[Breakdown: kick muted, Vintage Plate reverb, soulful Rhodes solo]\n\n[Outro: 16-bar stripped percussive mix-out]',
    excludePrompt: 'harsh EDM supersaws, aggressive screaming, fast tempo',
    producerNotes: [
      'Front-loaded Deep House + 122 BPM + Rhodes Mk1 so Suno v6 locks the warm chord pocket immediately.',
    ],
    createdAt: '2026-12-09T21:00:00.000Z',
  },
  {
    id: 'gold-suno-tech-house',
    source: 'curated',
    targetPlatform: 'suno',
    mainGenre: 'House',
    subGenre: 'Tech House',
    bpm: 126,
    vocalMode: 'hooks',
    stylePrompt:
      'Tech House, 126 BPM, A minor, 5:30 Club Mix, punchy 909 kick, rolling chunky bassline, crisp shaker offbeats, micro-sliced vocal chops, tight club room reverb, -8 LUFS club master',
    arrangementAndLyrics:
      '[Intro: 16-bar tight 909 percussive groove, swinging hi-hats]\n\n[Build-up: snare roll, high-pass filter sweep, vocal chop stutter]\n\n[Drop: full chunky rolling bassline, punchy kick, minimal club hook]\n[Vocal Hook: Telephone Bandpass]\nMove your body to the bassline\n\n[Breakdown: stripped clap & sub-bass tension, riser]\n\n[Outro: 16-bar DJ mix-out]',
    excludePrompt: 'trance supersaws, ballads, acoustic guitars',
    producerNotes: [
      'Tech House relies on swung 16th hats and dry, punchy low-mid basslines.',
    ],
    createdAt: '2026-12-09T21:00:00.000Z',
  },
  {
    id: 'gold-suno-afro-house',
    source: 'curated',
    targetPlatform: 'suno',
    mainGenre: 'House',
    subGenre: 'Afro House',
    bpm: 121,
    vocalMode: 'hooks',
    stylePrompt:
      'Afro House, 121 BPM, D minor, 8:00+ Extended DJ Mix, organic congas and djembe polyrhythms, warm Moog sub-bass, marimba plucks, spiritual African vocal chants, warm analog tape saturation',
    arrangementAndLyrics:
      '[Intro: 32-bar organic percussion, shakers, subtle shaker groove]\n\n[Build-up: djembe fill, atmospheric pad swell, marimba arpeggio]\n\n[Drop: deep warm kick, interlocking congas, spiritual chant hook]\n[Chant: Huge Shimmer Reverb]\nSiente el ritmo en la piel\n\n[Breakdown: kick out, kalimba & flute motif, wide atmospheric pads]\n\n[Outro: 32-bar DJ-friendly percussion outro]',
    excludePrompt: 'distorted gabber kick, harsh digital clipping',
    producerNotes: [
      'Organic percussion sits forward in the stereo field while sub-bass stays mono <120Hz.',
    ],
    createdAt: '2026-12-09T21:00:00.000Z',
  },
  {
    id: 'gold-suno-melodic-techno',
    source: 'curated',
    targetPlatform: 'suno',
    mainGenre: 'Techno',
    subGenre: 'Melodic Techno',
    bpm: 125,
    vocalMode: 'instrumental',
    stylePrompt:
      'Melodic Techno, 125 BPM, F minor, 8:00+ Extended DJ Mix, hypnotic 4/4 pulse, Moog Sub 37 dark arpeggios, Prophet-6 detuned lead stabs, massive shimmer hall reverb, sub Mono <120Hz, -8 LUFS club master',
    arrangementAndLyrics:
      '[Intro: 32-bar hypnotic DJ mix-in, filtered punchy kick, dark sub pulse]\n\n[Build-up: rising Moog Sub 37 arpeggio, filter cutoff opening, white noise sweep]\n\n[Drop: full sub-bass impact, Classic 4/4 Pump sidechain, soaring Prophet-6 stabs]\n\n[Breakdown: kick muted, cavernous shimmer reverb, emotional cinematic pads]\n\n[Drop: second climax with octave lead variation]\n\n[Outro: 32-bar minimal percussive mix-out]',
    excludePrompt: 'vocals, singing, acoustic country, bright pop',
    producerNotes: [
      'Uses "hypnotic" and "dark arpeggios" instead of generic EDM terms so Suno v6 stays underground.',
    ],
    createdAt: '2026-12-09T21:00:00.000Z',
  },
  {
    id: 'gold-suno-acid-techno',
    source: 'curated',
    targetPlatform: 'suno',
    mainGenre: 'Techno',
    subGenre: 'Acid Techno',
    bpm: 136,
    vocalMode: 'instrumental',
    stylePrompt:
      'Acid Techno, 136 BPM, A minor, 5:30 Club Mix, squelchy Roland TB-303 resonant acid bassline, distorted 909 industrial drums, heavy warehouse reverb, tube overdrive saturation, raw underground rave',
    arrangementAndLyrics:
      '[Intro: 16-bar raw 909 hi-hat and distorted kick]\n\n[Build-up: TB-303 resonance filter opening, industrial snare roll]\n\n[Drop: screaming 303 acid line, relentless 909 kick, warehouse pressure]\n\n[Breakdown: filtered acid squelch echo, metallic clang]\n\n[Outro: 16-bar stripped rave beat]',
    excludePrompt: 'vocals, pop melody, acoustic instruments, soft ballad',
    producerNotes: [
      'TB-303 resonance sweep drives tension without needing pop risers.',
    ],
    createdAt: '2026-12-09T21:00:00.000Z',
  },
  {
    id: 'gold-suno-peak-techno',
    source: 'curated',
    targetPlatform: 'suno',
    mainGenre: 'Techno',
    subGenre: 'Peak-Time / Driving Techno',
    bpm: 134,
    vocalMode: 'instrumental',
    stylePrompt:
      'Peak-Time Driving Techno, 134 BPM, C minor, 5:30 Club Mix, pounding 909 rumble kick, hypnotic rolling sub-bass, metallic modular percussion, dark warehouse strobe atmosphere, -6 LUFS festival master',
    arrangementAndLyrics:
      '[Intro: 16-bar DJ mix-in, filtered rumble kick, crisp 909 hats]\n\n[Build-up: modular noise sweep, snare tension, industrial riser]\n\n[Drop: full warehouse rumble kick, locked sub-bass, hypnotic synth stab]\n\n[Breakdown: eerie dark drone, distant industrial reverb]\n\n[Outro: 16-bar DJ-friendly stripped percussion]',
    excludePrompt: 'vocals, singing, happy pop chords, acoustic guitar',
    producerNotes: [
      'Rumble kick + mono sub below 120Hz keeps Berlin 4AM warehouse weight clean.',
    ],
    createdAt: '2026-12-09T21:00:00.000Z',
  },
  {
    id: 'gold-suno-uplifting-trance',
    source: 'curated',
    targetPlatform: 'suno',
    mainGenre: 'Trance',
    subGenre: 'Uplifting Trance',
    bpm: 138,
    vocalMode: 'hooks',
    stylePrompt:
      'Uplifting Trance, 138 BPM, A Harmonic Minor, 8:00+ Extended DJ Mix, euphoric supersaw leads, rolling 16th offbeat bassline, intricate pluck arpeggios, huge shimmer hall reverb, emotional breakdown, festival anthem',
    arrangementAndLyrics:
      '[Intro: 32-bar driving kick and rolling 16th bassline]\n\n[Build-up: soaring pluck arpeggio, long white noise riser, snare roll]\n\n[Breakdown: kick muted, lush ethereal pads, emotional piano & strings]\n[Vocal Hook: Huge Shimmer Reverb]\nThrough the cosmic horizon\n\n[Build-up: massive supersaw filter opening, breathless tension]\n\n[Drop: explosive euphoric supersaw anthem, full 138 BPM energy]\n\n[Outro: 32-bar DJ-friendly mix-out]',
    excludePrompt: 'lo-fi distortion, slow tempo, hip-hop beat',
    producerNotes: [
      '138 BPM explicitly locks Suno v6 into classic Uplifting Trance rolling 16th grid.',
    ],
    createdAt: '2026-12-09T21:00:00.000Z',
  },
  {
    id: 'gold-suno-psytrance',
    source: 'curated',
    targetPlatform: 'suno',
    mainGenre: 'Trance',
    subGenre: 'Psytrance (Full-On)',
    bpm: 144,
    vocalMode: 'instrumental',
    stylePrompt:
      'Full-On Psytrance, 144 BPM, E Phrygian, 8:00+ Extended DJ Mix, tight clicky kick, rolling 16th psy-bass, squelchy FM leads, granular alien glitches, ping-pong delay, psychedelic forest atmosphere',
    arrangementAndLyrics:
      '[Intro: 32-bar hypnotic psy-bass pulse, alien FM blips]\n\n[Build-up: accelerating triplet fills, filter sweep, granular riser]\n\n[Drop: locked kick and rolling 16th psy-bass, acid FM lead]\n\n[Breakdown: cosmic ambient drone, Tibetan singing bowls, eerie sweeps]\n\n[Drop: explosive second drop with triplet groove switch]\n\n[Outro: 32-bar stripped rolling bassline]',
    excludePrompt: 'pop vocals, slow ballad, acoustic drums',
    producerNotes: [
      'E Phrygian + 144 BPM + rolling 16th psy-bass gives instant Goa/Full-On authenticity.',
    ],
    createdAt: '2026-12-09T21:00:00.000Z',
  },
  {
    id: 'gold-suno-roots-dub',
    source: 'curated',
    targetPlatform: 'suno',
    mainGenre: 'Reggae',
    subGenre: 'Classic Roots Dub',
    bpm: 74,
    vocalMode: 'hooks',
    stylePrompt:
      'Dub Reggae, 74 BPM, A minor, 5:30 Club Mix, heavy analog sub-bass, sparse one-drop drum pattern, offbeat skank guitar, Hammond B3 organ bubbles, 70s Jamaican sound system production',
    arrangementAndLyrics:
      '[Intro: rim-shot snare count, warm Hammond B3 bubbles]\n\n[Verse: steady one-drop beat, heavy sub-bass groove, offbeat skank guitar]\n[Vocal Hook: Dub Tape Delay]\nSound system vibration\n\n[Dub Breakdown: instruments drop out, heavy spring reverb splash, cavernous tape echo on snare, massive sub-bass swell]\n\n[Drop: full riddim returns, muted dub horn stabs]\n\n[Outro: fading dub tape feedback, isolated bassline]',
    excludePrompt: 'four-on-the-floor EDM, harsh autotune, fast tempo',
    producerNotes: [
      'Keeps heavy reverb/tape delay inside [Dub Breakdown] so the main mix stays punchy and vocals stay clear.',
    ],
    createdAt: '2026-12-09T21:00:00.000Z',
  },
  {
    id: 'gold-suno-digital-dub-stepper',
    source: 'curated',
    targetPlatform: 'suno',
    mainGenre: 'Dub',
    subGenre: 'Digital Dub / Stepper',
    bpm: 138,
    vocalMode: 'hooks',
    stylePrompt:
      'Digital Dub Stepper, 138 BPM half-time feel, C minor, 5:30 Club Mix, UK sound system sub-bass pressure, punchy stepper kick, dub siren FX, melodica hook, spring reverb splashes, dubplate acetate master',
    arrangementAndLyrics:
      '[Intro: dub siren sweep, isolated sub-bass pulse]\n\n[Drop: heavy stepper four-to-the-floor pulse, massive sub weight, offbeat skank]\n[Chant: Dub Tape Delay]\nHeavyweight bassline a drop\n\n[Dub Breakdown: kick muted, spring reverb tank explosion, tape delay feedback oscillation]\n\n[Drop: full sound system pressure returns, melodica lead]\n\n[Outro: fading echo tail and sub-bass decay]',
    excludePrompt: 'bright pop, acoustic country, thin bass',
    producerNotes: [
      '138 BPM half-time stepper locks UK Sound System weight.',
    ],
    createdAt: '2026-12-09T21:00:00.000Z',
  },
  {
    id: 'gold-suno-dub-techno',
    source: 'curated',
    targetPlatform: 'suno',
    mainGenre: 'Techno',
    subGenre: 'Dub Techno',
    bpm: 118,
    vocalMode: 'instrumental',
    stylePrompt:
      'Dub Techno, 118 BPM, D minor, 8:00+ Extended DJ Mix, minimal muffled kick, hazy Juno-106 minor chord stabs, endless analog tape delay, deep underwater sub-bass, vinyl crackle texture, warm analog mastering',
    arrangementAndLyrics:
      '[Intro: 32-bar vinyl crackle, deep underwater sub pulse, minimal kick]\n\n[Build-up: hazy minor chord stab echoing into tape delay feedback]\n\n[Drop: hypnotic minimal groove, cavernous space, subtle crisp hats]\n\n[Breakdown: kick fades, endless dub echo trails, atmospheric rain texture]\n\n[Outro: 32-bar DJ-friendly minimal fade]',
    excludePrompt: 'vocals, bright EDM drops, aggressive distortion',
    producerNotes: [
      'Inspired by classic Berlin dub techno: minimal kick + endless chord tape delay.',
    ],
    createdAt: '2026-12-09T21:00:00.000Z',
  },
  {
    id: 'gold-suno-dancehall-reggae',
    source: 'curated',
    targetPlatform: 'suno',
    mainGenre: 'Reggae',
    subGenre: 'Dancehall',
    bpm: 98,
    vocalMode: 'full-lyrics',
    stylePrompt:
      'Dancehall Reggae, 98 BPM, C minor, 3:00 Radio Edit, syncopated dembow drum pattern, heavy 808 sub-bass dropouts, sharp snare clap, dark synth chord stabs, rhythmic patois deejay toasting, club-ready master',
    arrangementAndLyrics:
      '[Intro: horn stab, sharp rimshot count]\n\n[Verse: fast rhythmic patois chanting, punchy dancehall drums, heavy 808 sub]\nSound system pressure rise\nStep inside the bassline light\n\n[Chorus: infectious hook, dark synth stabs, full club energy]\nMove with the riddim tonight\n\n[Dub Breakdown: bassline solo, tape delay vocal echo]\n\n[Outro: sharp horn stinger]',
    excludePrompt: 'slow ballad, acoustic folk, four-on-the-floor trance',
    producerNotes: [
      '98 BPM + syncopated dembow + 808 dropouts deliver authentic Dancehall bounce.',
    ],
    createdAt: '2026-12-09T21:00:00.000Z',
  },
  {
    id: 'gold-udio-industrial-techno',
    source: 'curated',
    targetPlatform: 'udio',
    mainGenre: 'Techno',
    subGenre: 'Industrial Techno',
    bpm: 138,
    vocalMode: 'instrumental',
    stylePrompt:
      'Industrial Techno, dark, relentless, 138 BPM, heavy distorted 909 kick drum, metallic modular clangs, rolling sub-bass, warehouse reverb, tape saturation, underground mastering, Dolby Atmos spatial depth, instrumental',
    arrangementAndLyrics:
      '[Intro]\nFiltered distorted kick, metallic industrial hiss\n\n[Build-up]\nRising noise floor, modular percussion acceleration\n\n[Drop]\nFull relentless distorted kick and sub-bass pressure, warehouse reverb\n\n[Breakdown]\nEerie industrial drone, clang echoes\n\n[Outro]\nStripped metallic beat fade-out',
    excludePrompt: 'happy pop, major chords, clean acoustic vocals',
    producerNotes: [
      'Udio responds strongly to front-loaded subgenre + "warehouse reverb" + "underground mastering".',
    ],
    createdAt: '2026-12-09T21:00:00.000Z',
  },
  {
    id: 'gold-udio-progressive-trance',
    source: 'curated',
    targetPlatform: 'udio',
    mainGenre: 'Trance',
    subGenre: 'Progressive Trance',
    bpm: 132,
    vocalMode: 'instrumental',
    stylePrompt:
      'Progressive Trance, euphoric, atmospheric, 132 BPM, rolling bassline, hypnotic trance plucks, expansive supersaw pads, tension-and-release build-up, cathedral shimmer reverb, Wall of Sound, clean club mastering, instrumental',
    arrangementAndLyrics:
      '[Intro]\nDeep progressive pulse, subtle filtered pluck\n\n[Build-up]\nSweeping white noise riser, melodic pluck opening\n\n[Breakdown]\nLush ethereal pads, emotional arpeggio journey\n\n[Drop]\nFull rolling bassline and soaring supersaw lead\n\n[Outro]\nClean DJ-friendly beat out',
    excludePrompt: 'vocals, dubstep wobble, lo-fi vinyl crackle',
    producerNotes: [
      'Uses Udio high-impact tags "Wall of Sound" and "cathedral shimmer reverb".',
    ],
    createdAt: '2026-12-09T21:00:00.000Z',
  },
  {
    id: 'gold-udio-french-house',
    source: 'curated',
    targetPlatform: 'udio',
    mainGenre: 'House',
    subGenre: 'French / Nu-Disco House',
    bpm: 122,
    vocalMode: 'hooks',
    stylePrompt:
      'French House, groovy, warm, 122 BPM, heavy French-House sidechain ducking, filtered disco sample loops, funky slap electric bass, crisp 707 claps, analog vocoder hook, warm 90s vinyl texture, club mix',
    arrangementAndLyrics:
      '[Intro]\nFiltered disco loop rising from low-pass sweep\n\n[Drop]\nHeavy sidechain pump, funky bassline, vocoder vocal hook\nFeel the frequency rise\n\n[Breakdown]\nPhaser sweep on electric guitar and Rhodes\n\n[Outro]\nFiltered disco groove fade',
    excludePrompt: 'dark industrial noise, metal guitars, trap hi-hats',
    producerNotes: [
      'Describes "analog vocoder" + "filtered disco loops" instead of artist names.',
    ],
    createdAt: '2026-12-09T21:00:00.000Z',
  },
];
