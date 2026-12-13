export type MainGenre = 'House' | 'Techno' | 'Dub' | 'Trance' | 'Fusion';

export type HouseSubGenre =
  | 'Deep House'
  | 'Tech House'
  | 'Afro House'
  | 'Organic House'
  | 'Melodic House'
  | 'Progressive House'
  | 'Bass House'
  | 'Jackin House'
  | 'French / Nu-Disco House'
  | 'Minimal / Deep Tech'
  | 'Acid House'
  | 'Future House'
  | 'Tribal House'
  | 'Soulful / Vocal House'
  | 'Chicago / Classic House';

export type TechnoSubGenre =
  | 'Peak-Time / Driving Techno'
  | 'Melodic Techno'
  | 'Minimal Techno'
  | 'Industrial Techno'
  | 'Hard Techno / Schranz'
  | 'Acid Techno'
  | 'Hypnotic / Raw Techno'
  | 'Dub Techno'
  | 'Detroit Techno'
  | 'Psy-Techno';

export type DubSubGenre =
  | 'Classic Roots Dub'
  | 'Digital Dub / Stepper'
  | 'Ambient Dub'
  | 'Psy-Dub'
  | 'UK Bass / Dubwise'
  | 'Industrial Dub'
  | 'Space / Cosmic Dub'
  | 'Dub-Reggae Modern';

export type TranceSubGenre =
  | 'Uplifting Trance'
  | 'Progressive Trance'
  | 'Psytrance (Full-On)'
  | 'Progressive Psytrance'
  | 'Dark / Forest Psytrance'
  | 'Hi-Tech Psytrance'
  | 'Tech Trance'
  | 'Vocal Trance'
  | 'Acid Trance'
  | 'Goa Trance';

export type FusionSubGenre =
  | 'Dub-House Fusion'
  | 'Afro-Melodic Techno'
  | 'Acid-Trance Crossover'
  | 'Breakbeat-Techno Hybrid';

export type SubGenre =
  | HouseSubGenre
  | TechnoSubGenre
  | DubSubGenre
  | TranceSubGenre
  | FusionSubGenre;

export type TargetPlatform = 'suno' | 'udio';
export type StemLayerTarget =
  | 'full'
  | 'kick-sub'
  | 'drums-perc'
  | 'bassline'
  | 'lead-arp'
  | 'pad-atmos'
  | 'vocals'
  | 'fx-risers';
export type GenerationMode = 'ollama' | 'instant';
export type TrackLength = 'teaser' | 'radio' | 'club' | 'extended';
export type IntroStyle =
  | 'auto'
  | 'ambient-drone'
  | 'melodic-arp'
  | 'stripped-perc'
  | 'acid-modular'
  | 'dub-vinyl'
  | 'vocal-whisper'
  | 'cold-drop';
export type EnergyLevel = 'Low' | 'Medium' | 'High' | 'Peak' | 'Explosive';
export type GrooveFeel =
  | 'Straight 4/4'
  | 'Swung 16ths'
  | 'Rolling 16th'
  | 'Half-Time Dub'
  | 'Broken / Syncopated';

export type MoodOption =
  | 'Dark'
  | 'Hypnotic'
  | 'Euphoric'
  | 'Atmospheric'
  | 'Peak-Time'
  | 'Melancholic'
  | 'Industrial'
  | 'Spiritual'
  | 'Cosmic'
  | 'Trippy'
  | 'Uplifting'
  | 'Raw'
  | 'Acidic'
  | 'Deep'
  | 'Sensual'
  | 'Groovy'
  | 'Aggressive'
  | 'Ethereal'
  | 'Nostalgic'
  | 'Futuristic'
  | 'Relentless'
  | 'Eerie'
  | 'Dubby'
  | 'Lush'
  | 'Driving'
  | 'Tribal'
  | 'Cinematic'
  | 'Dreamy'
  | 'Transcendent'
  | 'Minimalist'
  | 'Gritty'
  | 'Psychedelic'
  | 'Warm'
  | 'Cybernetic'
  | 'Ritualistic'
  | 'Nocturnal';

export type KeyOption =
  | 'AI Decide'
  | 'C minor'
  | 'C major'
  | 'C# minor'
  | 'D minor'
  | 'D major'
  | 'D# minor'
  | 'E minor'
  | 'E Phrygian'
  | 'F minor'
  | 'F# minor'
  | 'G minor'
  | 'G Dorian'
  | 'G# minor'
  | 'A minor'
  | 'A Harmonic Minor'
  | 'Bb minor'
  | 'B minor';

export type InstrumentCategory =
  | 'Synthesizers'
  | 'Drum Machines'
  | 'Bass & Sub'
  | 'Keys & Organs'
  | 'Guitars & Plucked'
  | 'Orchestral Strings'
  | 'Brass & Woodwinds'
  | 'World Percussion'
  | 'Vocals & Choirs'
  | 'FX & Foley';

export type InstrumentRole =
  | 'Lead'
  | 'Bass'
  | 'Pad/Atmos'
  | 'Arp/Pluck'
  | 'Rhythm/Perc'
  | 'FX/Texture'
  | 'Vocal';

