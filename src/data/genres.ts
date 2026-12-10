import type { GenreSpec, MainGenre, SubGenre } from '../types/producer.ts';

export const MAIN_GENRES: MainGenre[] = ['House', 'Techno', 'Dub', 'Trance', 'Fusion'];

export const GENRE_DATABASE: Record<SubGenre, GenreSpec> = {
  // =========================================================================
  // HOUSE (15 subgenres)
  // =========================================================================
  'Deep House': {
    mainGenre: 'House',
    subGenre: 'Deep House',
    bpmRange: { min: 118, max: 124, recommended: 122 },
    defaultKey: 'F minor',
    defaultGroove: 'Swung 16ths',
    description:
      'Calore analogico, accordi jazz-soul filtrati e bassline avvolgenti su un groove 4/4 morbido e ipnotico da club intimo.',
    grooveSignature:
      '4/4 steady pulse with 54-58% MPC 16th-note swing, ghosted shaker offbeats, crisp rimshot backbeat, and laid-back open hi-hats',
    kickBassRelation:
      'Warm round 909/808 hybrid kick centered at 55-60Hz with gentle 2-3dB sidechain ducking around a melodic sine-sub or FM organ bass',
    soundDesignDNA:
      'Minor 9th Rhodes Mk1 and Juno-60 chord stabs through low-pass resonant filters, subtle tape saturation, and lush plate/spring tails',
    mixProfile:
      'Warm analog tilt, rolled-off ultra-highs above 15kHz, mono sub below 100Hz, wide mid-stereo chord pads, dynamic -9 to -10 LUFS club master',
    suggestedInstruments: [
      'roland-tr909',
      'rhodes-mk1',
      'roland-juno-60',
      'analog-sine-sub',
      'korg-m1-organ',
      'shaker-tambourine',
      'tape-delay-fx',
    ],
    suggestedMoods: ['Deep', 'Sensual', 'Atmospheric', 'Groovy', 'Hypnotic'],
    producerTips: [
      'Usa accordi min7/min9 su un synth polifonico con inviluppo filtro lento per dare respiro al groove.',
      'Applica uno swing del 55-58% solo su hi-hat, shaker e ghost percussions lasciando la cassa dritta.',
      'Mantieni la bassline tra 45Hz e 120Hz con leggera saturazione a nastro per farla emergere anche su impianti piccoli.',
    ],
  },

  'Tech House': {
    mainGenre: 'House',
    subGenre: 'Tech House',
    bpmRange: { min: 124, max: 130, recommended: 127 },
    defaultKey: 'A minor',
    defaultGroove: 'Swung 16ths',
    description:
      'Groove chirurgico e percussivo guidato da cassa punchy, bassline sincopate e micro-hook vocali tagliati per il dancefloor.',
    grooveSignature:
      'Tight 4/4 club groove with driving offbeat open hats, shuffled 16th-note top loops, crisp claps on 2 & 4, and syncopated tom fills',
    kickBassRelation:
      'Punchy short-decay 909 kick with click transient at 3kHz; rolling syncopated sub/saw bass tightly sidechained on every quarter note',
    soundDesignDNA:
      'Short percussive synth stabs, pitch-modulated tom/conga hits, chopped spoken-word vocal hooks, and filtered white-noise risers',
    mixProfile:
      'Club-ready -7.5 to -8 LUFS, tight mono low-end under 110Hz, forward midrange transients, crisp 8-12kHz hat sheen, dry room ambience',
    suggestedInstruments: [
      'roland-tr909',
      'moog-sub37',
      'analog-sine-sub',
      'congas',
      'vocal-chop-sampler',
      'percussion-rack',
    ],
    suggestedMoods: ['Groovy', 'Peak-Time', 'Raw', 'Dark'],
    producerTips: [
      'Taglia la coda del kick intorno ai 180-220ms per lasciare spazio netto alla bassline sincopata.',
      'Costruisci il groove con call-and-response tra sub-bass e percussioni latine/tom accordati.',
      'Inserisci brevi pause di 1-2 beat prima del drop per massimizzare l’impatto della ripartenza.',
    ],
  },

  'Afro House': {
    mainGenre: 'House',
    subGenre: 'Afro House',
    bpmRange: { min: 118, max: 124, recommended: 121 },
    defaultKey: 'G minor',
    defaultGroove: 'Swung 16ths',
    description:
      'Poliritmie tribali organiche, percussioni suonate a mano, cori spirituali e synth caldi su una cassa profonda e ipnotica.',
    grooveSignature:
      'Polyrhythmic 3-against-2 afro-percussion bed (congas, djembe, shaker, woodblock) layered over a steady 4/4 pulse with organic human micro-timing',
    kickBassRelation:
      'Deep warm round kick at 52Hz paired with a bouncy log-drum or sub-octave sine bass leaving generous breathing room between hits',
    soundDesignDNA:
      'Acoustic hand percussion ensembles, marimba/kalimba plucks, emotional analog pad swells, and chanting call-and-response vocal phrases',
    mixProfile:
      'Organic wide stereo field for percussion panning, warm console saturation, airy natural room reverb, dynamic -9 LUFS master',
    suggestedInstruments: [
      'congas',
      'djembe',
      'shaker-tambourine',
      'kalimba-marimba',
      'analog-sine-sub',
      'prophet-6',
      'tribal-vocal-chant',
    ],
    suggestedMoods: ['Spiritual', 'Groovy', 'Hypnotic', 'Sensual', 'Uplifting'],
    producerTips: [
      'Panoramizza conga, djembe e shaker su piani stereo differenti evitando di quantizzare tutto al 100%.',
      'Usa un basso caldo e semplice (2-3 note per battuta) per non affollare le poliritmie percussive.',
      'Integra riverberi naturali a coda corta sulle percussioni per simulare uno spazio acustico reale.',
    ],
  },

  'Organic House': {
    mainGenre: 'House',
    subGenre: 'Organic House',
    bpmRange: { min: 116, max: 122, recommended: 120 },
    defaultKey: 'D minor',
    defaultGroove: 'Swung 16ths',
    description:
      'Strumenti acustici ed etnici immersi in texture ambientali, handpan, chitarre pizzicate e un battito caldo da tramonto.',
    grooveSignature:
      'Soft brushed 4/4 kick with organic foley shakers, rim clicks, tabla/frame-drum accents, and gentle unquantized human swing',
    kickBassRelation:
      'Soft transient low-passed kick blended seamlessly into a sustained, warm Moog-style sub bass with gentle envelope release',
    soundDesignDNA:
      'Handpan, oud, acoustic nylon pluck, bowed cello/strings, field recordings (wind, vinyl, rain), and granular shimmer delays',
    mixProfile:
      'Warm analog spectral balance, lush stereo width above 250Hz, soft transient ceiling, airy plate/hall reverb, -10 LUFS dynamic master',
    suggestedInstruments: [
      'handpan',
      'tabla-percussion',
      'acoustic-nylon-guitar',
      'moog-sub37',
      'cello-strings',
      'field-recording-foley',
      'tape-delay-fx',
    ],
    suggestedMoods: ['Atmospheric', 'Ethereal', 'Spiritual', 'Deep', 'Melancholic'],
    producerTips: [
      'Ammorbidisci l’attacco del kick con un transient shaper o un LPF a 6kHz per integrarlo con gli strumenti acustici.',
      'Sfrutta field recordings e foley filtrati come letto costante al posto del classico hi-hat continuo.',
      'Usa delay a nastro in send su handpan e pizzicati per creare profondità senza sporcare il centro.',
    ],
  },

  'Melodic House': {
    mainGenre: 'House',
    subGenre: 'Melodic House',
    bpmRange: { min: 120, max: 125, recommended: 123 },
    defaultKey: 'C# minor',
    defaultGroove: 'Straight 4/4',
    description:
      'Arpeggi emotivi, progressioni armoniche cinematografiche e pad analogici avvolgenti su un groove house moderno e raffinato.',
    grooveSignature:
      'Crisp 4/4 pulse with subtle 16th-note hats, rolling percussive rimshots, and long build-ups driven by snare rolls and filter automation',
    kickBassRelation:
      'Tight punchy kick at 55Hz locked with a driving 8th/16th rolling analog bassline carved cleanly with dynamic sidechain',
    soundDesignDNA:
      'Expressive Prophet/OB-6 arpeggios with automated cutoff and resonance, lush detuned saw pads, piano motifs, and atmospheric risers',
    mixProfile:
      'Wide cinematic stereo image, rich 200-500Hz harmonic warmth, sparkling 10kHz+ air, controlled club low-end at -8.5 LUFS',
    suggestedInstruments: [
      'prophet-6',
      'oberheim-ob6',
      'moog-sub37',
      'roland-tr909',
      'grand-piano',
      'shimmer-pad',
    ],
    suggestedMoods: ['Euphoric', 'Melancholic', 'Atmospheric', 'Uplifting', 'Deep'],
    producerTips: [
      'Automatizza apertura del filtro e decay sull’arpeggio principale lungo 16-32 battute per creare tensione naturale.',
      'Sovrapponi un pianoforte morbido all’attacco del synth pad nei breakdown per aumentare l’impatto emotivo.',
      'Taglia le basse frequenze di pad e arpeggi sotto i 140Hz con un filtro 24dB/oct per mantenere pulito il sub.',
    ],
  },

  'Progressive House': {
    mainGenre: 'House',
    subGenre: 'Progressive House',
    bpmRange: { min: 124, max: 128, recommended: 126 },
    defaultKey: 'E minor',
    defaultGroove: 'Straight 4/4',
    description:
      'Strutture epiche in continua evoluzione, synth stratificati, bassline solide e grandi aperture melodiche da mainstage.',
    grooveSignature:
      'Driving 4/4 beat with crisp offbeat open hats, layered clap-snare combos, and long tension-building rhythmic transitions',
    kickBassRelation:
      'Big punchy club kick at 55Hz paired with a wide layered mid-bass + clean mono sine sub ducked smoothly on the quarter note',
    soundDesignDNA:
      'Stacked supersaw chords, gated pluck leads, evolving white-noise sweeps, atmospheric choirs, and wide ping-pong delays',
    mixProfile:
      'Festival-ready wide stereo chorus, crisp high-end presence, tight SSL-glued drum bus, loud -7 to -8 LUFS club master',
    suggestedInstruments: [
      'supersaw-lead',
      'roland-tr909',
      'analog-sine-sub',
      'roland-jp8000',
      'shimmer-pad',
      'grand-piano',
    ],
    suggestedMoods: ['Euphoric', 'Uplifting', 'Peak-Time', 'Atmospheric'],
    producerTips: [
      'Costruisci l’arrangiamento per addizione e sottrazione ogni 8 o 16 battute mantenendo il motore ritmico costante.',
      'Separa sempre il sub mono (sotto 95Hz) dal mid-bass stereo per dare ampiezza senza perdere potenza.',
      'Usa layer multipli sul lead principale (pluck + saw + shimmer) compressi insieme su un bus dedicato.',
    ],
  },

  'Bass House': {
    mainGenre: 'House',
    subGenre: 'Bass House',
    bpmRange: { min: 126, max: 132, recommended: 128 },
    defaultKey: 'F minor',
    defaultGroove: 'Straight 4/4',
    description:
      'Impatto da festival ad alta energia con bassi FM aggressivi, wobble modulati, cassa pesante e drop esplosivi.',
    grooveSignature:
      'Hard-hitting 4/4 club rhythm with snappy snares, metallic trap-influenced hat rolls, and sudden silence gaps before bass drops',
    kickBassRelation:
      'Short, super-punchy distorted kick with aggressive 4-6dB sidechain trigger carving space for complex FM/wavetable bass fills',
    soundDesignDNA:
      'Serum/FM growls, metallic formant basses, pitch-bent donk leads, heavy OTT multiband compression, and aggressive distortion',
    mixProfile:
      'Hyper-loud -5.5 to -6.5 LUFS festival master, aggressive midrange bite at 1-4kHz, brickwall-controlled transients, dry tight room',
    suggestedInstruments: [
      'fm-wobble-bass',
      'wavetable-growl-synth',
      'roland-tr909',
      'analog-sine-sub',
      'vocal-chop-sampler',
      'distortion-fx-unit',
    ],
    suggestedMoods: ['Aggressive', 'Peak-Time', 'Raw', 'Futuristic'],
    producerTips: [
      'Lascia il sub-bass pulito in mono sotto i 100Hz mentre processi con chorus e distorsione solo gli armonici medio-alti.',
      'Alterna 2 o 3 patch di basso diverse in call-and-response dentro lo stesso drop per mantenere alta l’adrenalina.',
      'Usa micro-tagli di silenzio di mezzo beat prima del colpo di basso principale per amplificare il punch.',
    ],
  },

  'Jackin House': {
    mainGenre: 'House',
    subGenre: 'Jackin House',
    bpmRange: { min: 123, max: 128, recommended: 125 },
    defaultKey: 'G minor',
    defaultGroove: 'Swung 16ths',
    description:
      'Spirito Chicago anni ’90 rinfrescato: sample funk filtrati, swing marcato, bassi rimbalzanti e groove irresistibile.',
    grooveSignature:
      'Heavy 58-62% MPC swing on 16th notes, jacking 909 hi-hats, snappy claps, and syncopated funky snare ghost hits',
    kickBassRelation:
      'Thumping 909 kick with warm mid-low punch interlocked with a bouncy, syncopated slapped-style or filtered funk bassline',
    soundDesignDNA:
      'Chopped disco/funk brass and guitar loops, filtered Rhodes stabs, pitched-up vocal shouts, and gritty 12-bit sampler crunch',
    mixProfile:
      'Punchy vintage console warmth, lively midrange groove, audible glue compression on drums, -8.5 LUFS club master',
    suggestedInstruments: [
      'roland-tr909',
      'akai-mpc-sampler',
      'funk-slap-bass',
      'brass-section-stabs',
      'rhodes-mk1',
      'shaker-tambourine',
    ],
    suggestedMoods: ['Groovy', 'Nostalgic', 'Raw', 'Uplifting'],
    producerTips: [
      'Spingi lo swing intorno al 60% sugli hi-hat e sulle percussioni per ottenere il tipico rimbalzo jackin.',
      'Filtra i sample funk con un passa-banda risonante prima di comprimerli pesantemente insieme al drum bus.',
      'Usa brevi vocal shout su 12-bit sampler per scandire i cambi di sezione ogni 8 battute.',
    ],
  },

  'French / Nu-Disco House': {
    mainGenre: 'House',
    subGenre: 'French / Nu-Disco House',
    bpmRange: { min: 118, max: 125, recommended: 122 },
    defaultKey: 'A minor',
    defaultGroove: 'Swung 16ths',
    description:
      'Filter-house parigino e groove nu-disco con chitarre funky, bassi slap, archi disco e pumping sidechain inconfondibile.',
    grooveSignature:
      'Bouncy 4/4 disco-house pulse with crisp acoustic-hybrid claps, tambourine 16ths, and exaggerated quarter-note sidechain breathing',
    kickBassRelation:
      'Punchy mid-forward disco kick triggering heavy French-house bus compression that ducks the entire harmonic bed dramatically',
    soundDesignDNA:
      'Phaser-swept disco string samples, slap electric bass, Nile Rodgers-style clean rhythm guitar, talkbox hooks, and resonant LPF sweeps',
    mixProfile:
      'Bright, glossy 10kHz sheen, heavy SSL/Alesis 3630 pumping bus compression, warm tape saturation, -8 LUFS club master',
    suggestedInstruments: [
      'funk-guitar-clean',
      'funk-slap-bass',
      'disco-strings',
      'vocoder-talkbox',
      'roland-tr909',
      'phaser-filter-fx',
    ],
    suggestedMoods: ['Groovy', 'Euphoric', 'Nostalgic', 'Uplifting'],
    producerTips: [
      'Applica un compressore bus aggressivo (stile Alesis 3630) pilotato dal kick su tutto il gruppo strumenti per il tipico effetto pump.',
      'Automatizza un filtro passa-basso risonante (LPF + phaser) nei build-up per transizioni stile French Touch.',
      'Doppietta la bassline con un basso elettrico reale o emulato e un sub sine pulito sotto gli 80Hz.',
    ],
  },

  'Minimal / Deep Tech': {
    mainGenre: 'House',
    subGenre: 'Minimal / Deep Tech',
    bpmRange: { min: 125, max: 130, recommended: 128 },
    defaultKey: 'C minor',
    defaultGroove: 'Swung 16ths',
    description:
      'Spazi sottrattivi, micro-percussioni glitchate, sub avvolgenti e groove ipnotico costruito su dettagli chirurgici.',
    grooveSignature:
      'Sparse, surgical 4/4 groove with micro-edited clicks, dry woodblocks, subtle 16th shuffle, and hypnotic offbeat hat interplay',
    kickBassRelation:
      'Tight, low-end focused kick at 50Hz interacting in call-and-response with a warm, sub-heavy rolling sine/triangle bassline',
    soundDesignDNA:
      'Micro-sampled FM blips, short dub-chords with modulated delay feedback, dry rimshots, vinyl crackle beds, and glitchy vocal artifacts',
    mixProfile:
      'Ultra-clean headroom, surgical EQ separation, bone-dry foreground drums contrasted against wide stereo delay throws, -9 LUFS',
    suggestedInstruments: [
      'roland-tr909',
      'analog-sine-sub',
      'elektron-digitakt',
      'fm-perc-synth',
      'dub-chord-synth',
      'tape-delay-fx',
    ],
    suggestedMoods: ['Hypnotic', 'Deep', 'Dark', 'Groovy'],
    producerTips: [
      'Togli invece di aggiungere: se un elemento non serve al groove, eliminalo per dare peso ai micro-suoni.',
      'Usa brevi send su delay stereo con feedback modulato per far viaggiare singole percussioni nello spazio.',
      'Lavora su variazioni di velocity e micro-pitch sugli hi-hat per evitare qualsiasi effetto meccanico.',
    ],
  },

  'Acid House': {
    mainGenre: 'House',
    subGenre: 'Acid House',
    bpmRange: { min: 122, max: 128, recommended: 125 },
    defaultKey: 'A minor',
    defaultGroove: 'Straight 4/4',
    description:
      'L’essenza ipnotica della Roland TB-303 squelchy su drum machine TR-808/909 crude, diretta dai warehouse anni ’80.',
    grooveSignature:
      'Raw 4/4 analog machine groove with driving 909 open hats, snappy 808 claps, cowbell accents, and relentless 16th-note 303 accents',
    kickBassRelation:
      'Punchy raw 909/808 kick sitting solidly beneath a squelchy, resonant TB-303 acid line that occupies the low-mid and upper-mid spectrum',
    soundDesignDNA:
      'Overdriven Roland TB-303 sawtooth/square sequences with live cutoff, resonance, env-mod, and accent automation over analog drums',
    mixProfile:
      'Raw analog tape crunch, prominent 600Hz-3kHz resonant acid bite, tight mono low-end, vintage plate reverb on claps, -9 LUFS',
    suggestedInstruments: [
      'roland-tb303',
      'roland-tr909',
      'roland-tr808',
      'analog-sine-sub',
      'overdrive-pedal-fx',
    ],
    suggestedMoods: ['Acidic', 'Hypnotic', 'Raw', 'Trippy', 'Nostalgic'],
    producerTips: [
      'Programma gli accenti e gli slide sul pattern 303 prima di toccare cutoff e risonanza: il groove nasce lì.',
      'Passa la TB-303 in un leggero overdrive analogico per far cantare la risonanza senza perdere corpo.',
      'Mantieni la drum machine asciutta e cruda, usando un riverbero corto solo su clap e snare.',
    ],
  },

  'Future House': {
    mainGenre: 'House',
    subGenre: 'Future House',
    bpmRange: { min: 124, max: 128, recommended: 126 },
    defaultKey: 'G minor',
    defaultGroove: 'Swung 16ths',
    description:
      'Bassi metallici FM rimbalzanti, lead brillanti, accordi staccati e drop ad alto impatto melodico-ritmico.',
    grooveSignature:
      'Bouncy swung 4/4 club beat with snappy snares, energetic pre-drop fills, and syncopated metallic bass rhythms',
    kickBassRelation:
      'Crisp, punchy modern kick with tight sub transient aggressively sidechained against a bright, metallic FM pluck bass',
    soundDesignDNA:
      'Don-Diablo/Tchami-style FM metallic organ basses, pitch-enveloped synth plucks, bright piano chords, and pitched vocal chops',
    mixProfile:
      'Bright, hyper-clean modern digital mix, prominent 2-5kHz pluck attack, tight mono sub under 100Hz, -7 LUFS club master',
    suggestedInstruments: [
      'fm-metallic-bass',
      'roland-tr909',
      'analog-sine-sub',
      'korg-m1-organ',
      'grand-piano',
      'vocal-chop-sampler',
    ],
    suggestedMoods: ['Peak-Time', 'Euphoric', 'Groovy', 'Futuristic'],
    producerTips: [
      'Combina un sub sine pulito in mono con uno o due layer FM medio-alti per ottenere il tipico bounce metallico.',
      'Usa un pitch envelope velocissimo (10-20ms) sull’attacco del basso per dargli carattere percussivo.',
      'Sfrutta vocal chop format-shifted nel ritornello come controcanto alla melodia di basso.',
    ],
  },

  'Tribal House': {
    mainGenre: 'House',
    subGenre: 'Tribal House',
    bpmRange: { min: 124, max: 129, recommended: 126 },
    defaultKey: 'E minor',
    defaultGroove: 'Swung 16ths',
    description:
      'Percussioni dense e ipnotiche, tom rullanti, groove incessante e tensione crescente pensata per lunghi set da club.',
    grooveSignature:
      'Relentless 4/4 rolling percussion engine built on interlocking conga, bongo, tom, and shaker patterns with driving offbeat hats',
    kickBassRelation:
      'Heavy, chest-thumping 909 kick paired with a minimal, hypnotic sub-bass pulse that reinforces the percussive downbeats',
    soundDesignDNA:
      'Tuned tom ensembles, heavy conga/bongo loops, filtered synth stabs, short breathy vocal chants, and long tension-building white-noise sweeps',
    mixProfile:
      'Thick low-mid percussive weight, wide stereo tom panning, tight room reverb glue on drums, club-ready -8 LUFS master',
    suggestedInstruments: [
      'congas',
      'bongo-toms',
      'roland-tr909',
      'shaker-tambourine',
      'analog-sine-sub',
      'tribal-vocal-chant',
    ],
    suggestedMoods: ['Hypnotic', 'Peak-Time', 'Raw', 'Groovy'],
    producerTips: [
      'Accorda i tom e le conga sulla tonica e sulla quinta della traccia per trasformare il ritmo in melodia.',
      'Usa compressori paralleli sul bus percussioni per ottenere densità costante senza schiacciare i transienti.',
      'Costruisci la tensione con filtraggi lenti sui tamburi invece di affidarti a grandi breakdown melodici.',
    ],
  },

  'Soulful / Vocal House': {
    mainGenre: 'House',
    subGenre: 'Soulful / Vocal House',
    bpmRange: { min: 119, max: 124, recommended: 122 },
    defaultKey: 'D minor',
    defaultGroove: 'Swung 16ths',
    description:
      'Voci gospel e R&B potenti, pianoforti caldi, organi Hammond, bassi suonati e un groove pieno di anima ed energia positiva.',
    grooveSignature:
      'Warm swinging 4/4 groove with live-feeling tambourines, crisp claps, shuffle hats, and expressive drum fills',
    kickBassRelation:
      'Warm round kick with gentle punch supporting a melodic, groovy electric or upright-style bassline with smooth sidechain glue',
    soundDesignDNA:
      'Gospel/soul lead vocals and harmonies, Hammond B3 organ swells, Rhodes Mk1 chords, live brass stabs, and warm string pads',
    mixProfile:
      'Vocal-forward warm analog mix, rich 300-800Hz midrange body, lush plate reverb on vocals, open dynamic -9.5 LUFS master',
    suggestedInstruments: [
      'gospel-choir',
      'rhodes-mk1',
      'hammond-b3',
      'electric-bass',
      'roland-tr909',
      'brass-section-stabs',
      'shaker-tambourine',
    ],
    suggestedMoods: ['Uplifting', 'Euphoric', 'Sensual', 'Groovy', 'Nostalgic'],
    producerTips: [
      'Scava leggermente tra 1kHz e 3kHz su piano e organo con EQ dinamico in sidechain alla voce principale.',
      'Usa armonie vocali doppiate e pannate L/R nei ritornelli per aprire il mix in modo naturale.',
      'Aggiungi un tamburello suonato a mano sui sedicesimi per legare la drum machine agli strumenti acustici.',
    ],
  },

  'Chicago / Classic House': {
    mainGenre: 'House',
    subGenre: 'Chicago / Classic House',
    bpmRange: { min: 120, max: 126, recommended: 123 },
    defaultKey: 'C minor',
    defaultGroove: 'Swung 16ths',
    description:
      'Le radici pure della House: drum machine TR-909/707, organi M1, pianoforti Korg, bassline Juno e calore analogico su nastro.',
    grooveSignature:
      'Classic 4/4 hardware machine groove with crisp 909/707 hi-hats, pitched snare rolls, and raw analog swing',
    kickBassRelation:
      'Punchy raw TR-909 kick at 60Hz locked with a classic Juno-106 or FM M1 organ bass playing octave-jumping patterns',
    soundDesignDNA:
      'Korg M1 house piano and organ2 presets, Roland Juno-106 chord stabs, raw 909 rimshots, and vintage tape-echo vocal phrases',
    mixProfile:
      '90s analog vinyl warmth, slightly gritty 12-bit/tape saturation, punchy midrange, natural studio plate reverb, -9.5 LUFS',
    suggestedInstruments: [
      'roland-tr909',
      'roland-tr707',
      'korg-m1-piano',
      'korg-m1-organ',
      'roland-juno-106',
      'tape-delay-fx',
    ],
    suggestedMoods: ['Nostalgic', 'Groovy', 'Uplifting', 'Raw'],
    producerTips: [
      'Usa accordi staccati di Korg M1 Piano con un leggero compressore per ottenere subito l’attacco anni ’90.',
      'Satura leggermente il bus della TR-909 su un preamplificatore valvolare o tape plugin per incollare cassa e piatti.',
      'Mantieni l’arrangiamento diretto e ipnotico, puntando su variazioni di pattern di drum machine.',
    ],
  },

  // =========================================================================
  // TECHNO (10 subgenres)
  // =========================================================================
  'Peak-Time / Driving Techno': {
    mainGenre: 'Techno',
    subGenre: 'Peak-Time / Driving Techno',
    bpmRange: { min: 132, max: 140, recommended: 136 },
    defaultKey: 'F# minor',
    defaultGroove: 'Rolling 16th',
    description:
      'Potenza da mainstage techno: cassa monumentale con rumble sub, synth acidi/rave e build-up ad altissima tensione.',
    grooveSignature:
      'Relentless 4/4 driving pulse with crisp offbeat 909 open hats, 16th-note ride cymbals, and explosive snare-roll transitions',
    kickBassRelation:
      'Massive punchy 909-derived kick at 50Hz paired with a dark, sidechained reverb-rumble sub filling the 16th-note spaces',
    soundDesignDNA:
      'Aggressive Hoover/reese stabs, resonant acid leads, metallic percussive hits, huge white-noise sweeps, and cavernous warehouse reverbs',
    mixProfile:
      'Festival-scale -6.5 to -7.5 LUFS master, mono sub-rumble below 100Hz, razor-sharp 8-12kHz rides, wide dark atmospheric upper mids',
    suggestedInstruments: [
      'roland-tr909',
      'rumble-sub-generator',
      'roland-tb303',
      'reese-synth',
      'industrial-perc-rack',
      'warehouse-reverb-fx',
    ],
    suggestedMoods: ['Peak-Time', 'Dark', 'Aggressive', 'Hypnotic'],
    producerTips: [
      'Genera il rumble inviando il kick in un riverbero mono/passa-basso a 140Hz, distorcilo leggermente e mettilo in sidechain al kick stesso.',
      'Introduci un ride 909 sui sedicesimi nella seconda parte del drop per spingere l’energia al massimo.',
      'Usa stabs sintetici corti e riverberati con molta automazione di filtro nei momenti di tensione.',
    ],
  },

  'Melodic Techno': {
    mainGenre: 'Techno',
    subGenre: 'Melodic Techno',
    bpmRange: { min: 122, max: 128, recommended: 125 },
    defaultKey: 'D minor',
    defaultGroove: 'Rolling 16th',
    description:
      'Atmosfere epiche e malinconiche in stile Afterlife: arpeggi analogici drammatici, brass sintetici e bassline rollanti.',
    grooveSignature:
      'Hypnotic 4/4 pulse with rolling 16th-note arpeggiated movement, crisp shaker offbeats, and cinematic tension-release breakdowns',
    kickBassRelation:
      'Deep, tight punchy kick sitting cleanly above a rolling 16th-note Moog/analog sub-bassline with crisp sidechain separation',
    soundDesignDNA:
      'Moog Sub 37 and Prophet-6 dark arpeggios, cinematic saw-brass swells, detuned lead stabs, and huge shimmer/hall reverbs',
    mixProfile:
      'Wide dramatic stereo stage, deep controlled 45-90Hz sub, clean midrange clarity, lush long tails, -8 LUFS club master',
    suggestedInstruments: [
      'moog-sub37',
      'prophet-6',
      'roland-tr909',
      'cinematic-synth-brass',
      'shimmer-pad',
      'analog-sine-sub',
    ],
    suggestedMoods: ['Melancholic', 'Atmospheric', 'Dark', 'Euphoric', 'Hypnotic'],
    producerTips: [
      'Costruisci l’arpeggio centrale con note di passaggio in minore armonica o frigia per ottenere tensione cinematografica.',
      'Usa un delay ping-pong filtrato sul lead e automatizza il send verso il riverbero shimmer durante il breakdown.',
      'Mantieni la batteria essenziale e asciutta così che gli arpeggi e i synth possano occupare tutto lo spazio stereo.',
    ],
  },

  'Minimal Techno': {
    mainGenre: 'Techno',
    subGenre: 'Minimal Techno',
    bpmRange: { min: 125, max: 132, recommended: 128 },
    defaultKey: 'C minor',
    defaultGroove: 'Straight 4/4',
    description:
      'Ipnosi pura per sottrazione: click chirurgici, bassline modulari pulite e micro-variazioni timbriche su lungo periodo.',
    grooveSignature:
      'Locked 4/4 mechanical groove with subtle polyrhythmic FM blips, dry hi-hat ticks, and hypnotic micro-loop evolution',
    kickBassRelation:
      'Clean, deep sine-weighted kick paired with a sparse, rubbery modular sub-bass that locks tightly in phase',
    soundDesignDNA:
      'Short FM percussive pings, modular bleeps, subtle resonant bandpass sweeps, dry wood clicks, and precise stereo delay throws',
    mixProfile:
      'Extreme clarity and headroom, dry foreground drums, pinpoint stereo placement of micro-sounds, clean -9.5 LUFS master',
    suggestedInstruments: [
      'elektron-digitakt',
      'modular-eurorack',
      'analog-sine-sub',
      'roland-tr909',
      'fm-perc-synth',
    ],
    suggestedMoods: ['Hypnotic', 'Dark', 'Deep', 'Futuristic'],
    producerTips: [
      'Lavora su cicli poliritmici di 3, 5 o 7 step per i blip modulari sopra il 4/4 fisso.',
      'Mantieni il mix estremamente asciutto: usa il riverbero solo come accento occasionale su un singolo suono.',
      'Modula lentamente inviluppo e filtro su un unico synth per mantenere vivo l’interesse per 6-7 minuti.',
    ],
  },

  'Industrial Techno': {
    mainGenre: 'Techno',
    subGenre: 'Industrial Techno',
    bpmRange: { min: 134, max: 145, recommended: 138 },
    defaultKey: 'C# minor',
    defaultGroove: 'Straight 4/4',
    description:
      'Suono da magazzino post-industriale: distorsioni feroci, percussioni metalliche, noise e casse martellanti senza compromessi.',
    grooveSignature:
      'Brutal 4/4 pounding rhythm with clanging metallic percussion, distorted offbeat industrial hats, and broken noise bursts',
    kickBassRelation:
      'Heavily saturated, overdriven kick-rumble hybrid occupying 40-150Hz as one unified roaring low-end wall',
    soundDesignDNA:
      'Resampled scrap metal clangs, bitcrushed FM screeches, harsh tape/tube distortion, resonant feedback drones, and cavernous concrete reverbs',
    mixProfile:
      'Aggressive, raw, saturated mid-range bite, dense brickwall limiting around -6 LUFS, dark gritty spectral balance',
    suggestedInstruments: [
      'distortion-fx-unit',
      'industrial-perc-rack',
      'modular-eurorack',
      'roland-tr909',
      'rumble-sub-generator',
      'noise-drone-synth',
    ],
    suggestedMoods: ['Industrial', 'Dark', 'Aggressive', 'Raw'],
    producerTips: [
      'Campiona suoni metallici o meccanici reali e processali con distorsione parallela e riverbero corto a molla.',
      'Usa un limiter o clipper morbido sul drum bus per schiacciare cassa e rumore in un unico blocco aggressivo.',
      'Inserisci droni atonali filtrati in sottofondo per riempire lo spettro senza usare accordi tradizionali.',
    ],
  },

  'Hard Techno / Schranz': {
    mainGenre: 'Techno',
    subGenre: 'Hard Techno / Schranz',
    bpmRange: { min: 145, max: 160, recommended: 150 },
    defaultKey: 'A minor',
    defaultGroove: 'Rolling 16th',
    description:
      'Velocità estrema, casse distorte ad altissimo impatto, loop percussivi frenetici e stabs rave anni ’90.',
    grooveSignature:
      'Relentless high-BPM 4/4 assault driven by shuffled distorted percussion loops, rapid offbeat hats, and frantic snare fills',
    kickBassRelation:
      'Hard-clipped distorted Gabber-lite/909 kick fused with a pumping sub-rumble loop compressed aggressively together',
    soundDesignDNA:
      'Resampled distorted schranz drum loops, screeching rave stabs, pitched industrial sirens, and rapid-fire acid sequences',
    mixProfile:
      'Ultra-loud -5 to -6 LUFS brickwall master, intense 2-6kHz transient aggression, dense wall-of-sound energy, mono sub',
    suggestedInstruments: [
      'roland-tr909',
      'distortion-fx-unit',
      'rumble-sub-generator',
      'rave-stab-sampler',
      'roland-tb303',
      'industrial-perc-rack',
    ],
    suggestedMoods: ['Aggressive', 'Peak-Time', 'Raw', 'Industrial'],
    producerTips: [
      'Costruisci un loop schranz prendendo un groove percussivo, applicando distorsione pesante, phaser e un compressore estremo.',
      'Mantieni il kick corto e affilato in gamma alta (click tra 3-5kHz) per bucare anche a 150+ BPM.',
      'Alterna sezioni di pura percussione a stabs rave classici per dare respiro senza far calare la tensione.',
    ],
  },

  'Acid Techno': {
    mainGenre: 'Techno',
    subGenre: 'Acid Techno',
    bpmRange: { min: 134, max: 144, recommended: 138 },
    defaultKey: 'E minor',
    defaultGroove: 'Rolling 16th',
    description:
      'Linee 303 distorte e taglienti in costante mutazione sopra casse techno potenti e groove rave ipnotici.',
    grooveSignature:
      'Driving 4/4 techno pulse with relentless 16th-note 303 accents, crisp 909 rides, and energetic snare builds',
    kickBassRelation:
      'Hard, punchy 909 kick with tight sub-rumble leaving clear 200Hz-4kHz territory for screaming, overdriven 303 leads',
    soundDesignDNA:
      'Multiple overdriven Roland TB-303 / Devil Fish sequences, guitar-pedal distortion chains, resonant delay feedback, and raw 909 drums',
    mixProfile:
      'Forward, biting 1-4kHz acid resonance, solid mono sub below 100Hz, aggressive club compression, -7 LUFS',
    suggestedInstruments: [
      'roland-tb303',
      'roland-tr909',
      'overdrive-pedal-fx',
      'rumble-sub-generator',
      'rave-stab-sampler',
    ],
    suggestedMoods: ['Acidic', 'Peak-Time', 'Raw', 'Hypnotic', 'Aggressive'],
    producerTips: [
      'Usa due linee 303 complementari: una bassa e acida che guida il groove, una più acuta e distorta nei picchi.',
      'Inserisci un delay sincronizzato a 3/16 sulla 303 per moltiplicare la densità ritmica senza aggiungere note.',
      'Tieni sotto controllo i picchi di risonanza estrema con un compressore veloce o un EQ dinamico intorno ai 2-3kHz.',
    ],
  },

  'Hypnotic / Raw Techno': {
    mainGenre: 'Techno',
    subGenre: 'Hypnotic / Raw Techno',
    bpmRange: { min: 132, max: 140, recommended: 135 },
    defaultKey: 'G minor',
    defaultGroove: 'Rolling 16th',
    description:
      'Techno pura da club buio: poliritmi modulari ipnotici, texture granulari scure e groove continuo in stile Berghain/Tresor.',
    grooveSignature:
      'Hypnotic, rolling 4/4 modular groove with polymetric 16th-note synth sequences, dusty hats, and seamless loop evolution',
    kickBassRelation:
      'Deep, round, un-clicky analog kick merged with a dark, breathing low-end rumble and subtle sub-harmonic movement',
    soundDesignDNA:
      'Eurorack FM/wavetable sequences, granular noise beds, analog tape hiss, dark resonant chords, and spring/room ambiences',
    mixProfile:
      'Deep dark analog balance, rolled-off harsh digital highs, dense low-mid warmth, hypnotic -8.5 LUFS club master',
    suggestedInstruments: [
      'modular-eurorack',
      'roland-tr909',
      'rumble-sub-generator',
      'elektron-digitakt',
      'noise-drone-synth',
      'tape-delay-fx',
    ],
    suggestedMoods: ['Hypnotic', 'Dark', 'Raw', 'Deep'],
    producerTips: [
      'Evita drop teatrali: costruisci la traccia come un flusso continuo modulando lentamente 3-4 parametri chiave.',
      'Usa sequenze a lunghezza dispari (5, 7, 9 step) sul synth modulare per generare ipnosi costante.',
      'Satura leggermente il master bus con emulazione tape per smussare i transienti troppo digitali.',
    ],
  },

  'Dub Techno': {
    mainGenre: 'Techno',
    subGenre: 'Dub Techno',
    bpmRange: { min: 118, max: 126, recommended: 122 },
    defaultKey: 'C minor',
    defaultGroove: 'Straight 4/4',
    description:
      'Accordi minori filtrati immersi in eco a nastro infinito, fruscio di vinile, bassi profondissimi e atmosfera berlinese Basic Channel.',
    grooveSignature:
      'Deep, patient 4/4 pulse with soft brushed hi-hats, subtle rim clicks, and rhythmic dotted-8th chord echoes driving the swing',
    kickBassRelation:
      'Warm, muted low-passed kick at 50Hz gliding smoothly over a deep, sustained sub-bass sine wave',
    soundDesignDNA:
      'Minor 7th analog synth stabs fed into Roland RE-201 Space Echo feedback loops, vinyl crackle, rain/static noise, and deep hall tails',
    mixProfile:
      'Dark, warm, spacious dub mix; sub-heavy bottom end, lush wide stereo delay washes, gentle dynamic -10 LUFS master',
    suggestedInstruments: [
      'dub-chord-synth',
      'tape-delay-fx',
      'analog-sine-sub',
      'roland-tr909',
      'field-recording-foley',
      'prophet-6',
    ],
    suggestedMoods: ['Deep', 'Hypnotic', 'Atmospheric', 'Dark', 'Trippy'],
    producerTips: [
      'Manda il dub chord in un tape delay con feedback alto e filtro passa-basso nel loop per creare code che si scuriscono.',
      'Mantieni un letto costante di noise/vinile filtrato per dare coesione organica tra i battiti.',
      'Non esagerare con la brillantezza degli hi-hat: tagliali sopra i 10-12kHz per preservare l’estetica scura.',
    ],
  },

  'Detroit Techno': {
    mainGenre: 'Techno',
    subGenre: 'Detroit Techno',
    bpmRange: { min: 126, max: 134, recommended: 130 },
    defaultKey: 'F minor',
    defaultGroove: 'Swung 16ths',
    description:
      'Futurismo soul afro-americano: archi sintetici emozionanti, bassline funk analogiche, drum machine 909 e calore hardware.',
    grooveSignature:
      'Soulful, slightly swung 4/4 909 machine groove with energetic hi-hat patterns, crisp claps, and syncopated electro-funk phrasing',
    kickBassRelation:
      'Punchy raw 909 kick supporting a melodic, funky Moog or SH-101 analog bassline with natural hardware dynamics',
    soundDesignDNA:
      'Lush Juno/Prophet string pads, Roland SH-101 arpeggios, electric piano stabs, and sci-fi resonant synth leads',
    mixProfile:
      'Warm analog hardware character, rich harmonic midrange, wide stereo synth strings, punchy -9 LUFS club master',
    suggestedInstruments: [
      'roland-tr909',
      'roland-sh101',
      'roland-juno-106',
      'prophet-6',
      'analog-strings-pad',
      'rhodes-mk1',
    ],
    suggestedMoods: ['Futuristic', 'Deep', 'Atmospheric', 'Groovy', 'Nostalgic'],
    producerTips: [
      'Contrasta la freddezza della drum machine 909 con pad d’archi sintetici caldi e accordi jazzati.',
      'Usa una bassline suonata con SH-101 o Moog che dialoghi melodicamente con gli accordi.',
      'Preserva la dinamica dei transienti senza schiacciare il master oltre i -9 LUFS.',
    ],
  },

  'Psy-Techno': {
    mainGenre: 'Techno',
    subGenre: 'Psy-Techno',
    bpmRange: { min: 130, max: 138, recommended: 134 },
    defaultKey: 'E Phrygian',
    defaultGroove: 'Rolling 16th',
    description:
      'Incontro ipnotico tra la potenza scura della techno e gli effetti psichedelici modulari, squelch e bassi rollanti della psytrance.',
    grooveSignature:
      'Driving 4/4 techno backbone fused with rolling 16th-note triadic bass pulses and swirling psychedelic percussive FX',
    kickBassRelation:
      'Tight, punchy techno kick seamlessly phase-locked with a dark rolling 16th-note saw/sub bassline',
    soundDesignDNA:
      'FM squelches, resonant bandpass zaps, eerie Phrygian/harmonic minor leads, granular delay throws, and dark atmospheric drones',
    mixProfile:
      'Laser-focused mono low-end, wide trippy 3D stereo FX panning, crisp high-end clarity, punchy -7.5 LUFS club master',
    suggestedInstruments: [
      'rolling-psy-bass',
      'roland-tr909',
      'modular-eurorack',
      'fm-squelch-synth',
      'tape-delay-fx',
      'noise-drone-synth',
    ],
    suggestedMoods: ['Trippy', 'Hypnotic', 'Dark', 'Cosmic', 'Futuristic'],
    producerTips: [
      'Allinea perfettamente la fase tra coda del kick e prima nota del basso rollante a 16esimi per evitare cancellazioni.',
      'Usa effetti FM e squelch molto brevi pannati con LFO stereo per creare movimento tridimensionale.',
      'Sfrutta scale Frigia o Minore Armonica per dare subito un’aura misteriosa e psichedelica.',
    ],
  },

  // =========================================================================
  // DUB (8 subgenres)
  // =========================================================================
  'Classic Roots Dub': {
    mainGenre: 'Dub',
    subGenre: 'Classic Roots Dub',
    bpmRange: { min: 68, max: 82, recommended: 74 },
    defaultKey: 'G minor',
    defaultGroove: 'Half-Time Dub',
    description:
      'L’arte giamaicana di King Tubby e Scientist: one-drop organico, skank di chitarra/organo, spring reverb e tape echo analogico.',
    grooveSignature:
      'Laid-back roots reggae one-drop groove (kick and rimshot snare landing on beat 3) with offbeat skank chords and swung hi-hats',
    kickBassRelation:
      'Deep warm acoustic/dub kick hitting with a massive, round, sub-heavy electric bass playing melodic roots dub lines',
    soundDesignDNA:
      'Offbeat skank electric guitar & Hammond organ chops, Roland RE-201 Space Echo feedback throws, spring tank splashes, melodica, and brass hits',
    mixProfile:
      'Warm 70s analog tape saturation, deep 40-80Hz sub-bass dominance, lush mono-to-stereo spring/tape dub effects, dynamic -11 LUFS',
    suggestedInstruments: [
      'dub-skank-guitar',
      'dub-electric-bass',
      'acoustic-dub-drums',
      'hammond-b3',
      'melodica',
      'spring-reverb-fx',
      'tape-delay-fx',
    ],
    suggestedMoods: ['Deep', 'Spiritual', 'Trippy', 'Nostalgic', 'Hypnotic'],
    producerTips: [
      'Usa il muting dinamico in stile mixing console: togli e rimetti batteria, chitarra o fiati in tempo reale mandandoli nell’eco.',
      'Applica uno spring reverb reale o emulato sul rullante/rimshot per ottenere il classico frustino metallico dub.',
      'Mantieni il basso elettrico rotondo e filtrato sopra i 400Hz così da sostenere l’intero brano come uno strumento solista.',
    ],
  },

  'Digital Dub / Stepper': {
    mainGenre: 'Dub',
    subGenre: 'Digital Dub / Stepper',
    bpmRange: { min: 136, max: 144, recommended: 140 },
    defaultKey: 'A minor',
    defaultGroove: 'Half-Time Dub',
    description:
      'Sound system UK/stepper ad alta pressione: cassa 4/4 martellante, sub-bass sismico, sirene dub e ritmiche militanti.',
    grooveSignature:
      'Four-to-the-floor stepper kick pulse paired with half-time snare backbeat on beat 3, crisp 16th-note hats, and militant offbeat skanks',
    kickBassRelation:
      'Punchy digital kick at 55Hz driving over an earth-shaking, sustained pure sine/triangle sub-bass sitting at 35-55Hz',
    soundDesignDNA:
      'Analog dub sirens, brass/synth skank stabs, heavy delay-oscillation throws, melodica phrases, and crisp digital-analog hybrid drums',
    mixProfile:
      'Sound-system sub weight below 80Hz, razor-sharp midrange skank cuts, dramatic wet/dry contrast, -8 LUFS heavyweight master',
    suggestedInstruments: [
      'analog-sine-sub',
      'dub-siren-fx',
      'dub-skank-guitar',
      'roland-tr808',
      'brass-section-stabs',
      'tape-delay-fx',
      'spring-reverb-fx',
    ],
    suggestedMoods: ['Deep', 'Spiritual', 'Raw', 'Hypnotic', 'Dark'],
    producerTips: [
      'Usa una cassa dritta sui quarti (4/4) ma tieni rullante ed effetti su una griglia half-time per la tipica marcia stepper.',
      'Crea tensioni improvvise con sirene dub analogiche inviate in un delay a feedback crescente.',
      'Taglia le basse frequenze di tutti gli strumenti tranne sub e kick sotto i 110Hz per massimizzare la pressione sul sub.',
    ],
  },

  'Ambient Dub': {
    mainGenre: 'Dub',
    subGenre: 'Ambient Dub',
    bpmRange: { min: 80, max: 105, recommended: 92 },
    defaultKey: 'D minor',
    defaultGroove: 'Half-Time Dub',
    description:
      'Paesaggi sonori dilatati, pad oceanici, echi dub infiniti, field recordings e battiti lenti e meditativi.',
    grooveSignature:
      'Slow, spacious half-time pulse with soft rim clicks, brushed shakers, and rhythmic echo tails acting as secondary percussion',
    kickBassRelation:
      'Gentle, low-passed soft kick blending into a warm, deep sustained analog sub-bass with slow attack and long release',
    soundDesignDNA:
      'Lush evolving ambient pads, filtered dub chords, field recordings (water, night insects, vinyl), electric piano whispers, and shimmer delays',
    mixProfile:
      'Expansive 3D stereo soundstage, warm rolled-off highs, deep unhurried sub-bass, high dynamic range (-12 LUFS)',
    suggestedInstruments: [
      'shimmer-pad',
      'dub-chord-synth',
      'analog-sine-sub',
      'tape-delay-fx',
      'field-recording-foley',
      'rhodes-mk1',
    ],
    suggestedMoods: ['Atmospheric', 'Deep', 'Ethereal', 'Cosmic', 'Hypnotic'],
    producerTips: [
      'Lascia ampi spazi di silenzio tra gli elementi affinché le code di delay e riverbero diventino protagoniste.',
      'Usa un LFO lentissimo sul filtro dei pad per far respirare la tessitura armonica senza cambi di accordi.',
      'Integra field recordings filtrati in stereofonia larga per ancorare l’atmosfera.',
    ],
  },

  'Psy-Dub': {
    mainGenre: 'Dub',
    subGenre: 'Psy-Dub',
    bpmRange: { min: 85, max: 110, recommended: 96 },
    defaultKey: 'E Phrygian',
    defaultGroove: 'Half-Time Dub',
    description:
      'Psichedelia downtempo in stile Ott/Shpongle: groove dub elastici, synth acidi liquidi, strumenti etnici e modulazioni spaziali.',
    grooveSignature:
      'Bouncy half-time dub groove with intricate glitch-percussion, tabla accents, swung skank rhythms, and trippy stereo delay syncopations',
    kickBassRelation:
      'Punchy, deep round kick paired with a rubbery, modulated analog sub/mid-bass that glides smoothly through Phrygian intervals',
    soundDesignDNA:
      'Liquid resonant synth arpeggios, sitar/oud/flute phrases, reversed vocal textures, granular shimmer delays, and classic dub skank chords',
    mixProfile:
      'Rich, colorful panoramic stereo field, deep tight sub-bass, crystalline high-end detail, dynamic -10 LUFS master',
    suggestedInstruments: [
      'analog-sine-sub',
      'dub-skank-guitar',
      'tabla-percussion',
      'sitar-oud',
      'fm-squelch-synth',
      'tape-delay-fx',
      'shimmer-pad',
    ],
    suggestedMoods: ['Trippy', 'Cosmic', 'Atmospheric', 'Hypnotic', 'Spiritual'],
    producerTips: [
      'Combina strumenti acustici orientali (sitar, tabla, flauto) con synth liquidi modulati da LFO.',
      'Usa delay ping-pong con pitch-shifting leggero sulle code per ottenere transizioni psichedeliche.',
      'Alterna sezioni di basso rubbery molto pulito a momenti eterei senza batteria.',
    ],
  },

  'UK Bass / Dubwise': {
    mainGenre: 'Dub',
    subGenre: 'UK Bass / Dubwise',
    bpmRange: { min: 136, max: 142, recommended: 140 },
    defaultKey: 'F minor',
    defaultGroove: 'Broken / Syncopated',
    description:
      'Eredità Bristol e Croydon: sub-bass pesantissimi, batterie half-step sincopate, percussioni garage e atmosfere oscure dubstep/UKG.',
    grooveSignature:
      'Syncopated 140 BPM half-step / 2-step broken rhythm with snappy snare on beat 3, shuffled 2-step hi-hats, and ghost rimshots',
    kickBassRelation:
      'Weighty, sparse kick leaving massive space for deep LFO-modulated Reese and pure sine sub-basslines',
    soundDesignDNA:
      'Dark Reese bass growls, vinyl-sampled dub vocals, cavernous dark hall snares, UK-garage percussive skips, and tape-echo throws',
    mixProfile:
      'Sub-heavy 35-70Hz weight, crisp dark snare snap, wide mid-bass stereo modulation, clean headroom at -8 LUFS',
    suggestedInstruments: [
      'analog-sine-sub',
      'reese-synth',
      'roland-tr808',
      'vocal-chop-sampler',
      'tape-delay-fx',
      'spring-reverb-fx',
    ],
    suggestedMoods: ['Dark', 'Deep', 'Raw', 'Atmospheric', 'Hypnotic'],
    producerTips: [
      'Sfrutta il contrasto tra un sub-bass enorme e una batteria essenziale basata su kick, snare riverberato e pochi hat sincopati.',
      'Modula un filtro passa-basso sul Reese bass in modo asimmetrico per creare movimento organico e cupo.',
      'Inserisci brevi sample vocali dubwise immersi in un delay a nastro per legare le frasi.',
    ],
  },

  'Industrial Dub': {
    mainGenre: 'Dub',
    subGenre: 'Industrial Dub',
    bpmRange: { min: 95, max: 122, recommended: 112 },
    defaultKey: 'C# minor',
    defaultGroove: 'Half-Time Dub',
    description:
      'Collisione cupa tra tecnica dub e pesantezza industriale: percussioni metalliche nell’eco, sub distorti e tensione distopica.',
    grooveSignature:
      'Heavy, mechanical half-time dub march with clanging metallic hits, distorted rimshots, and cavernous rhythmic delay feedback',
    kickBassRelation:
      'Thudding industrial kick locked with a gritty, tube-overdriven sub-bass that rumbles darkly beneath metallic hits',
    soundDesignDNA:
      'Distorted spring reverbs, scrap metal percussion, bitcrushed dub chords, analog noise drones, and self-oscillating tape delays',
    mixProfile:
      'Dark, gritty, mid-heavy industrial saturation, massive low-end rumble, wide eerie metallic echoes, -8.5 LUFS',
    suggestedInstruments: [
      'industrial-perc-rack',
      'distortion-fx-unit',
      'analog-sine-sub',
      'dub-chord-synth',
      'spring-reverb-fx',
      'noise-drone-synth',
    ],
    suggestedMoods: ['Industrial', 'Dark', 'Raw', 'Aggressive', 'Hypnotic'],
    producerTips: [
      'Invia percussioni metalliche e snare in un riverbero a molla distorto prima di passarli nel delay.',
      'Mantieni il groove lento e pesante (105-115 BPM) per dare peso fisico a ogni impatto meccanico.',
      'Usa droni distorti filtrati in sottofondo per creare una sensazione di spazio urbano abbandonato.',
    ],
  },

  'Space / Cosmic Dub': {
    mainGenre: 'Dub',
    subGenre: 'Space / Cosmic Dub',
    bpmRange: { min: 85, max: 115, recommended: 100 },
    defaultKey: 'G Dorian',
    defaultGroove: 'Half-Time Dub',
    description:
      'Viaggio cosmico tra sintetizzatori analogici vintage, laser FX, arpeggi spaziali e profondi echi dub interstellari.',
    grooveSignature:
      'Hypnotic half-time cosmic groove with crisp electronic rimshots, echoing laser percussion, and drifting swung hats',
    kickBassRelation:
      'Deep, round 808-style kick paired with a warm, bubbling Moog/Arp analog bassline',
    soundDesignDNA:
      'Vangelis/Tangerine Dream-inspired analog pads, sci-fi frequency-modulated synth zaps, tape-echoed skank chords, and cosmic phaser sweeps',
    mixProfile:
      'Wide, lush cosmic stereo panorama, warm analog saturation, deep clean sub, airy high-frequency shimmer, -10.5 LUFS',
    suggestedInstruments: [
      'prophet-6',
      'moog-sub37',
      'roland-tr808',
      'tape-delay-fx',
      'shimmer-pad',
      'phaser-filter-fx',
    ],
    suggestedMoods: ['Cosmic', 'Trippy', 'Atmospheric', 'Futuristic', 'Deep'],
    producerTips: [
      'Applica un phaser lento sugli accordi dub skank per proiettarli in una dimensione spaziale.',
      'Sfrutta sweep risonanti di filtro e brevi suoni sci-fi mandati in eco stereofonici lunghi.',
      'Usa progressioni in modo Dorico per mantenere un equilibrio tra mistero cosmico e groove.',
    ],
  },

  'Dub-Reggae Modern': {
    mainGenre: 'Dub',
    subGenre: 'Dub-Reggae Modern',
    bpmRange: { min: 72, max: 90, recommended: 80 },
    defaultKey: 'B minor',
    defaultGroove: 'Half-Time Dub',
    description:
      'Produzione dub contemporanea ad alta definizione: calore roots unito a sub-bass moderni, fiati nitidi e groove cristallino.',
    grooveSignature:
      'Crisp modern one-drop / stepper hybrid groove with tight acoustic-electronic drums, clean offbeat skanks, and dynamic dub drops',
    kickBassRelation:
      'Punchy modern kick with clean transient above a thick, controlled sub-bass layered with warm electric bass harmonics',
    soundDesignDNA:
      'Crisp clean skank guitar and clavinet, punchy horn section stabs, modern pristine tape/plate dub throws, and soulful vocal harmonies',
    mixProfile:
      'Clean, punchy modern low-end, warm midrange clarity, balanced stereo width, radio and sound-system ready -9 LUFS',
    suggestedInstruments: [
      'dub-skank-guitar',
      'dub-electric-bass',
      'analog-sine-sub',
      'brass-section-stabs',
      'rhodes-mk1',
      'tape-delay-fx',
    ],
    suggestedMoods: ['Groovy', 'Deep', 'Spiritual', 'Uplifting'],
    producerTips: [
      'Rinforza il basso elettrico suonato con un layer di sub sine pulito sotto i 70Hz per avere definizione moderna.',
      'Automatizza i tagli di batteria per 2 battute lasciando solo skank e delay prima di rientrare sul drop.',
      'Usa un EQ dinamico sulle frequenze medie della chitarra skank per lasciarla tagliente ma mai fastidiosa.',
    ],
  },

  // =========================================================================
  // TRANCE (10 subgenres)
  // =========================================================================
  'Uplifting Trance': {
    mainGenre: 'Trance',
    subGenre: 'Uplifting Trance',
    bpmRange: { min: 136, max: 142, recommended: 138 },
    defaultKey: 'A minor',
    defaultGroove: 'Rolling 16th',
    description:
      'Euforia pura a 138 BPM: breakdown sinfonici con pianoforte e archi, buildup mozzafiato e drop con supersaw monumentali.',
    grooveSignature:
      'Relentless 4/4 driving pulse with rolling 16th-note triplets/sixteenths, crisp offbeat open hats, and huge snare-roll risers',
    kickBassRelation:
      'Punchy, high-energy trance kick with clean click paired with a driving 16th-note rolling offbeat + sub-bassline',
    soundDesignDNA:
      'Layered Roland JP-8000 / Virus TI supersaw leads, emotional grand piano + orchestral strings in breakdowns, acid accents, and huge hall reverbs',
    mixProfile:
      'Bright, euphoric, massive stereo supersaw width, tight mono low-end, crisp 10-14kHz air, festival-ready -6.5 LUFS',
    suggestedInstruments: [
      'supersaw-lead',
      'roland-jp8000',
      'rolling-psy-bass',
      'grand-piano',
      'orchestral-strings',
      'roland-tr909',
    ],
    suggestedMoods: ['Euphoric', 'Uplifting', 'Peak-Time', 'Atmospheric'],
    producerTips: [
      'Costruisci un breakdown lungo ed emozionante con pianoforte e archi prima di aprire lentamente il filtro del supersaw lead.',
      'Tieni il basso su tre livelli (sub mono, mid-rolling, top-attack) in sidechain deciso al kick.',
      'Usa un riverbero hall lungo sul lead ma in sidechain al lead stesso così resta pulito durante le note veloci.',
    ],
  },

  'Progressive Trance': {
    mainGenre: 'Trance',
    subGenre: 'Progressive Trance',
    bpmRange: { min: 128, max: 134, recommended: 130 },
    defaultKey: 'C# minor',
    defaultGroove: 'Rolling 16th',
    description:
      'Trance ipnotica e fluida: groove caldo, bassline rollanti morbide, pluck cristallini e grandi spazi atmosferici.',
    grooveSignature:
      'Smooth 4/4 progressive drive with rolling 16th-note percussion, subtle offbeat hats, and patient, evolving 32-bar phrase builds',
    kickBassRelation:
      'Warm, punchy kick locked with a groovy, rolling 8th/16th analog bassline that breathes smoothly via gentle sidechain',
    soundDesignDNA:
      'Delay-drenched melodic plucks, warm detuned pad beds, subtle guitar/piano harmonics, and wide atmospheric sweeps',
    mixProfile:
      'Balanced, warm yet airy stereo image, clean midrange separation, smooth -8 LUFS club master',
    suggestedInstruments: [
      'supersaw-lead',
      'prophet-6',
      'analog-sine-sub',
      'roland-tr909',
      'shimmer-pad',
      'tape-delay-fx',
    ],
    suggestedMoods: ['Atmospheric', 'Uplifting', 'Hypnotic', 'Deep', 'Euphoric'],
    producerTips: [
      'Usa un delay dotted-8th sui synth pluck per riempire gli spazi ritmici con naturalezza.',
      'Evita drop troppo bruschi: lascia che la traccia cresca per stratificazione progressiva di arpeggi e pad.',
      'Bilancia la gamma media tra pad caldi e basso rollante tagliando i pad sotto i 200Hz.',
    ],
  },

  'Psytrance (Full-On)': {
    mainGenre: 'Trance',
    subGenre: 'Psytrance (Full-On)',
    bpmRange: { min: 140, max: 146, recommended: 142 },
    defaultKey: 'F# minor',
    defaultGroove: 'Rolling 16th',
    description:
      'Energia psichedelica esplosiva: kick-bass 16esimi serratissimo (K-B-B-B), FM squelch, arpeggi acidi e drop ad altissima intensità.',
    grooveSignature:
      'Laser-tight 4/4 pulse driven by iconic 16th-note K-B-B-B rolling bass triplets/sixteenths, snappy psy snares, and rapid FX fills',
    kickBassRelation:
      'Short, phase-aligned punchy sine-sweep kick locked in surgical 16th-note synchronization with a sawtooth rolling psy-bass',
    soundDesignDNA:
      'FM leads, resonant squelches, pitch-swept zaps, gated vocal sci-fi snippets, acid 303 lines, and stereo-modulated risers',
    mixProfile:
      'Surgical frequency separation, phase-locked mono low-end, hyper-wide 3D stereo FX, crisp highs, loud -6.5 LUFS festival master',
    suggestedInstruments: [
      'rolling-psy-bass',
      'fm-squelch-synth',
      'roland-tb303',
      'modular-eurorack',
      'roland-tr909',
      'noise-drone-synth',
    ],
    suggestedMoods: ['Trippy', 'Peak-Time', 'Futuristic', 'Euphoric', 'Acidic'],
    producerTips: [
      'Controlla all’oscilloscopio l’allineamento di fase tra fine del kick e prima nota del basso per evitare buchi di volume.',
      'Usa un unico basso sawtooth filtrato con inviluppo veloce e aggiungi micro-variazioni di cutoff ogni 4 battute.',
      'Costruisci call-and-response frenetici tra 3-4 suoni FM e squelch pannati su posizioni stereo diverse.',
    ],
  },

  'Progressive Psytrance': {
    mainGenre: 'Trance',
    subGenre: 'Progressive Psytrance',
    bpmRange: { min: 134, max: 138, recommended: 136 },
    defaultKey: 'G minor',
    defaultGroove: 'Rolling 16th',
    description:
      'Groove psichedelico più spazioso e profondo: bassline offbeat o 16esimi pesanti, suoni organici e ipnosi progressiva.',
    grooveSignature:
      'Groovy, spacious 4/4 psy rhythm using offbeat or K-B-B rolling basslines, crisp percussion ticks, and hypnotic tribal accents',
    kickBassRelation:
      'Heavy, deep punchy kick paired with a fat, clean rolling or offbeat psy-bass that leaves generous room for groove',
    soundDesignDNA:
      'Deep atmospheric pads, organic/ethnic vocal samples, clean FM plucks, warm acid touches, and spacious stereo delays',
    mixProfile:
      'Deep, weighty low-end, cleaner less-crowded midrange than Full-On, wide atmospheric depth, -7.5 LUFS club/festival master',
    suggestedInstruments: [
      'rolling-psy-bass',
      'fm-squelch-synth',
      'shimmer-pad',
      'roland-tr909',
      'tabla-percussion',
      'tape-delay-fx',
    ],
    suggestedMoods: ['Hypnotic', 'Trippy', 'Deep', 'Atmospheric', 'Groovy'],
    producerTips: [
      'Sperimenta il pattern di basso offbeat o con pause sul terzo sedicesimo per creare un bounce più groovy.',
      'Lascia spazio tra gli interventi FM affinché il groove di cassa e basso possa ipnotizzare l’ascoltatore.',
      'Integra brevi sample vocali etnici o mantra immersi in delay stereofonici.',
    ],
  },

  'Dark / Forest Psytrance': {
    mainGenre: 'Trance',
    subGenre: 'Dark / Forest Psytrance',
    bpmRange: { min: 146, max: 156, recommended: 150 },
    defaultKey: 'E Phrygian',
    defaultGroove: 'Rolling 16th',
    description:
      'Atmosfera notturna da foresta incantata: ritmi serrati, suoni organici inquietanti, FM modulari mutanti e bassi oscuri.',
    grooveSignature:
      'Fast, relentless 4/4 nocturnal pulse with rolling 16th bass, organic wood/frog-like FM clicks, and erratic polyrhythmic glitches',
    kickBassRelation:
      'Tight, dark, fast-decay kick fused with a heavy, gritty rolling 16th-note bass tuned low in Phrygian/Locrian territory',
    soundDesignDNA:
      'Organic modular FM synthesis, eerie forest foley, twisted granular textures, dark squelches, and spooky stereo panning automation',
    mixProfile:
      'Dark, dense midrange texture, rolled-off commercial brightness, laser-tight mono low-end, -7 LUFS',
    suggestedInstruments: [
      'rolling-psy-bass',
      'modular-eurorack',
      'fm-squelch-synth',
      'field-recording-foley',
      'noise-drone-synth',
    ],
    suggestedMoods: ['Dark', 'Trippy', 'Hypnotic', 'Raw', 'Industrial'],
    producerTips: [
      'Genera i lead modulando oscillatori FM tra loro con LFO irregolari per ottenere timbri organici e mutanti.',
      'Evita melodie maggiori o euforiche: lavora su intervalli di semitono, tritono e suoni atonali.',
      'Mantieni il kick asciutto e veloce per non impastare il basso a 150+ BPM.',
    ],
  },

  'Hi-Tech Psytrance': {
    mainGenre: 'Trance',
    subGenre: 'Hi-Tech Psytrance',
    bpmRange: { min: 165, max: 195, recommended: 175 },
    defaultKey: 'F minor',
    defaultGroove: 'Rolling 16th',
    description:
      'Velocità supersonica oltre i 170 BPM: sintesi FM futuristica, micro-glitch fulminei, bassi ultra-precisi ed energia aliena.',
    grooveSignature:
      'Hyper-speed 4/4 16th-note assault with micro-sliced glitch fills, rapid-fire snare bursts, and constant rhythmic time-warp illusions',
    kickBassRelation:
      'Ultra-short, surgical click-kick at 175+ BPM locked tightly with a razor-sharp 16th-note rolling sub/mid bass',
    soundDesignDNA:
      'Extreme FM synthesis, fast LFO-modulated glitch arps, laser zaps, stuttered robotic vocals, and rapid pitch-bend chaos',
    mixProfile:
      'Surgical transient control, ultra-clean low-end with zero mud, hyper-detailed high frequencies, -6.5 LUFS',
    suggestedInstruments: [
      'rolling-psy-bass',
      'modular-eurorack',
      'fm-squelch-synth',
      'vocal-chop-sampler',
      'elektron-digitakt',
    ],
    suggestedMoods: ['Futuristic', 'Trippy', 'Aggressive', 'Cosmic'],
    producerTips: [
      'A 175+ BPM la durata di un sedicesimo è minuscola: usa inviluppi ultra-corti su kick e basso per evitare sovrapposizioni.',
      'Taglia le frequenze sotto i 150Hz su tutti gli FX e glitch per lasciare il fondo pulitissimo.',
      'Usa granulizzatori e stutter rapidi per creare l’illusione di cambi di tempo improvvisi.',
    ],
  },

  'Tech Trance': {
    mainGenre: 'Trance',
    subGenre: 'Tech Trance',
    bpmRange: { min: 134, max: 140, recommended: 138 },
    defaultKey: 'G minor',
    defaultGroove: 'Rolling 16th',
    description:
      'Ibrido letale tra la potenza percussiva della techno e i riff esplosivi, acidi e i grandi build-up della trance.',
    grooveSignature:
      'Hard-hitting 4/4 drive with crisp techno hats, rolling 16th-note energy, and massive snare-build drops',
    kickBassRelation:
      'Punchy techno-trance kick with subtle rumble paired with a driving, distorted offbeat or rolling tech-bassline',
    soundDesignDNA:
      'Aggressive acid 303 riffs, distorted supersaw stabs, industrial percussive impacts, pitched risers, and cavernous reverb throws',
    mixProfile:
      'Aggressive, club-shattering -6.5 LUFS master, punchy midrange bite, tight mono sub, sharp high-end presence',
    suggestedInstruments: [
      'roland-tr909',
      'roland-tb303',
      'supersaw-lead',
      'rumble-sub-generator',
      'reese-synth',
      'distortion-fx-unit',
    ],
    suggestedMoods: ['Peak-Time', 'Dark', 'Aggressive', 'Acidic', 'Euphoric'],
    producerTips: [
      'Costruisci un primo drop puramente techno-acido e riserva l’apertura melodica trance per il secondo drop.',
      'Usa stabs di supersaw molto corti e distorti al posto dei pad lunghi per mantenere l’aggressività ritmica.',
      'Rinforza i build-up con rullanti 909 e rumble filtrato in salita.',
    ],
  },

  'Vocal Trance': {
    mainGenre: 'Trance',
    subGenre: 'Vocal Trance',
    bpmRange: { min: 132, max: 138, recommended: 136 },
    defaultKey: 'E minor',
    defaultGroove: 'Rolling 16th',
    description:
      'Voci eteree ed emotive protagoniste assolute su progressioni euforiche, pianoforti cristallini e grandi drop supersaw.',
    grooveSignature:
      'Energetic 4/4 trance pulse with clean offbeat hats, dynamic breakdown transitions, and vocal-synced rhythmic gates',
    kickBassRelation:
      'Clean, punchy trance kick coupled with a warm rolling bassline that leaves midrange space for lead vocals',
    soundDesignDNA:
      'Ethereal soprano/breathy lead vocals with lush shimmer reverb, emotional piano chords, supersaw drops, and gated vocal chops',
    mixProfile:
      'Vocal-centric clarity, wide stereo supersaws panned around a focused center vocal, sparkling 12kHz air, -7.5 LUFS',
    suggestedInstruments: [
      'ethereal-vocal-choir',
      'supersaw-lead',
      'grand-piano',
      'rolling-psy-bass',
      'shimmer-pad',
      'roland-tr909',
    ],
    suggestedMoods: ['Euphoric', 'Ethereal', 'Uplifting', 'Melancholic'],
    producerTips: [
      'Usa un sidechain delicato guidato dalla voce principale sui synth lead e pad per mantenere ogni parola intelligibile.',
      'Trasforma una frase della strofa in vocal chop ritmico (gated) dentro il drop principale.',
      'Crea spazio nel breakdown togliendo quasi tutte le percussioni e lasciando voce, piano e pad.',
    ],
  },

  'Acid Trance': {
    mainGenre: 'Trance',
    subGenre: 'Acid Trance',
    bpmRange: { min: 136, max: 144, recommended: 140 },
    defaultKey: 'A minor',
    defaultGroove: 'Rolling 16th',
    description:
      'Trance anni ’90 pura e ipnotica: arpeggi 303 risonanti, pad eterei, cassa 909 e progressioni ipnotiche senza tempo.',
    grooveSignature:
      'Classic 90s 4/4 trance drive with crisp 909 hats, driving 16th-note 303 arpeggios, and hypnotic filter-sweep transitions',
    kickBassRelation:
      'Tight punchy 909 kick supporting a fast rolling 16th-note analog bass and resonant TB-303 sequences',
    soundDesignDNA:
      'Multiple TB-303 lines with resonant filter sweeps, Roland JP-8000 / Juno pads, classic tape delays, and rave snare rolls',
    mixProfile:
      'Warm 90s analog-digital hybrid, prominent resonant 1-3kHz acid sweep, spacious hall reverbs, -8.5 LUFS',
    suggestedInstruments: [
      'roland-tb303',
      'roland-tr909',
      'roland-jp8000',
      'roland-juno-106',
      'tape-delay-fx',
    ],
    suggestedMoods: ['Acidic', 'Hypnotic', 'Nostalgic', 'Euphoric', 'Trippy'],
    producerTips: [
      'Automatizza apertura e chiusura del cutoff sulla 303 su archi di 16 battute per creare il tipico viaggio ipnotico anni ’90.',
      'Aggiungi un delay ping-pong sulla linea acida per ampliare l’immagine stereo mantenendo il basso centrale.',
      'Usa pad di archi analogici lunghi e semplici per dare profondità emotiva sotto la frenesia della 303.',
    ],
  },

  'Goa Trance': {
    mainGenre: 'Trance',
    subGenre: 'Goa Trance',
    bpmRange: { min: 138, max: 148, recommended: 144 },
    defaultKey: 'A Harmonic Minor',
    defaultGroove: 'Rolling 16th',
    description:
      'Spirito psichedelico classico di Goa: arpeggi veloci in minore armonica/frigia, 303 stratificate e spiritualità cosmica.',
    grooveSignature:
      'Relentless 16th-note 4/4 pulse with fast melodic synth arpeggios, classic 909 percussion, and swirling phaser transitions',
    kickBassRelation:
      'Punchy 909-style kick locked with a driving 16th-note saw/303 bassline moving through exotic harmonic-minor bass progressions',
    soundDesignDNA:
      'Roland SH-101 / TB-303 / Juno-106 overlapping arpeggios, Phrygian-dominant melodies, sitar/vocal samples, and heavy phaser/delay FX',
    mixProfile:
      'Dense, energetic analog-psychedelic wall of arpeggios, warm midrange, tight mono sub, -8 LUFS',
    suggestedInstruments: [
      'roland-tb303',
      'roland-sh101',
      'roland-juno-106',
      'roland-tr909',
      'sitar-oud',
      'phaser-filter-fx',
    ],
    suggestedMoods: ['Cosmic', 'Trippy', 'Spiritual', 'Acidic', 'Nostalgic'],
    producerTips: [
      'Scrivi le melodie usando scale Minore Armonica o Frigia Dominante per catturare subito l’estetica Goa.',
      'Sovrapponi 2-3 arpeggi diversi in poliritmia con timbri analogici differenti che entrano ed escono dal mix.',
      'Usa phaser e flanger leggeri sui gruppi di synth per creare quel movimento psichedelico liquido tipico dei ’90.',
    ],
  },

  // =========================================================================
  // FUSION (4 subgenres)
  // =========================================================================
  'Dub-House Fusion': {
    mainGenre: 'Fusion',
    subGenre: 'Dub-House Fusion',
    bpmRange: { min: 118, max: 125, recommended: 122 },
    defaultKey: 'G minor',
    defaultGroove: 'Swung 16ths',
    description:
      'Fusione organica tra groove Deep House 4/4, chitarre skank giamaicane, spring reverb e bassline sub profonde da sound system.',
    grooveSignature:
      'Swinging 4/4 deep-house drum pulse fused with offbeat reggae skank rhythms and dub delay throws on snare/rimshots',
    kickBassRelation:
      'Warm round house kick at 52Hz interlocked with a deep, melodic dub sub-bassline via smooth 2-3dB sidechain',
    soundDesignDNA:
      'Tape-echoed dub skank guitar and Rhodes chords, spring reverb splashes, analog dub sirens, and warm deep-house pads',
    mixProfile:
      'Warm analog sub-heavy mix, wide stereo dub delays contrasting a tight mono low-end, dynamic -9.5 LUFS club master',
    suggestedInstruments: [
      'roland-tr909',
      'dub-skank-guitar',
      'analog-sine-sub',
      'rhodes-mk1',
      'tape-delay-fx',
      'spring-reverb-fx',
    ],
    suggestedMoods: ['Deep', 'Groovy', 'Hypnotic', 'Trippy', 'Atmospheric'],
    producerTips: [
      'Usa la batteria house come ancora stabile mentre mandi skank di chitarra e accordi Rhodes in echi dub liberi.',
      'Lascia che il basso segua una linea melodica dub pur restando perfettamente in tasca con il kick 4/4.',
      'Inserisci brevi pause di cassa di 2-4 beat lasciando solo spring reverb e delay per i passaggi di sezione.',
    ],
  },

  'Afro-Melodic Techno': {
    mainGenre: 'Fusion',
    subGenre: 'Afro-Melodic Techno',
    bpmRange: { min: 122, max: 127, recommended: 124 },
    defaultKey: 'D minor',
    defaultGroove: 'Swung 16ths',
    description:
      'Incontro magnetico tra poliritmie afro-tribali organiche, arpeggi cinematografici melodic techno e bassline ipnotiche.',
    grooveSignature:
      'Driving 4/4 melodic-techno pulse enriched with polyrhythmic conga, djembe, shaker beds, and rolling 16th-note synth arps',
    kickBassRelation:
      'Punchy, deep round kick paired with a rolling Moog sub-bassline that leaves clear pocket space for hand-percussion transients',
    soundDesignDNA:
      'Prophet/Moog emotional arpeggios, layered Afro hand percussion, kalimba motifs, spiritual vocal chants, and vast shimmer reverbs',
    mixProfile:
      'Wide organic-meets-cinematic stereo stage, tight controlled mono sub, warm midrange clarity, -8 LUFS club master',
    suggestedInstruments: [
      'congas',
      'djembe',
      'moog-sub37',
      'prophet-6',
      'kalimba-marimba',
      'tribal-vocal-chant',
      'shimmer-pad',
    ],
    suggestedMoods: ['Spiritual', 'Hypnotic', 'Atmospheric', 'Melancholic', 'Groovy'],
    producerTips: [
      'Usa le percussioni afro per dare calore umano e swing sopra il motore preciso di kick e basso Moog.',
      'Fai dialogare i motivi di kalimba/marimba con l’arpeggio del synth principale durante il breakdown.',
      'Taglia le basse delle percussioni sotto i 130Hz per non sporcare la bassline rollante.',
    ],
  },

  'Acid-Trance Crossover': {
    mainGenre: 'Fusion',
    subGenre: 'Acid-Trance Crossover',
    bpmRange: { min: 134, max: 142, recommended: 138 },
    defaultKey: 'A minor',
    defaultGroove: 'Rolling 16th',
    description:
      'Sintesi ad alta tensione tra linee 303 distorte da rave techno e grandi aperture melodiche supersaw da trance contemporanea.',
    grooveSignature:
      'High-energy 4/4 driving pulse combining relentless 16th-note acid accents with massive trance snare-roll buildups',
    kickBassRelation:
      'Hard punchy 909 kick with tight sub-rumble supporting both a rolling trance bass and an aggressive resonant TB-303 lead',
    soundDesignDNA:
      'Overdriven TB-303 acid lines, massive JP-8000 supersaw chords, distorted rave stabs, and huge hall/delay automation',
    mixProfile:
      'Explosive club/festival -6.5 LUFS master, aggressive 1-4kHz acid bite, wide euphoric stereo supersaws, tight mono sub',
    suggestedInstruments: [
      'roland-tb303',
      'supersaw-lead',
      'roland-tr909',
      'rolling-psy-bass',
      'overdrive-pedal-fx',
      'shimmer-pad',
    ],
    suggestedMoods: ['Acidic', 'Euphoric', 'Peak-Time', 'Raw', 'Uplifting'],
    producerTips: [
      'Usa la 303 come elemento ritmico e aggressivo nella prima parte, poi apri i pad e il supersaw nel breakdown.',
      'Mantieni coerente la scala armonica tra riff acido e accordi supersaw per evitare dissonanze indesiderate nel drop.',
      'Applica un leggero EQ dinamico intorno ai 2.5kHz sulla 303 quando suona insieme al supersaw.',
    ],
  },

  'Breakbeat-Techno Hybrid': {
    mainGenre: 'Fusion',
    subGenre: 'Breakbeat-Techno Hybrid',
    bpmRange: { min: 128, max: 138, recommended: 133 },
    defaultKey: 'C# minor',
    defaultGroove: 'Broken / Syncopated',
    description:
      'Ritmi spezzati UK breakbeat fusi con l’estetica scura, modulare e industriale della techno contemporanea.',
    grooveSignature:
      'Syncopated broken-beat electro/breakbeat drum programming (snare on 2 & 4 with ghosted 16th kicks) driven at techno tempo',
    kickBassRelation:
      'Punchy, syncopated kick pattern tightly interlocked with a gritty Reese or sub-heavy analog bassline',
    soundDesignDNA:
      'Chopped breakbeat drum loops layered with 909 hits, dark modular bleeps, Reese basslines, acid stabs, and warehouse reverbs',
    mixProfile:
      'Punchy transient-rich drums, wide gritty midrange textures, tight mono sub below 95Hz, -7.5 LUFS club master',
    suggestedInstruments: [
      'akai-mpc-sampler',
      'roland-tr909',
      'reese-synth',
      'modular-eurorack',
      'roland-tb303',
      'distortion-fx-unit',
    ],
    suggestedMoods: ['Raw', 'Dark', 'Futuristic', 'Hypnotic', 'Aggressive'],
    producerTips: [
      'Alterna sezioni di breakbeat spezzato con brevi ritorni alla cassa 4/4 dritta per sorprendere il dancefloor.',
      'Processa il breakbeat campionato con un compressore parallelo e un leggero passa-alto a 100Hz sotto il quale lavora il sub.',
      'Usa blip modulari e stabs acidi sui contrattempi per esaltare il groove sincopato.',
    ],
  },
};
