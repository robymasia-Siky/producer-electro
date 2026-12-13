import fs from 'node:fs';
import path from 'node:path';
import { GENRE_DATABASE } from '../src/data/genres.ts';
import { GOLD_PROMPT_DATABASE } from '../src/data/goldPromptDatabase.ts';
import { PRODUCER_DNA_DATABASE } from '../src/data/producerDnaDatabase.ts';
import { WORLD_INSTRUMENTS } from '../src/data/instruments.ts';
import { DEFAULT_MIX_STATE } from '../src/data/mixMastering.ts';
import { SOUND_ENGINEERING_KNOWLEDGE } from '../src/data/soundEngineeringKnowledge.ts';
import { SOUND_ENGINEER_PRESETS } from '../src/data/soundEngineerPresets.ts';
import { TOP_HITS_DATABASE } from '../src/data/topHitsDatabase.ts';
import {
  buildDeterministicPrompt,
  buildOllamaSystemPrompt,
  buildOllamaUserPrompt,
} from '../src/utils/producerBrain.ts';
import type { ProducerConfig, SelectedInstrument, StemLayerTarget, SubGenre } from '../src/types/producer.ts';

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
    ollamaModel: 'producer-ai:latest',
    mainGenre: spec.mainGenre,
    subGenre,
    blend: { enabled: false, secondarySubGenre: 'Dub Techno', ratio: 70 },
    bpm: spec.bpmRange.recommended,
    key: spec.defaultKey,
    energy: 'Peak',
    groove: spec.defaultGroove,
    trackLength: 'club',
    moods: [...spec.suggestedMoods.slice(0, 3)],
    concept: `${subGenre} warehouse club session`,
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
  };
}

