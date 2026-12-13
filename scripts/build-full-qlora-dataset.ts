import fs from 'node:fs';
import path from 'node:path';
import { GENRE_DATABASE } from '../src/data/genres.ts';
import { GOLD_PROMPT_DATABASE } from '../src/data/goldPromptDatabase.ts';
import { PRODUCER_DNA_DATABASE } from '../src/data/producerDnaDatabase.ts';
import { PRO_PRESETS } from '../src/data/presets.ts';
import { WORLD_INSTRUMENTS } from '../src/data/instruments.ts';
import { DEFAULT_MIX_STATE } from '../src/data/mixMastering.ts';
import { SOUND_ENGINEERING_KNOWLEDGE } from '../src/data/soundEngineeringKnowledge.ts';
import { SOUND_ENGINEER_PRESETS } from '../src/data/soundEngineerPresets.ts';
import { TOP_HITS_DATABASE } from '../src/data/topHitsDatabase.ts';
import { CAMELOT_MAP, getCompatibleCamelotCodes } from '../src/utils/camelot.ts';
import {
  buildDeterministicPrompt,
  buildOllamaSystemPrompt,
  buildOllamaUserPrompt,
  buildSmartInstrumentSelection,
  buildSunoExtendPrompt,
} from '../src/utils/producerBrain.ts';
import { buildMidiPackForConfig } from '../electron/ableton/midiPatternEngine.ts';
import type {
  EnergyLevel,
  IntroStyle,
  KeyOption,
  ProducerConfig,
  SelectedInstrument,
  StemLayerTarget,
  SubGenre,
  TrackLength,
} from '../src/types/producer.ts';

interface ChatMlRow {
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
}

const instrumentMap = new Map(WORLD_INSTRUMENTS.map((i) => [i.id, i]));

function pickInstruments(ids: string[]): SelectedInstrument[] {
  const out: SelectedInstrument[] = [];
  for (const id of ids) {
    const inst = instrumentMap.get(id);
    if (inst) {
      out.push({
        id: inst.id,
        name: inst.name,
        promptTag: inst.promptTag,
        role: inst.defaultRole,
      });
    }
  }
  return out;
}

function makeBaseConfig(subGenre: SubGenre): ProducerConfig {
  const spec = GENRE_DATABASE[subGenre];
  return {
    targetPlatform: 'suno',
    sunoMaxChars: 1000,
    generationMode: 'ollama',
    ollamaModel: 'producer-ai-pro:latest',
    mainGenre: spec.mainGenre,
    subGenre,
    blend: { enabled: false, secondarySubGenre: 'Dub Techno', ratio: 70 },
    bpm: spec.bpmRange.recommended,
    key: spec.defaultKey,
    energy: 'Peak',
    groove: spec.defaultGroove,
    trackLength: 'club',
    introStyle: 'auto',
    moods: [...spec.suggestedMoods.slice(0, 3)],
    concept: `${spec.suggestedMoods[0]} sonic landscape with ${spec.soundDesignDNA}`,
    selectedInstruments: pickInstruments(spec.suggestedInstruments),
    mixMastering: structuredClone(DEFAULT_MIX_STATE),
    arrangement: [
      { id: 'intro', label: 'Intro', enabled: true, energy: 4 },
      { id: 'buildup', label: 'Build-up', enabled: true, energy: 7 },
      { id: 'drop1', label: 'Drop 1', enabled: true, energy: 10 },
      { id: 'breakdown', label: 'Breakdown', enabled: true, energy: 5 },
      { id: 'buildup2', label: 'Build-up 2', enabled: true, energy: 8 },
      { id: 'drop2', label: 'Drop 2', enabled: true, energy: 10 },
      { id: 'outro', label: 'Outro', enabled: true, energy: 4 },
    ],
    vocalMode: 'instrumental',
    vocalStyle: 'Hypnotic whisper',
    choirMode: 'none',
    primaryLanguage: 'English',
    secondaryLanguage: 'None',
    vocalChops: 'none',
    vocalFx: [],
    instrumentFx: ['Filter Sweep / LFO'],
    customLyrics: '',
    excludeStyles: '',
    sunoSettings: {
      vocalGender: 'auto',
      durationSec: null,
      maxMode: true,
      weirdness: 25,
      styleInfluence: 70,
      variety: 15,
      personalize: false,
    },
    stemTarget: 'full',
  } as ProducerConfig;
}

function pushPromptExample(rows: ChatMlRow[], cfg: ProducerConfig, customTitle?: string, customArr?: string) {
  const res = buildDeterministicPrompt(cfg);
  rows.push({
    messages: [
      { role: 'system', content: buildOllamaSystemPrompt(cfg) },
      { role: 'user', content: buildOllamaUserPrompt(cfg) },
      {
        role: 'assistant',
        content: JSON.stringify({
          trackTitle: customTitle || res.trackTitle,
          stylePrompt: res.stylePrompt,
          arrangementAndLyrics: customArr || res.arrangementAndLyrics,
          excludePrompt: res.excludePrompt,
          coverArtPrompt: res.coverArtPrompt,
          producerNotes: res.producerNotes,
        }),
      },
    ],
  });
}

