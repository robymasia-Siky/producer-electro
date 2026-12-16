import React, { useEffect, useRef, useState } from 'react';
import {
  AudioLines,
  Bot,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
  User,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  getEngineerRank,
  loadEngineerLessons,
  saveEngineerLesson,
  type EngineerLesson,
} from '../utils/engineerMemory.ts';
import {
  buildChatCoverPrompt,
  isChatImageRequest,
  loadCoverArtCloudSettings,
  loadCoverArtEngine,
} from '../utils/coverArtSettings.ts';
import type { ProducerConfig } from '../types/producer.ts';

interface AbletonPlanItem {
  trackName: string;
  nativeInstrument: string;
  midiRole?: 'drums' | 'bass' | 'pad' | 'arp';
  effects?: string[];
  automations?: Array<{
    deviceName: string;
    parameterName: string;
    curve: 'ramp-up' | 'ramp-down' | 'lfo-pulse';
    startValue?: number;
    endValue?: number;
    lengthBeats?: number;
  }>;
}

interface ChatUiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  actions?: string[];
  awaitingConfirmation?: boolean;
  abletonPlans?: AbletonPlanItem[];
  abletonExecuted?: string;
  coverArtImage?: {
    imageBase64: string;
    mimeType?: string;
    filePath?: string;
  };
  vote?: 'up' | 'down';
}

interface ProducerChatPanelProps {
  config: ProducerConfig;
  latestWav?: { filePath: string; trackTitle: string } | null;
  onApplyRackPatch: (patch: Partial<ProducerConfig>) => ProducerConfig;
  onTriggerGenerate: (overrideConfig?: ProducerConfig) => void;
}

const QUICK_PROMPTS = [
  'Imposta Melodic Techno a 126 BPM in F minor, crea cassa, basso Operator e pad Wavetable con Auto Filter sweep in Ableton',
  'Prepara lo stem Bassline isolato per Suno e genera il prompt',
  'Imposta Dub Techno a 120 BPM con Echo e Reverb in Ableton',
  'Consigliami come mixare Kick e Sub per suonare pulito in club',
];

const NEURAL_VOICES = [
  { id: 'it-IT-GiuseppeNeural', label: 'Giuseppe (IT · Naturale)' },
  { id: 'it-IT-IsabellaNeural', label: 'Isabella (IT · Naturale)' },
  { id: 'it-IT-DiegoNeural', label: 'Diego (IT · Naturale)' },
  { id: 'it-IT-ElsaNeural', label: 'Elsa (IT · Naturale)' },
  { id: 'en-US-AndrewNeural', label: 'Andrew (EN · Natural)' },
  { id: 'en-US-AvaNeural', label: 'Ava (EN · Natural)' },
];