export interface InstrumentItem {
  id: string;
  name: string;
  category: InstrumentCategory;
  defaultRole: InstrumentRole;
  promptTag: string;
  origin?: string;
  tags: string[];
}

export interface SelectedInstrument {
  id: string;
  name: string;
  promptTag: string;
  role: InstrumentRole;
  isCustom?: boolean;
}

export interface GenreSpec {
  mainGenre: MainGenre;
  subGenre: SubGenre;
  bpmRange: { min: number; max: number; recommended: number };
  defaultKey: KeyOption;
  defaultGroove: GrooveFeel;
  description: string;
  grooveSignature: string;
  kickBassRelation: string;
  soundDesignDNA: string;
  mixProfile: string;
  suggestedInstruments: string[]; // instrument IDs
  suggestedMoods: MoodOption[];
  producerTips: string[];
}

export interface MixModule<T extends string = string> {
  enabled: boolean;
  value: T;
}

export interface MixMasteringState {
  sidechain: MixModule<
    'Subtle Glue' | 'Classic 4/4 Pump' | 'Heavy French-House Duck' | 'Offbeat Dub Duck' | 'Ghost Kick Trigger'
  >;
  subMono: MixModule<'Mono <80Hz' | 'Mono <90Hz' | 'Mono <120Hz' | 'Wide Stereo Sub'>;
  kickCharacter: MixModule<
    'Deep Analog 808' | 'Punchy 909' | 'Clicky Transient' | 'Distorted Industrial' | 'Warm Subby' | 'Warehouse Rumble'
  >;
  bassTexture: MixModule<
    'Pure Sine Sub' | 'Tube Saturated' | 'Acid 303 Resonant' | 'Rolling 16th Psy' | 'Reese Wide' | 'FM Pluck Sub'
  >;
  stereoWidth: MixModule<'Club Mono-Safe' | 'Wide Atmospheric' | 'Hyper-Wide Binaural' | 'Haas Micro-Spread'>;
  midSide: MixModule<'M/S Wide Sides' | 'Focused Center Punch' | '3D Binaural Depth' | 'Balanced Stereo'>;
  reverbEngine: MixModule<
    'Spring Dub Tank' | 'Vintage Plate' | 'Massive Shimmer Hall' | 'Tight Club Room' | 'Bone Dry' | 'Gated 80s Hall'
  >;
  delayMatrix: MixModule<
    'Analog Tape Echo' | 'Dotted-8th Ping-Pong' | 'Dub Feedback Oscillation' | 'Slapback' | 'Granular Pitch Delay'
  >;
  busCompression: MixModule<
    'SSL G-Bus Glue' | 'Parallel NY Crunch' | 'Heavy Brickwall Club' | 'Open Dynamic' | 'Multiband OTT Glue'
  >;
  transientShaper: MixModule<'Punchy Attack' | 'Smoothed Sustain' | 'Clipped Drum Bus' | 'Snappy Tops'>;
  saturation: MixModule<
    'Warm Tape 15ips' | 'Tube Overdrive' | 'Console Analog Heat' | 'Crisp Digital' | 'Lo-Fi Bitcrushed' | 'Soft Clipper Drive'
  >;
  loudnessTarget: MixModule<
    'Festival -6 LUFS' | 'Club Ready -8 LUFS' | 'Streaming -10 LUFS' | 'Dynamic Vinyl -12 LUFS' | 'Audiophile -14 LUFS'
  >;
  headroomCeiling: MixModule<'-0.3 dBTP Club Loud' | '-1.0 dBTP Streaming' | 'Analog 0dBVU Warm'>;
  spectralTilt: MixModule<'Sub-Heavy Dark' | 'Warm Analog' | 'Crisp Modern Highs' | 'Mid-Scooped' | 'De-Harsh Smooth'>;
  mediumEra: MixModule<'90s Analog Vinyl' | '2000s CDJ Club' | 'Modern 2026 Festival' | 'Dubplate Acetate' | 'Berlin Tape Master'>;
}

export type VocalMode = 'instrumental' | 'hooks' | 'full-lyrics';
export type VocalGender = 'auto' | 'male' | 'female';

export interface SunoAdvancedSettings {
  vocalGender: VocalGender;
  durationSec: number | null; // null = auto from trackLength
  maxMode: boolean;
  weirdness: number; // 0-100 (Experimental results)
  styleInfluence: number; // 0-100 (Loose -> Strict)
  variety: number; // 0-100 (Exact style -> High variety)
  personalize: boolean;
}
export type ChoirMode =
  | 'none'
  | 'gospel-house'
  | 'ethereal-trance'
  | 'dark-gregorian'
  | 'dub-harmony'
  | 'rave-crowd';

export type VocalChopStyle =
  | 'none'
  | 'gated-stutter'
  | 'formant-shifted'
  | 'reverse-swells'
  | 'micro-sliced';