function main() {
  const rows: ChatMlRow[] = [];
  const counts: Record<string, number> = {};
  const mark = (key: string, before: number) => {
    counts[key] = (counts[key] ?? 0) + (rows.length - before);
  };

  const subGenres = Object.keys(GENRE_DATABASE) as SubGenre[];
  const concreteIntros: IntroStyle[] = [
    'ambient-drone',
    'melodic-arp',
    'stripped-perc',
    'acid-modular',
    'dub-vinyl',
    'cold-drop',
  ];
  const energies: EnergyLevel[] = ['Medium', 'High', 'Peak', 'Explosive'];
  const trackLengths: TrackLength[] = ['teaser', 'radio', 'club', 'extended'];
  const allStems: StemLayerTarget[] = [
    'kick-sub',
    'drums-perc',
    'bassline',
    'lead-arp',
    'pad-atmos',
    'vocals',
    'fx-risers',
  ];

  // 1. ALL 47 SUBGENRES x 7 MULTI-MODE VARIATIONS (47 x 7 = 329 examples)
  let before = rows.length;
  subGenres.forEach((sub, idx) => {
    const base = makeBaseConfig(sub);

    // 1a. Suno Club Instrumental with rotated IntroStyle
    pushPromptExample(rows, {
      ...base,
      introStyle: concreteIntros[idx % concreteIntros.length],
    });

    // 1b. Suno Vocal Hooks with Bilingual / Choir / Vocal FX
    pushPromptExample(rows, {
      ...base,
      vocalMode: 'hooks',
      vocalGender: idx % 2 === 0 ? 'female' : 'male',
      choirMode: idx % 2 === 0 ? 'ethereal-trance' : 'dub-harmony',
      vocalFx: ['Dub Tape Delay', 'Huge Shimmer Reverb'],
      introStyle: 'vocal-whisper',
      trackLength: 'club',
    } as ProducerConfig);

    // 1c. Suno Full Lyrics + Teaser/Radio Edit (tight 500 char budget mastery)
    pushPromptExample(rows, {
      ...base,
      sunoMaxChars: 500,
      vocalMode: 'full-lyrics',
      trackLength: trackLengths[idx % 2], // teaser or radio
      energy: energies[idx % energies.length],
      introStyle: 'melodic-arp',
    });

    // 1d. Suno Ultra-Surgical 200 char budget
    pushPromptExample(rows, {
      ...base,
      sunoMaxChars: 200,
      trackLength: 'radio',
      introStyle: 'cold-drop',
    });

    // 1e. Udio Extended Analog Studio Mix
    pushPromptExample(rows, {
      ...base,
      targetPlatform: 'udio',
      trackLength: 'extended',
      vocalMode: idx % 3 === 0 ? 'hooks' : 'instrumental',
      introStyle: 'ambient-drone',
    });

    // 1f. Fusion Lab Blend (Primary + Complementary Secondary SubGenre)
    const secondary = subGenres[(idx + 11) % subGenres.length];
    pushPromptExample(rows, {
      ...base,
      blend: { enabled: true, secondarySubGenre: secondary, ratio: 70 },
      introStyle: concreteIntros[(idx + 3) % concreteIntros.length],
      energy: 'Peak',
    });

    // 1g. Autonomous Smart Instrument Selection for this subgenre
    const picks = buildSmartInstrumentSelection(base);
    rows.push({
      messages: [
        {
          role: 'system',
          content:
            'You are an elite, highly creative electronic music producer. Output ONLY valid JSON: {"instruments":[{"id":"exact-id","role":"Lead|Bass|Pad/Atmos|Arp/Pluck|Rhythm/Perc|FX/Texture|Vocal"}]}. Pick 5 to 7 instruments strictly matching genre, moods, BPM, energy, and vocalMode.',
        },
        {
          role: 'user',
          content: JSON.stringify({
            genre: base.subGenre,
            bpm: base.bpm,
            energy: base.energy,
            moods: base.moods,
            vocalMode: base.vocalMode,
          }),
        },
        {
          role: 'assistant',
          content: JSON.stringify({
            instruments: picks.map((p) => ({ id: p.id, role: p.role })),
          }),
        },
      ],
    });
  });
  mark('1_Subgenres_MultiMode', before);

  // 2. ALL 50 WORLDWIDE PRODUCERS / ARTISTS x 5 MODES = 250 EXAMPLES
  before = rows.length;
  PRODUCER_DNA_DATABASE.forEach((dna, idx) => {
    // 2a. Sonic DNA Reference Deconstruction (zero artist names in sonicConcept)
    rows.push({
      messages: [
        {
          role: 'system',
          content:
            'You deconstruct a world-class music producer reference into pure technical studio parameters WITHOUT EVER mentioning any artist names in "sonicConcept". Output ONLY valid JSON.',
        },
        {
          role: 'user',
          content: JSON.stringify({ referenceQuery: dna.artistName, era: dna.eraLabel }),
        },
        {
          role: 'assistant',
          content: JSON.stringify({
            subGenre: dna.subGenre,
            bpm: dna.bpm,
            key: dna.key,
            groove: dna.groove,
            energy: dna.energy,
            moods: dna.moods,
            instrumentIds: dna.instrumentIds,
            vocalMode: dna.vocalMode,
            mixOverrides: dna.mixOverrides,
            sonicConcept: dna.sonicConcept,
          }),
        },
      ],
    });

    // Build full config from Artist DNA
    const cfg = makeBaseConfig(dna.subGenre);
    cfg.bpm = dna.bpm;
    cfg.key = dna.key;
    cfg.groove = dna.groove;
    cfg.energy = dna.energy;
    cfg.moods = [...dna.moods];
    cfg.vocalMode = dna.vocalMode;
    cfg.concept = dna.sonicConcept;
    cfg.selectedInstruments = pickInstruments(dna.instrumentIds);
    cfg.mixMastering = { ...cfg.mixMastering, ...dna.mixOverrides };
    if (dna.blend) {
      cfg.blend = {
        enabled: true,
        secondarySubGenre: dna.blend.secondarySubGenre,
        ratio: dna.blend.ratio,
      };
    }

    // 2b. Suno Prompt Generation using pure Sonic DNA (no banned artist names)
    pushPromptExample(rows, {
      ...cfg,
      targetPlatform: 'suno',
      introStyle: concreteIntros[idx % concreteIntros.length],
    });

    // 2c. Udio Prompt Generation using Artist DNA
    pushPromptExample(rows, {
      ...cfg,
      targetPlatform: 'udio',
      trackLength: 'extended',
      introStyle: 'ambient-drone',
    });

    // 2d. Autonomous Chat Control (Configure Rack & Ask Confirmation)
    rows.push({
      messages: [
        {
          role: 'system',
          content:
            'You are Producer AI inside Producer Electro. Autonomously select subGenre, bpm, key, groove, moods, concept, introStyle, and instrumentIds matching the user request, set generatePrompt: false, and ask the user to inspect the Rack and confirm.',
        },
        {
          role: 'user',
          content:
            idx % 2 === 0
              ? `Fammi una traccia nello stile sonoro di ${dna.artistName}`
              : `Crea un setup ${dna.eraLabel} pronto da controllare prima di mandarlo su Suno`,
        },
        {
          role: 'assistant',
          content: JSON.stringify({
            reply: `Ho impostato tutto sul Rack in ${dna.subGenre} (${dna.bpm} BPM, ${dna.key}) con strumenti, mix e tema ispirati a quella sonorità (senza nomi artista). Controlla i tab e dimmi "conferma" per generare il prompt Suno!`,
            rackPatch: {
              subGenre: dna.subGenre,
              bpm: dna.bpm,
              key: dna.key,
              groove: dna.groove,
              energy: dna.energy,
              moods: dna.moods.slice(0, 3),
              concept: dna.sonicConcept,
              vocalMode: dna.vocalMode,
              introStyle: concreteIntros[idx % concreteIntros.length],
              instrumentIds: dna.instrumentIds,
            },
            generatePrompt: false,
          }),
        },
      ],
    });

    // 2e. Creative Concept Sparks inspired by this global sound
    rows.push({
      messages: [
        {
          role: 'system',
          content:
            'You are an elite electronic music producer. Output ONLY valid JSON with 3 wildly different creative concepts: {"sparks":[{"title":"2-4 evocative words","concept":"1 vivid sentence","vibeTag":"2 words"}]}. Never reuse cliché titles.',
        },
        {
          role: 'user',
          content: JSON.stringify({
            genre: dna.subGenre,
            bpm: dna.bpm,
            key: dna.key,
            moods: dna.moods.slice(0, 3),
          }),
        },
        {
          role: 'assistant',
          content: JSON.stringify({
            sparks: [
              {
                title: `${dna.moods[0]} Meridian`,
                concept: `${dna.sonicConcept}`,
                vibeTag: `${dna.moods[0]} Club`,
              },
              {
                title: `Dawn Over ${dna.key.split(' ')[0]}`,
                concept: `Beatless atmospheric tension morphing into hypnotic ${dna.bpm} BPM polyrhythms with tactile hardware warmth`,
                vibeTag: `Deep Hypnosis`,
              },
              {
                title: `Subterranean Prism`,
                concept: `Dub-drenched analog chord echoes slicing through surgical sub weight in a dark warehouse space`,
                vibeTag: `Arena Pressure`,
              },
            ],
          }),
        },
      ],
    });
  });
  mark('2_Worldwide_Artists_50', before);

  // 3. TOP HITS WORLDWIDE BLUEPRINTS x 4 = 72 EXAMPLES
  before = rows.length;
  for (const hit of TOP_HITS_DATABASE) {
    const cfg = makeBaseConfig(hit.subGenre);
    cfg.bpm = hit.bpm;
    cfg.key = hit.key;
    cfg.groove = hit.groove;
    cfg.energy = hit.energy;
    cfg.introStyle = hit.introStyle;
    cfg.vocalMode = hit.vocalMode;
    cfg.moods = [...hit.moods];
    cfg.concept = hit.concept;
    cfg.selectedInstruments = pickInstruments(hit.instrumentIds);
    cfg.instrumentFx = [...hit.instrumentFx];

    const arrangement = [
      hit.arrangementCues.intro,
      hit.arrangementCues.buildup,
      hit.arrangementCues.drop,
      hit.arrangementCues.breakdown,
      hit.arrangementCues.outro,
    ].join('\n\n');

    // 3a. Original Club Blueprint
    pushPromptExample(rows, cfg, hit.titleInspiration, arrangement);

    // 3b. Festival Radio Edit Blueprint
    pushPromptExample(rows, { ...cfg, trackLength: 'radio', sunoMaxChars: 500 }, `${hit.titleInspiration} II`);

    // 3c. Isolated Bassline / Lead Stem for Ableton
    pushPromptExample(rows, { ...cfg, stemTarget: 'bassline', vocalMode: 'instrumental' });

    // 3d. Ableton Live Complete MIDI + Mix + Envelopes Production Plan
    rows.push({
      messages: [
        {
          role: 'system',
          content:
            'You are Producer AI inside Ableton Live. Build a multi-track native Ableton Live MIDI, mixing, mastering, and automation plan matching the target Top Hit genre and BPM. Output ONLY valid JSON.',
        },
        {
          role: 'user',
          content: `Crea un progetto completo in Ableton Live stile ${hit.scene} in ${hit.subGenre} a ${hit.bpm} BPM (${hit.key}) con MIDI, catene mix/master e automazioni envelope.`,
        },
        {
          role: 'assistant',
          content: JSON.stringify({
            reply: `Ho creato 4 tracce MIDI in ${hit.key} (${hit.bpm} BPM) per stile ${hit.scene}: Drum Rack, Sub Bass su Operator, Lead/Arp su Wavetable e Pad su Drift, con sidechain ${Math.round(60000 / (hit.bpm * 4))}ms, sub mono <120Hz e automazioni Auto Filter / Echo.`,
            generatePrompt: false,
            abletonTracks: [
              {
                trackName: 'PE Drums',
                nativeInstrument: 'Drum Rack',
                midiRole: 'drums',
                effects: ['Glue Compressor', 'Saturator', 'EQ Eight'],
                automations: [],
              },
              {
                trackName: 'PE Sub Bass',
                nativeInstrument: 'Operator',
                midiRole: 'bass',
                effects: ['Utility', 'EQ Eight', 'Compressor'],
                automations: [
                  {
                    deviceName: 'Utility',
                    parameterName: 'Gain',
                    curve: 'ramp-up',
                    startValue: 0.5,
                    endValue: 0.85,
                    lengthBeats: 16,
                  },
                ],
              },
              {
                trackName: 'PE Lead Hook',
                nativeInstrument: 'Wavetable',
                midiRole: 'arp',
                effects: ['Auto Filter', 'Echo', 'EQ Eight'],
                automations: [
                  {
                    deviceName: 'Auto Filter',
                    parameterName: 'Frequency',
                    curve: 'ramp-up',
                    startValue: 0.15,
                    endValue: 0.92,
                    lengthBeats: 16,
                  },
                ],
              },
              {
                trackName: 'PE Atmos Pad',
                nativeInstrument: 'Drift',
                midiRole: 'pad',
                effects: ['EQ Eight', 'Reverb', 'Compressor'],
                automations: [
                  {
                    deviceName: 'Reverb',
                    parameterName: 'Dry/Wet',
                    curve: 'ramp-down',
                    startValue: 0.72,
                    endValue: 0.25,
                    lengthBeats: 16,
                  },
                ],
              },
            ],
          }),
        },
      ],
    });
  }
  mark('3_TopHits_Blueprints', before);

  // 4. SUNO STEM-LAYER ISOLATION ACROSS ALL 47 SUBGENRES x 3 STEMS = 141 + EXTEND CONTINUITY x 47 = 188 EXAMPLES
  before = rows.length;
  subGenres.forEach((sub, idx) => {
    const base = makeBaseConfig(sub);
    for (let s = 0; s < 3; s++) {
      const stem = allStems[(idx + s) % allStems.length];
      pushPromptExample(rows, {
        ...base,
        stemTarget: stem,
        vocalMode: stem === 'vocals' ? 'hooks' : 'instrumental',
      });
    }
    const extTarget = idx % 2 === 0 ? 'drop2' : 'outro';
    const extRes = buildSunoExtendPrompt(base, extTarget);
    rows.push({
      messages: [
        { role: 'system', content: buildOllamaSystemPrompt(base) },
        {
          role: 'user',
          content: JSON.stringify({
            mode: 'suno-extend-continuity',
            targetSection: extTarget,
            genre: sub,
            bpm: base.bpm,
            key: base.key,
          }),
        },
        {
          role: 'assistant',
          content: JSON.stringify({
            trackTitle: extRes.trackTitle,
            stylePrompt: extRes.stylePrompt,
            arrangementAndLyrics: extRes.arrangementAndLyrics,
            excludePrompt: extRes.excludePrompt,
            producerNotes: extRes.producerNotes,
          }),
        },
      ],
    });
  });
  mark('4_Suno_Stem_And_Extend', before);

  // 5. CURATED GOLD DATABASE + PRO STUDIO PRESETS (~60 examples)
  before = rows.length;
  for (const gold of GOLD_PROMPT_DATABASE) {
    rows.push({
      messages: [
        {
          role: 'system',
          content:
            'You are Producer AI, an elite electronic & reggae/dub music producer and mastering engineer for Suno v6 and Udio. Output ONLY valid JSON.',
        },
        {
          role: 'user',
          content: JSON.stringify({
            targetPlatform: gold.targetPlatform,
            mainGenre: gold.mainGenre,
            subGenre: gold.subGenre,
            bpm: gold.bpm,
            vocalMode: gold.vocalMode,
          }),
        },
        {
          role: 'assistant',
          content: JSON.stringify({
            trackTitle: `Sonic ${gold.subGenre.split(/[\s/]/)[0]}`,
            stylePrompt: gold.stylePrompt,
            arrangementAndLyrics: gold.arrangementAndLyrics,
            excludePrompt: gold.excludePrompt,
            producerNotes: gold.producerNotes,
          }),
        },
      ],
    });
  }

  for (const preset of PRO_PRESETS) {
    const cfg = makeBaseConfig(preset.subGenre);
    cfg.bpm = preset.bpm;
    cfg.key = preset.key;
    cfg.groove = preset.groove;
    cfg.energy = preset.energy;
    cfg.moods = [...preset.moods];
    cfg.concept = preset.concept;
    cfg.selectedInstruments = pickInstruments(preset.instrumentIds);
    cfg.vocalMode = preset.vocalMode;
    pushPromptExample(rows, cfg);
    pushPromptExample(rows, { ...cfg, targetPlatform: 'udio' });
  }
  mark('5_Gold_And_ProPresets', before);

  // 6. SOUND ENGINEERING KNOWLEDGE + HUGGINGFACE DIFFVOX + ENCYCLOPEDIA OF ELECTRONIC PRODUCTION (~160 examples)
  before = rows.length;
  for (const rule of SOUND_ENGINEERING_KNOWLEDGE) {
    rows.push({
      messages: [
        {
          role: 'system',
          content:
            'You are Producer AI, an elite sound engineer and Ableton Live mastering specialist. Answer concisely with exact Hz, dB, ms, ratio, and Ableton native devices.',
        },
        {
          role: 'user',
          content: `Spiegami la regola da ingegnere del suono per: ${rule.title} (${rule.domain})`,
        },
        {
          role: 'assistant',
          content: `${rule.rule} Dispositivi Ableton consigliati: ${rule.abletonDevices.join(', ')}.`,
        },
      ],
    });
  }

  for (const preset of SOUND_ENGINEER_PRESETS) {
    rows.push({
      messages: [
        {
          role: 'system',
          content:
            'You are Producer AI, an elite sound engineer and Ableton Live mixing/mastering specialist. Output ONLY valid JSON for Producer Electro chat actions.',
        },
        {
          role: 'user',
          content: `Prepara una catena Ableton professionale per: ${preset.title} (${preset.tags.slice(0, 4).join(', ')})`,
        },
        {
          role: 'assistant',
          content: JSON.stringify({
            reply: `${preset.summary} Catena: ${preset.abletonChain.map((c) => `${c.device} (${c.settings})`).join(' -> ')}.`,
            generatePrompt: false,
            abletonTracks: [
              {
                trackName: preset.title.slice(0, 28),
                nativeInstrument: preset.tags.includes('bass') ? 'Operator' : 'Wavetable',
                midiRole: preset.tags.includes('bass') ? 'bass' : 'pad',
                effects: preset.abletonChain.map((c) => c.device).slice(0, 4),
                automations: preset.tags.includes('automation')
                  ? [
                      {
                        deviceName: 'Auto Filter',
                        parameterName: 'Frequency',
                        curve: 'ramp-up',
                        startValue: 0.15,
                        endValue: 0.9,
                        lengthBeats: 16,
                      },
                    ]
                  : [],
              },
            ],
          }),
        },
      ],
    });
  }

  // 6b. Exact Sub-Bass Fundamental Frequencies by Key + BPM Timing Math (~50 Q&A)
  const keyFreqs: Array<[KeyOption, string, string]> = [
    ['C minor', '32.7 Hz (C1) / 65.4 Hz (C2)', 'Sub pieno e profondo adatto a Dub e Peak-Time Techno'],
    ['D minor', '36.7 Hz (D1) / 73.4 Hz (D2)', 'Ideale per Organic House, Tech House e Deep Bass'],
    ['E minor', '41.2 Hz (E1) / 82.4 Hz (E2)', 'Fondamentale potente su impianti club Function-One'],
    ['F minor', '43.65 Hz (F1) / 87.3 Hz (F2)', 'Lo standard assoluto per Melodic Techno, Arena e D&B'],
    ['F# minor', '46.25 Hz (F#1) / 92.5 Hz (F#2)', 'Tagliente per Psytrance, Acid e Industrial Techno'],
    ['G minor', '49.0 Hz (G1) / 98.0 Hz (G2)', 'Caldo e presente su casse piccole e subwoofer grandi'],
    ['A minor', '55.0 Hz (A1) / 110.0 Hz (A2)', 'Ottima traduzione armonica su Afro House e Progressive'],
    ['C# minor', '34.65 Hz (C#1) / 69.3 Hz (C#2)', 'Profondità scura per Dark Melodic & Ambient Dub'],
  ];
  for (const [k, hz, note] of keyFreqs) {
    const cam = CAMELOT_MAP[k]?.code ?? '8A';
    const compat = getCompatibleCamelotCodes(k).join(', ');
    rows.push({
      messages: [
        {
          role: 'system',
          content:
            'You are Producer AI, an elite electronic music theorist, DJ harmonic mixer, and sound engineer. Give exact Hz, Camelot Wheel codes, and practical mixing guidance.',
        },
        {
          role: 'user',
          content: `Qual è la frequenza fondamentale del sub-bass e il codice Camelot per la tonalità ${k}?`,
        },
        {
          role: 'assistant',
          content: `In ${k} il sub-bass colpisce esattamente a ${hz} (${note}). Sul Camelot Wheel corrisponde a ${cam}: puoi mixarla armonicamente in DJ set o Remix con i codici compatibili ${compat}. Mantieni il sub < 120 Hz rigorosamente mono in Ableton Utility.`,
        },
      ],
    });
  }

  const bpmList = [78, 118, 122, 126, 128, 132, 136, 140, 148, 174];
  for (const bpm of bpmList) {
    const quarter = Math.round(60000 / bpm);
    const eighth = Math.round(quarter / 2);
    const dotted8 = Math.round(quarter * 0.75);
    const sixteenth = Math.round(quarter / 4);
    rows.push({
      messages: [
        {
          role: 'system',
          content:
            'You are Producer AI, a precision sound engineer. Compute exact BPM-synced delay and sidechain release milliseconds for electronic music production.',
        },
        {
          role: 'user',
          content: `Calcola i tempi esatti di delay e release sidechain in millisecondi per una traccia a ${bpm} BPM`,
        },
        {
          role: 'assistant',
          content: `A ${bpm} BPM: 1/4 = ${quarter} ms, 1/8 = ${eighth} ms, 1/8 puntato (dotted-8th ideale per Melodic/Dub/Trance Echo) = ${dotted8} ms, 1/16 = ${sixteenth} ms. Imposta il Release del Sidechain Compressor tra ${sixteenth} ms (pump veloce) e ${eighth} ms (respiro aperto).`,
        },
      ],
    });
  }

  // 6c. Deep Electronic Production Encyclopedia Q&A (Synthesis, Drums, Mix, Mastering, Suno, Ableton)
  const encyclopediaQA: Array<[string, string]> = [
    ['Ciao', 'Ciao! Console pronta in studio. Su che genere, BPM o traccia lavoriamo oggi? Posso configurare il Rack per Suno o costruire tracce MIDI, Mix e Automazioni in Ableton Live.'],
    ['Come stai?', 'Alla grande, studio pronto! Dimmi pure se vuoi preparare una traccia Top-Hit su Suno, isolare degli stem o creare una catena di mastering in Ableton.'],
    ['Come evito il fango tra kick e basso su Ableton?', 'Usa Ableton Utility con Bass Mono attivo sotto i 120 Hz, applica un taglio dinamico EQ Eight di -3 dB sul canale del basso alla fondamentale del kick (50-65 Hz) e usa Compressor in sidechain con release sincronizzato a 1/16 del BPM.'],
    ['A quanti LUFS devo masterizzare per club vs Spotify?', 'Per club/festival esporta tra -6.5 e -8.0 LUFS integrati con Limiter ceiling a -0.3 dBTP (True Peak). Per Spotify/Apple Music punta a -10/-11 LUFS integrati con -1.0 dBTP per preservare i transienti.'],
    ['Come si crea un basso Melodic Techno stile arena in Operator/Wavetable?', 'Imposta una sega (Saw) filtrata a 24 dB/oct Low-Pass con envelope corto sul cutoff (Decay ~220 ms, Sustain 15%), aggiungi un Sub sine puro un’ottava sotto in mono < 120 Hz, leggero Saturator Soft Clip (+2 dB drive) e chorus solo sopra i 200 Hz.'],
    ['Come faccio suonare un drop enorme senza alzare troppo il volume?', 'Il segreto è il contrasto prima del drop: nel Build-up chiudi le basse con Auto Filter HPF fino a 180-250 Hz, stringi leggermente lo stereo (Width 75%) negli ultimi 2 bar e sparisci per mezzo beat prima dell’impatto, così sul Drop il ritorno del sub mono e dell’ampiezza M/S sembra gigante.'],
    ['Come uso al meglio Suno Stem-Layer Mode per produrre dentro Ableton?', 'Seleziona un genere, BPM e Key fissi nel Rack, vai nel tab Ableton Live (o Output Console), seleziona uno stem alla volta (es. Kick & Sub, poi Bassline, poi Lead/Arp) e clicca Invia a Suno: così ottieni tracce audio isolate già in tonalità e tempo da importare e processare su Ableton.'],
    ['Perché bisogna usare solo parentesi quadre su Suno nei brani strumentali?', 'Suno interpreta qualsiasi testo fuori dalle parentesi quadre (o tra parentesi tonde) come testo da cantare! Racchiudendo ogni istruzione di struttura, strumento o FX dentro [Intro: ...], [Drop: ...] garantisci una traccia strumentale pura senza voci indesiderate.'],
    ['Come programmo hi-hat con groove umano tipo Tech House / Afro House?', 'Invece di una griglia fissa a 16esimi allo stesso volume, sposta i colpi pari di +12/+25 tick (Swing 56-60%), alterna velocity 110 / 45 / 85 / 60 e inserisci un LFO lento sul decay o sul filtro dell’hi-hat chiuso.'],
    ['Come ottengo il suono Rumble Techno di Berlino su Ableton?', 'Duplica il kick, invialo a una chain parallela con Reverb (Decay ~1.8s, Size grande) -> Auto Filter Low-Pass a ~140 Hz -> Overdrive/Saturator -> Sidechain Compressor guidato dal kick asciutto per scavare il transiente di beat 1, tenendo tutto mono sotto 120 Hz.'],
    ['Qual è la differenza tra Warm Tape 15ips e Tube Saturation?', 'Warm Tape 15ips arrotonda leggermente gli acuti >12 kHz generando armoniche dispari musicali e collando i transienti (ottimo su House, Dub, Organic). La saturazione valvolare (Tube) aggiunge armoniche pari calde sui medio-bassi, ideale per ingrossare sub e Synth Bass.'],
    ['Come uso le automazioni Auto Filter e Echo prima del Drop?', 'Crea un envelope su Auto Filter Frequency a rampa crescente negli ultimi 8 o 16 bar prima del Drop e automatizza il Send verso Echo/Reverb solo sulle ultime 2 battute tagliando di netto a Beat 1 del Drop per lasciare il colpo pulitissimo.'],
  ];
  for (const [q, a] of encyclopediaQA) {
    rows.push({
      messages: [
        {
          role: 'system',
          content:
            'You are Producer AI, an elite electronic music producer, sound engineer, and Ableton/Suno specialist. Respond naturally in the user language with deep practical studio expertise.',
        },
        { role: 'user', content: q },
        { role: 'assistant', content: a },
      ],
    });
  }

  // 6d. Ableton Live Complete MIDI + Device + Envelope Pack across ALL 47 Subgenres (47 examples)
  for (const sub of subGenres) {
    const cfg = makeBaseConfig(sub);
    const midiPack = buildMidiPackForConfig(cfg);
    rows.push({
      messages: [
        {
          role: 'system',
          content:
            'You are Producer AI inside Ableton Live. Build a full 4-track native MIDI project in Key with instruments, audio effects, and clip automations tailored to the genre. Output ONLY valid JSON.',
        },
        {
          role: 'user',
          content: `Genera le tracce MIDI native su Ableton Live per ${sub} a ${cfg.bpm} BPM in tonalità ${cfg.key} con catene di mix e automazioni.`,
        },
        {
          role: 'assistant',
          content: JSON.stringify({
            reply: `Ho preparato 4 tracce MIDI in ${cfg.key} a ${cfg.bpm} BPM per ${sub}: ${midiPack.map((t) => `${t.name} (${t.nativeInstrument})`).join(', ')}.`,
            generatePrompt: false,
            abletonTracks: midiPack.map((t) => ({
              trackName: t.name,
              nativeInstrument: t.nativeInstrument,
              midiRole: t.role,
              effects: t.effects,
              automations:
                t.role === 'arp' || t.role === 'pad'
                  ? [
                      {
                        deviceName: 'Auto Filter',
                        parameterName: 'Frequency',
                        curve: t.role === 'arp' ? 'ramp-up' : 'lfo-pulse',
                        startValue: 0.2,
                        endValue: 0.9,
                        lengthBeats: 16,
                      },
                    ]
                  : [],
            })),
          }),
        },
      ],
    });
  }

  // 6e. Electronic Subgenre Sound Design, Groove & Mix Bible across ALL 47 Subgenres (47 examples)
  for (const sub of subGenres) {
    const spec = GENRE_DATABASE[sub];
    rows.push({
      messages: [
        {
          role: 'system',
          content:
            'You are Producer AI, an encyclopedia of electronic music production. Explain groove, kick-bass relation, sound design DNA, and mastering targets for each subgenre.',
        },
        {
          role: 'user',
          content: `Spiegami come produrre ${sub} a livello professionale: BPM, groove, relazione kick/basso, sound design e mastering.`,
        },
        {
          role: 'assistant',
          content: `Per produrre ${sub} al top mondiale: lavora tra ${spec.bpmRange.min}-${spec.bpmRange.max} BPM (consigliato ${spec.bpmRange.recommended} BPM) in ${spec.defaultKey} con groove ${spec.defaultGroove}. Firma ritmica: ${spec.grooveSignature}. Relazione kick/basso: ${spec.kickBassRelation}. Sound design chiave: ${spec.soundDesignDNA}. Profilo mix & mastering: ${spec.mixProfile}. Consiglio pro: ${spec.producerTip}`,
        },
      ],
    });
  }
  mark('6_SoundEngineering_And_Theory', before);

  // 7. INSTRUMENT SELECTION & GENRE CHORD/LYRIC SPARKS ACROSS PILLARS (~110 examples)
  before = rows.length;
  subGenres.forEach((sub, idx) => {
    const cfg = makeBaseConfig(sub);
    // Custom arrangement energy variation per subgenre (high/exploratory)
    const creativeCfg: ProducerConfig = {
      ...cfg,
      energy: energies[(idx + 2) % energies.length],
      bpm: Math.min(cfg.bpm + ((idx % 5) - 2), GENRE_DATABASE[sub].bpmRange.max),
      introStyle: concreteIntros[(idx + 1) % concreteIntros.length],
      moods: [
        GENRE_DATABASE[sub].suggestedMoods[0],
        'Cosmic',
        'Hypnotic',
      ],
      selectedInstruments: buildSmartInstrumentSelection({
        ...cfg,
        moods: ['Cosmic', 'Atmospheric'],
      }),
    } as ProducerConfig;
    pushPromptExample(rows, creativeCfg);

    if (idx % 2 === 0) {
      rows.push({
        messages: [
          {
            role: 'system',
            content:
              'You are an elite electronic lyricist for Suno v6 and Udio. Output ONLY valid JSON: {"sparks":[{"title":"2-3 words","styleTag":"vocal style","lyrics":"[Verse] ... [Chorus Hook] ..."}]}. Keep club hooks hypnotic and concise.',
          },
          {
            role: 'user',
            content: JSON.stringify({ genre: sub, bpm: cfg.bpm, language: 'English', moods: cfg.moods }),
          },
          {
            role: 'assistant',
            content: JSON.stringify({
              sparks: [
                {
                  title: `${cfg.moods[0]} Signal`,
                  styleTag: 'Hypnotic Whisper + Tape Delay',
                  lyrics: '[Verse]\nShadows breathe beneath the strobe\nFrequencies align the pulse\n\n[Chorus Hook]\nLost inside the endless groove\nZero gravity, move',
                },
                {
                  title: 'Neon Horizon',
                  styleTag: 'Ethereal Diva + Shimmer',
                  lyrics: '[Breakdown]\nWait for the light to break the night\nFeel the sub rise through the floor\n\n[Drop Hook]\nHold the moment, let it glow',
                },
                {
                  title: 'Static Ritual',
                  styleTag: 'Vocoder Spoken Hook',
                  lyrics: '[Pre-Drop]\nSync the clock, open the filter\n\n[Drop]\nElectric pressure in the dark',
                },
              ],
            }),
          },
        ],
      });
    }
  });
  mark('7_Creative_Variations_And_Lyrics', before);

  // 8. Merge community-dataset.jsonl if present
  const rootDir = process.cwd();
  const communityPath = path.join(rootDir, 'dataset', 'community-dataset.jsonl');
  let communityCount = 0;
  if (fs.existsSync(communityPath)) {
    const extraLines = fs
      .readFileSync(communityPath, 'utf8')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    for (const line of extraLines) {
      try {
        const parsed = JSON.parse(line) as ChatMlRow;
        if (Array.isArray(parsed.messages)) {
          rows.push(parsed);
          communityCount++;
        }
      } catch {
        // skip invalid line
      }
    }
  }

  const outDir = path.join(rootDir, 'dataset');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'producer-master-qlora.jsonl');
  fs.writeFileSync(outPath, rows.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8');

  console.log(
    `[OK] Generato dataset QLoRA Master Producer: ${rows.length} esempi totali in dataset/producer-master-qlora.jsonl`
  );
  console.log(
    `Breakdown: ${JSON.stringify({ ...counts, Community: communityCount })}`
  );
  if (rows.length < 1000) {
    throw new Error(`Dataset too small: ${rows.length} < 1000`);
  }
}

main();