export const ProducerChatPanel: React.FC<ProducerChatPanelProps> = ({
  config,
  latestWav,
  onApplyRackPatch,
  onTriggerGenerate,
}) => {
  const [messages, setMessages] = useState<ChatUiMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Producer AI pronto. Scrivimi cosa vuoi creare: aggiorno il Rack, genero Prompt/Stems per Suno e costruisco tracce MIDI, strumenti nativi e automazioni in Ableton Live.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [abletonConnected, setAbletonConnected] = useState(false);
  const [autoRunAbleton, setAutoRunAbleton] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [neuralVoice, setNeuralVoice] = useState('it-IT-GiuseppeNeural');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [lessons, setLessons] = useState<EngineerLesson[]>(() => loadEngineerLessons());
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const engineerRank = getEngineerRank(lessons.length);

  const handleVoteMessage = (msg: ChatUiMessage, vote: 'up' | 'down') => {
    const summary = msg.content.slice(0, 180);
    const updated = saveEngineerLesson({
      vote,
      subGenre: config.subGenre,
      bpm: config.bpm,
      lesson: summary,
    });
    setLessons(updated);
    setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, vote } : m)));
  };

  const stopSpeaking = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setIsSpeaking(false);
  };

  const speakNeural = async (text: string, force = false) => {
    if ((!voiceEnabled && !force) || !window.electronAPI?.speakNeuralVoice) return;
    stopSpeaking();
    try {
      const res = await window.electronAPI.speakNeuralVoice({ text, voice: neuralVoice });
      if (!res.ok || !res.audioBase64) return;
      const audio = new Audio(`data:${res.mimeType || 'audio/mpeg'};base64,${res.audioBase64}`);
      audioRef.current = audio;
      audio.onplay = () => setIsSpeaking(true);
      audio.onended = () => setIsSpeaking(false);
      audio.onerror = () => setIsSpeaking(false);
      await audio.play().catch(() => setIsSpeaking(false));
    } catch {
      setIsSpeaking(false);
    }
  };

  useEffect(() => {
    window.electronAPI
      ?.getAbletonStatus?.()
      .then((s) => setAbletonConnected(Boolean(s?.connected)))
      .catch(() => setAbletonConnected(false));
    return () => stopSpeaking();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, sending]);

  const runAbletonPlans = async (
    msgId: string,
    plans: AbletonPlanItem[],
    cfg: ProducerConfig
  ) => {
    if (!window.electronAPI?.executeAbletonChatPlan) return;
    const res = await window.electronAPI.executeAbletonChatPlan({ plans, config: cfg });
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? {
              ...m,
              abletonExecuted: res.ok
                ? `Ableton: ${res.tracksCreated} tracce, ${res.clipsCreated} clip MIDI, ${res.devicesLoaded} device, ${res.automationsCreated} automazioni`
                : `Ableton offline: ${res.error}`,
            }
          : m
      )
    );
  };

  const handleSend = async (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text || sending) return;

    const userMsg: ChatUiMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!promptText) setInput('');
    setSending(true);

    try {
      if (!window.electronAPI?.chatWithProducer) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            content: 'La Producer AI Chat richiede l’app desktop Electron con Ollama locale.',
          },
        ]);
        return;
      }

      const res = await window.electronAPI.chatWithProducer({
        messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
        config,
        abletonConnected,
        engineerLessons: lessons,
      });

      const actions: string[] = [];
      let updatedConfig = config;
      if (res.rackPatch && Object.keys(res.rackPatch).length > 0) {
        updatedConfig = onApplyRackPatch(res.rackPatch);
        if (res.rackPatch.subGenre) {
          actions.push(res.rackPatch.subGenre);
        }
        if (res.rackPatch.selectedInstruments && res.rackPatch.selectedInstruments.length > 0) {
          actions.push(`${res.rackPatch.selectedInstruments.length} strumenti scelti`);
        }
        if (res.rackPatch.instrumentFx && res.rackPatch.instrumentFx.length > 0) {
          actions.push('FX & Mix impostati');
        }
        if (res.rackPatch.concept) {
          actions.push('Tema creato');
        }
        actions.push('Rack aggiornato');
      }
      if (res.generatePrompt) {
        onTriggerGenerate(updatedConfig);
        actions.push('Prompt Suno generato');
      }

      const wantsWavTransfer =
        Boolean(latestWav?.filePath) &&
        /(ableton|daw|trasfer|import|lavorac|elabora)/i.test(text) &&
        /(wav|audio|acestep|ace-step|traccia generat|file generat|brano generat)/i.test(text);

      if (wantsWavTransfer && latestWav && window.electronAPI?.importAceStepWavToAbleton) {
        const importRes = await window.electronAPI.importAceStepWavToAbleton({
          filePath: latestWav.filePath,
          trackTitle: latestWav.trackTitle,
          config: updatedConfig,
          includeCompanionMidi: !(res.abletonTracks && res.abletonTracks.length > 0),
          includeNativeMixChain: true,
        });
        if (importRes.ok) {
          actions.push(`WAV in Ableton (+${importRes.devicesLoaded} device)`);
        }
      }

      let coverArtImage: ChatUiMessage['coverArtImage'];
      let coverErrorNote = '';
      if (isChatImageRequest(text) && window.electronAPI?.generateCoverArt) {
        const imgPrompt = buildChatCoverPrompt(text, updatedConfig);
        const imgRes = await window.electronAPI.generateCoverArt({
          prompt: imgPrompt,
          engine: loadCoverArtEngine(),
          width: 768,
          height: 768,
          steps: 4,
          activeOllamaModel: updatedConfig.ollamaModel,
          cloudSettings: loadCoverArtCloudSettings(),
        });
        if (imgRes.ok && imgRes.imageBase64) {
          coverArtImage = {
            imageBase64: imgRes.imageBase64,
            mimeType: imgRes.mimeType,
            filePath: imgRes.filePath,
          };
          actions.push(`Cover Art creata (${imgRes.engineUsed})`);
        } else if (imgRes.error) {
          coverErrorNote = `\n\n[Cover Art]: ${imgRes.error}`;
        }
      }

      const assistantId = `a-${Date.now()}`;
      const assistantMsg: ChatUiMessage = {
        id: assistantId,
        role: 'assistant',
        content: `${res.reply}${coverErrorNote}`,
        actions,
        awaitingConfirmation: Boolean(res.awaitingConfirmation),
        abletonPlans: res.abletonTracks,
        coverArtImage,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      void speakNeural(res.reply);

      if (res.abletonTracks && res.abletonTracks.length > 0 && autoRunAbleton && abletonConnected) {
        await runAbletonPlans(assistantId, res.abletonTracks, updatedConfig);
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="studio-rack rounded-2xl overflow-hidden border border-cyan-500/25">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2433] px-4 py-2.5 bg-[#08090C]">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/15 border border-cyan-400/40">
            <MessageSquare className="h-3.5 w-3.5 text-cyan-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-100">
                Producer AI Command Chat
              </h2>
              <span className="rounded-md bg-emerald-500/15 border border-emerald-400/35 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-emerald-300">
                Lv.{engineerRank.level} {engineerRank.title} · {lessons.length} lezioni
              </span>
            </div>
            <p className="font-mono text-[10px] text-slate-400">
              {config.ollamaModel} · HuggingFace DiffVox RAG · Ableton ({abletonConnected ? 'Connesso' : 'Offline'})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isSpeaking && (
            <button
              type="button"
              onClick={stopSpeaking}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-500/20 border border-rose-400/40 px-2 py-1 text-[10px] font-mono text-rose-200 cursor-pointer"
            >
              <Square className="h-2.5 w-2.5" />
              Stop
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (voiceEnabled) stopSpeaking();
              setVoiceEnabled((v) => !v);
            }}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-mono transition-colors cursor-pointer ${
              voiceEnabled
                ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200'
                : 'bg-[#0D1017] border-[#1E2433] text-slate-400'
            }`}
            title="Voce Neurale HD (richiede connessione internet)"
          >
            {voiceEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
            <span>{voiceEnabled ? 'Voce HD' : 'Muto'}</span>
          </button>
          {voiceEnabled && (
            <select
              value={neuralVoice}
              onChange={(e) => setNeuralVoice(e.target.value)}
              className="rounded-lg bg-[#0D1017] border border-[#1E2433] px-2 py-1 text-[10px] font-mono text-slate-200 focus:outline-none focus:border-cyan-400/50"
            >
              {NEURAL_VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          )}
          <label className="flex items-center gap-1.5 text-[10px] font-mono text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={autoRunAbleton}
              onChange={(e) => setAutoRunAbleton(e.target.checked)}
              className="accent-emerald-400"
            />
            Auto-Ableton
          </label>
        </div>
      </div>

      {/* Quick Chips */}
      <div className="border-b border-[#1E2433] px-4 py-2 flex gap-1.5 overflow-x-auto bg-[#08090C]/60">
        {QUICK_PROMPTS.map((qp) => (
          <button
            key={qp}
            type="button"
            onClick={() => handleSend(qp)}
            className="shrink-0 rounded-lg border border-[#1E2433] bg-[#0D1017] hover:border-cyan-400/40 px-2.5 py-1 text-[10px] text-slate-300 hover:text-cyan-200 transition-colors cursor-pointer max-w-[260px] truncate"
            title={qp}
          >
            <Sparkles className="inline h-2.5 w-2.5 mr-1 text-cyan-400" />
            {qp}
          </button>
        ))}
      </div>

      {/* Messages (compact scrollable first-page feed) */}
      <div className="max-h-[210px] overflow-y-auto p-3.5 space-y-2.5 bg-[#0A0C12]/70">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex gap-2 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {m.role === 'assistant' && (
              <div className="h-6 w-6 rounded-lg bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center shrink-0 mt-0.5">
                <Bot className="h-3 w-3 text-cyan-300" />
              </div>
            )}
            <div
              className={`max-w-[88%] rounded-xl px-3 py-2 text-xs leading-relaxed space-y-1.5 ${
                m.role === 'user'
                  ? 'bg-cyan-500/20 border border-cyan-400/35 text-slate-100'
                  : 'bg-[#10141E] border border-[#1E2433] text-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="whitespace-pre-wrap flex-1">{m.content}</p>
                {m.role === 'assistant' && (
                  <div className="shrink-0 flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => handleVoteMessage(m, 'up')}
                      title="Impara: ottimo consiglio / funziona"
                      className={`rounded-md p-1 cursor-pointer ${
                        m.vote === 'up'
                          ? 'text-emerald-400 bg-emerald-500/15'
                          : 'text-slate-500 hover:text-emerald-300 hover:bg-white/5'
                      }`}
                    >
                      <ThumbsUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVoteMessage(m, 'down')}
                      title="Evita in futuro"
                      className={`rounded-md p-1 cursor-pointer ${
                        m.vote === 'down'
                          ? 'text-rose-400 bg-rose-500/15'
                          : 'text-slate-500 hover:text-rose-300 hover:bg-white/5'
                      }`}
                    >
                      <ThumbsDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void speakNeural(m.content, true)}
                      title="Ascolta con Voce Neurale HD"
                      className="rounded-md p-1 text-slate-400 hover:text-cyan-300 hover:bg-white/5 cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {m.actions && m.actions.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {m.actions.map((act) => (
                    <span
                      key={act}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 border border-emerald-400/35 px-2 py-0.5 font-mono text-[10px] text-emerald-300"
                    >
                      <CheckCircle2 className="h-2.5 w-2.5" />
                      {act}
                    </span>
                  ))}
                </div>
              )}

              {m.awaitingConfirmation && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onTriggerGenerate(config);
                      setMessages((prev) =>
                        prev.map((item) =>
                          item.id === m.id
                            ? {
                                ...item,
                                awaitingConfirmation: false,
                                actions: [...(item.actions ?? []), 'Prompt Suno generato'],
                              }
                            : item
                        )
                      );
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-md hover:brightness-110 transition-all cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Conferma e Genera Prompt Suno
                  </button>
                </div>
              )}

              {m.abletonPlans && m.abletonPlans.length > 0 && (
                <div className="rounded-lg bg-[#08090C] border border-[#1E2433] p-2 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold text-amber-300 flex items-center gap-1">
                      <AudioLines className="h-3 w-3" />
                      Piano Ableton ({m.abletonPlans.length} tracce)
                    </span>
                    <button
                      type="button"
                      onClick={() => runAbletonPlans(m.id, m.abletonPlans!, config)}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 px-2 py-0.5 font-mono text-[10px] text-emerald-200 cursor-pointer"
                    >
                      <Zap className="h-2.5 w-2.5" />
                      Invia ad Ableton
                    </button>
                  </div>
                  <ul className="space-y-0.5 font-mono text-[10px] text-slate-400">
                    {m.abletonPlans.map((p, idx) => (
                      <li key={`${p.trackName}-${idx}`}>
                        • {p.trackName} ({p.nativeInstrument}
                        {p.effects?.length ? ` + ${p.effects.join(', ')}` : ''}
                        {p.automations?.length ? ` · ${p.automations.length} auto` : ''})
                      </li>
                    ))}
                  </ul>
                  {m.abletonExecuted && (
                    <p className="font-mono text-[10px] text-emerald-300">
                      ✓ {m.abletonExecuted}
                    </p>
                  )}
                </div>
              )}

              {m.coverArtImage?.imageBase64 && (
                <div className="mt-2 rounded-lg border border-amber-500/40 bg-black p-2 space-y-1.5">
                  <img
                    src={`data:${m.coverArtImage.mimeType || 'image/png'};base64,${m.coverArtImage.imageBase64}`}
                    alt="Generated Cover Art"
                    className="w-full max-w-[260px] rounded object-contain"
                  />
                  {m.coverArtImage.filePath && (
                    <button
                      type="button"
                      onClick={() => void window.electronAPI?.saveCoverArtAs?.(m.coverArtImage!.filePath!)}
                      className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 font-mono text-[10px] cursor-pointer"
                    >
                      Salva PNG
                    </button>
                  )}
                </div>
              )}
            </div>
            {m.role === 'user' && (
              <div className="h-6 w-6 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                <User className="h-3 w-3 text-slate-300" />
              </div>
            )}
          </div>
        ))}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-cyan-300 font-mono">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Producer AI sta elaborando...</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="border-t border-[#1E2433] p-2.5 bg-[#08090C] flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Chiedi al Producer AI: crea tracce Ableton, MIDI, automazioni, stem o prompt Suno..."
          className="flex-1 rounded-xl bg-[#0D1017] border border-[#1E2433] focus:border-cyan-400/60 focus:outline-none px-3.5 py-2 text-xs text-slate-100 placeholder:text-slate-500"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 px-3.5 py-2 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
        >
          <Send className="h-3.5 w-3.5" />
          <span>Invia</span>
        </button>
      </form>
    </section>
  );
};