function main() {
  const rows: ChatMlRow[] = [];

  // 1. All 47 Subgenres (Suno Instrumental, Suno Vocal Hooks, Udio Club, + Stem-Layer samples)
  const subGenres = Object.keys(GENRE_DATABASE) as SubGenre[];
  const stemRotation: StemLayerTarget[] = ['kick-sub', 'bassline', 'lead-arp', 'pad-atmos'];

  subGenres.forEach((sub, idx) => {
    const base = makeBaseConfig(sub);
    const sunoInst = buildDeterministicPrompt(base);
    rows.push({
      messages: [
        { role: 'system', content: buildOllamaSystemPrompt(base) },
        { role: 'user', content: buildOllamaUserPrompt(base) },
        {
          role: 'assistant',
          content: JSON.stringify({
            trackTitle: sunoInst.trackTitle,
            stylePrompt: sunoInst.stylePrompt,
            arrangementAndLyrics: sunoInst.arrangementAndLyrics,
            excludePrompt: sunoInst.excludePrompt,
            coverArtPrompt: sunoInst.coverArtPrompt,
            producerNotes: sunoInst.producerNotes,
          }),
        },
      ],
    });

    // Vocal / Udio variant
    const udioVocal: ProducerConfig = {
      ...base,
      targetPlatform: 'udio',
      vocalMode: 'hooks',
      vocalFx: ['Dub Tape Delay', 'Huge Shimmer Reverb'],
      stemTarget: idx % 3 === 0 ? stemRotation[idx % stemRotation.length] : 'full',
    };
    const udioRes = buildDeterministicPrompt(udioVocal);
    rows.push({
      messages: [
        { role: 'system', content: buildOllamaSystemPrompt(udioVocal) },
        { role: 'user', content: buildOllamaUserPrompt(udioVocal) },
        {
          role: 'assistant',
          content: JSON.stringify({
            trackTitle: udioRes.trackTitle,
            stylePrompt: udioRes.stylePrompt,
            arrangementAndLyrics: udioRes.arrangementAndLyrics,
            excludePrompt: udioRes.excludePrompt,
            coverArtPrompt: udioRes.coverArtPrompt,
            producerNotes: udioRes.producerNotes,
          }),
        },
      ],
    });
  });

  // 2. Curated Gold Prompt Database (Suno + Udio + Electronic + Reggae/Dub)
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
            trackTitle: `${gold.subGenre} Gold`,
            stylePrompt: gold.stylePrompt,
            arrangementAndLyrics: gold.arrangementAndLyrics,
            excludePrompt: gold.excludePrompt,
            producerNotes: gold.producerNotes,
          }),
        },
      ],
    });
  }

  // 3. Producer DNA Signatures (Sonic deconstruction without artist names)
  for (const dna of PRODUCER_DNA_DATABASE) {
    rows.push({
      messages: [
        {
          role: 'system',
          content:
            'You deconstruct a music producer reference into pure technical studio parameters WITHOUT EVER mentioning any artist names in "sonicConcept". Output ONLY valid JSON.',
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
            instrumentIds: dna.instrumentIds,
            sonicConcept: dna.sonicConcept,
          }),
        },
      ],
    });
  }

  // 4. Sound Engineering Knowledge + HuggingFace DiffVox / Auto-Tune Presets -> Ableton Chat Actions
  for (const rule of SOUND_ENGINEERING_KNOWLEDGE) {
    rows.push({
      messages: [
        {
          role: 'system',
          content:
            'You are Producer AI, an elite sound engineer and Ableton Live mixing/mastering specialist. Answer concisely with exact Hz, dB, ms, ratio, and Ableton native devices.',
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

  // 4b. Conversational Greetings & Direct Producer Q&A (no JSON / no Ableton plan unless requested)
  const conversationalSamples: Array<[string, string]> = [
    ['Ciao', 'Ciao! Sono pronto in studio con te. Su che genere, BPM o traccia lavoriamo oggi?'],
    ['Come stai?', 'Alla grande, console calda e pronta! Dimmi pure se vuoi impostare un nuovo brano, preparare uno stem per Suno o costruire una catena su Ableton.'],
    ['Chi sei?', 'Sono Producer AI, il tuo producer e ingegnere del suono locale. Posso consigliarti su mix e mastering, generare prompt/stems per Suno e Udio, e creare tracce MIDI e automazioni in Ableton Live.'],
    ['Come evito il fango tra kick e basso?', 'Tieni il sub sotto i 120 Hz in mono con Utility, taglia 2-4 dB sul basso alla fondamentale del kick (di solito 50-65 Hz) con EQ Eight e imposta un Sidechain Compressor sincronizzato a 1/16 del tuo BPM.'],
    ['A quanti LUFS devo esportare per i club?', 'Per i club e DJ set punta a -7 o -8 LUFS integrati con ceiling del Limiter a -0.3 dBTP, mantenendo almeno -6 dBFS di headroom prima del limiter. Per lo streaming meglio -10/-11 LUFS a -1.0 dBTP.'],
  ];
  for (const [q, a] of conversationalSamples) {
    rows.push({
      messages: [
        {
          role: 'system',
          content:
            'You are Producer AI, a friendly electronic music producer and sound engineer. Respond naturally in the user language without JSON or Ableton track plans unless asked.',
        },
        { role: 'user', content: q },
        { role: 'assistant', content: a },
      ],
    });
  }

  // 4c. World-Class Top Hits Blueprints (diverse intros, label-grade titles, full instrumentation)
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

    const out = buildDeterministicPrompt(cfg);
    const arrangement = [
      hit.arrangementCues.intro,
      hit.arrangementCues.buildup,
      hit.arrangementCues.drop,
      hit.arrangementCues.breakdown,
      hit.arrangementCues.outro,
    ].join('\n\n');

    rows.push({
      messages: [
        { role: 'system', content: buildOllamaSystemPrompt(cfg) },
        { role: 'user', content: buildOllamaUserPrompt(cfg) },
        {
          role: 'assistant',
          content: JSON.stringify({
            trackTitle: hit.titleInspiration,
            stylePrompt: out.stylePrompt,
            arrangementAndLyrics: arrangement,
            excludePrompt: out.excludePrompt,
            coverArtPrompt: out.coverArtPrompt,
            producerNotes: [
              `Scene blueprint: ${hit.scene}`,
              `Signature hook: ${hit.signatureHook}`,
              ...out.producerNotes.slice(0, 1),
            ],
          }),
        },
      ],
    });

    // Also train autonomous Rack selection from chat with confirmation gate
    rows.push({
      messages: [
        {
          role: 'system',
          content:
            'You are Producer AI inside Producer Electro. Autonomously configure rackPatch (subGenre, bpm, key, moods, concept, introStyle, instrumentIds), set generatePrompt: false, and ask the user to inspect the Rack and confirm.',
        },
        {
          role: 'user',
          content: `Preparami una traccia stile ${hit.scene} (${hit.subGenre})`,
        },
        {
          role: 'assistant',
          content: JSON.stringify({
            reply: `Ho configurato tutto in ${hit.subGenre} (${hit.bpm} BPM, ${hit.key}) con stile ${hit.scene}, strumenti e tema dedicati. Controlla le selezioni sul Rack e dimmi "conferma" per generare il prompt finale per Suno.`,
            rackPatch: {
              subGenre: hit.subGenre,
              bpm: hit.bpm,
              key: hit.key,
              groove: hit.groove,
              energy: hit.energy,
              moods: hit.moods,
              concept: hit.concept,
              introStyle: hit.introStyle,
              vocalMode: hit.vocalMode,
              instrumentIds: hit.instrumentIds,
            },
            generatePrompt: false,
          }),
        },
      ],
    });
  }

  // 5. Merge community-dataset.jsonl if present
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
    `[OK] Generato dataset QLoRA unificato: ${rows.length} esempi totali in dataset/producer-master-qlora.jsonl` +
      ` (47 sottogeneri x2=${subGenres.length * 2}, Gold=${GOLD_PROMPT_DATABASE.length}, DNA=${PRODUCER_DNA_DATABASE.length}, TopHits=${TOP_HITS_DATABASE.length * 2}, SoundEng=${SOUND_ENGINEERING_KNOWLEDGE.length + SOUND_ENGINEER_PRESETS.length}, Community=${communityCount})`
  );
}

main();