export type VocalFxOption =
  | 'Dub Tape Delay'
  | 'Huge Shimmer Reverb'
  | 'Vocoder / Talkbox'
  | 'Telephone Bandpass'
  | 'Pitch-Down -12st'
  | 'Bitcrush / Distortion'
  | 'Auto-Tune Robotic'
  | 'Breathy Whisper Layer'
  | 'Formant Shift'
  | 'Stereo Doubler'
  | 'Slapback Echo'
  | 'Spring Reverb Splash'
  | 'Filter Megaphone'
  | 'Reverse Reverb Swell';

export type InstrumentFxOption =
  | 'Filter Sweep / LFO'
  | 'Granular Freeze'
  | 'Step-Arpeggiator'
  | 'Tape Wobble'
  | 'Shimmer Wash'
  | 'Acid Resonance'
  | 'Sidechain Gate'
  | 'Vinyl Crackle Layer'
  | 'Ping-Pong Delay'
  | 'Phaser / Flanger Sweep'
  | 'Chorus Analog Ensemble'
  | 'Ring Modulator'
  | 'Bitcrush Lo-Fi'
  | 'Transient Shaper'
  | 'Stereo Widener'
  | 'Dub Spring Tank';

export type LanguageOption =
  | 'English'
  | 'Italiano'
  | 'Español'
  | 'Français'
  | 'Deutsch'
  | 'Português'
  | 'Jamaican Patois'
  | 'Japanese'
  | 'Arabic';

export type ArrangementSectionId =
  | 'intro'
  | 'buildup'
  | 'drop1'
  | 'breakdown'
  | 'buildup2'
  | 'drop2'
  | 'outro';

export interface ArrangementSectionConfig {
  id: ArrangementSectionId;
  label: string;
  enabled: boolean;
  energy: number; // 1-10
}

export interface GenreBlendConfig {
  enabled: boolean;
  secondarySubGenre: SubGenre;
  ratio: number; // primary % (e.g. 70 means 70% primary / 30% secondary)
}

export interface ProducerConfig {
  targetPlatform: TargetPlatform;
  sunoMaxChars: 200 | 500 | 1000;
  generationMode: GenerationMode;
  ollamaModel: string;
  mainGenre: MainGenre;
  subGenre: SubGenre;
  blend: GenreBlendConfig;
  bpm: number;
  key: KeyOption;
  energy: EnergyLevel;
  groove: GrooveFeel;
  trackLength: TrackLength;
  moods: MoodOption[];
  concept: string;
  selectedInstruments: SelectedInstrument[];
  mixMastering: MixMasteringState;
  arrangement: ArrangementSectionConfig[];
  vocalMode: VocalMode;
  vocalStyle: string;
  choirMode: ChoirMode;
  primaryLanguage: LanguageOption;
  secondaryLanguage: LanguageOption | 'None';
  vocalChops: VocalChopStyle;
  vocalFx: VocalFxOption[];
  instrumentFx: InstrumentFxOption[];
  customLyrics: string;
  excludeStyles: string;
  sunoSettings?: SunoAdvancedSettings;
  stemTarget?: StemLayerTarget;
  introStyle?: IntroStyle;
}

export interface GeneratedPromptResult {
  trackTitle: string;
  stylePrompt: string;
  arrangementAndLyrics: string;
  excludePrompt: string;
  coverArtPrompt?: string;
  producerNotes: string[];
  engineUsed: 'ollama' | 'deterministic';
  modelName?: string;
  targetPlatform: TargetPlatform;
  generatedAt: string;
}

export interface EpReleasePack {
  trackTitle: string;
  clubMix: GeneratedPromptResult;
  dubInstrumental: GeneratedPromptResult;
  radioEdit: GeneratedPromptResult;
}

export interface ConceptSparkOption {
  title: string;
  concept: string;
  vibeTag: string;
}

export interface LyricSparkOption {
  title: string;
  styleTag: string;
  lyrics: string;
}

export interface QualityReport {
  overallScore: number; // 0-100
  genreCoherence: number;
  mixClarity: number;
  tokenEfficiency: number;
  clubReadiness: number;
  warnings: string[];
  highlights: string[];
}

export interface HistoryEntry {
  id: string;
  title: string;
  config: ProducerConfig;
  result: GeneratedPromptResult;
  quality: QualityReport;
  starred?: boolean;
  createdAt: string;
}

export interface OllamaModelInfo {
  name: string;
  size: number;
  modifiedAt: string;
  parameterSize?: string;
  quantization?: string;
}

export interface OllamaStatus {
  installed: boolean;
  running: boolean;
  endpoint: string;
  models: OllamaModelInfo[];
  error?: string;
}

export type FeedbackVote = 'up' | 'down' | null;

export interface LearnedExample {
  id: string;
  source: 'user' | 'curated';
  targetPlatform: TargetPlatform;
  mainGenre: MainGenre | 'Reggae';
  subGenre: string;
  bpm: number;
  vocalMode: VocalMode;
  stylePrompt: string;
  arrangementAndLyrics: string;
  excludePrompt: string;
  producerNotes: string[];
  configSnapshot?: ProducerConfig;
  createdAt: string;
}
