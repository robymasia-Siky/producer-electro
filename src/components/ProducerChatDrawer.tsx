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
  User,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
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
  abletonPlans?: AbletonPlanItem[];
  abletonExecuted?: string;
}

interface ProducerChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  config: ProducerConfig;
  onApplyRackPatch: (patch: Partial<ProducerConfig>) => ProducerConfig;
  onTriggerGenerate: (overrideConfig?: ProducerConfig) => void;
}

const QUICK_PROMPTS = [
  'Imposta Melodic Techno a 126 BPM in F minor, crea cassa, basso Operator e pad Wavetable con Auto Filter sweep in Ableton',
  'Prepara lo stem Bassline isolato per Suno e genera il prompt',
  'Imposta Dub Techno a 120 BPM con Echo e Reverb in Ableton',
  'Consigliami come mixare Kick e Sub per suonare pulito in club',
];

export const ProducerChatDrawer: React.FC<ProducerChatDrawerProps> = ({
  isOpen,
  onClose,
  config,
  onApplyRackPatch,
  onTriggerGenerate,
}) => {
  const [messages, setMessages] = useState<ChatUiMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Ciao! Sono il tuo Producer AI locale. Scrivimi cosa vuoi creare: posso aggiornare il Rack, generare Prompt/Stems per Suno e creare tracce MIDI, strumenti nativi e automazioni direttamente in Ableton Live.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [abletonConnected, setAbletonConnected] = useState(false);
  const [autoRunAbleton, setAutoRunAbleton] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState<string>('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const speakText = (rawText: string, force = false) => {
    if ((!voiceEnabled && !force) || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    const clean = rawText
      .replace(/[`*_#]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean) return;

    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    const chosen = voices.find((v) => v.voiceURI === selectedVoiceUri) ?? voices[0];
    if (chosen) {
      utter.voice = chosen;
      utter.lang = chosen.lang;
    } else {
      utter.lang = 'it-IT';
    }
    utter.rate = 1.04;
    utter.pitch = 1.0;
    utter.onstart = () => setIsSpeaking(true);
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const all = window.speechSynthesis.getVoices();
      if (all.length === 0) return;
      const sorted = [...all].sort((a, b) => {
        const aIt = a.lang.toLowerCase().startsWith('it') ? 0 : 1;
        const bIt = b.lang.toLowerCase().startsWith('it') ? 0 : 1;
        return aIt - bIt;
      });
      setVoices(sorted);
      setSelectedVoiceUri((prev) => prev || sorted[0].voiceURI);
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopSpeaking();
      return;
    }
    window.electronAPI
      ?.getAbletonStatus?.()
      .then((s) => setAbletonConnected(Boolean(s?.connected)))
      .catch(() => setAbletonConnected(false));
  }, [isOpen]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  if (!isOpen) return null;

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
      });

      const actions: string[] = [];
      let updatedConfig = config;
      if (res.rackPatch && Object.keys(res.rackPatch).length > 0) {
        updatedConfig = onApplyRackPatch(res.rackPatch);
        actions.push('Rack aggiornato');
      }
      if (res.generatePrompt) {
        onTriggerGenerate(updatedConfig);
        actions.push('Prompt Suno generato');
      }

      const assistantId = `a-${Date.now()}`;
      const assistantMsg: ChatUiMessage = {
        id: assistantId,
        role: 'assistant',
        content: res.reply,
        actions,
        abletonPlans: res.abletonTracks,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      speakText(res.reply);

      if (res.abletonTracks && res.abletonTracks.length > 0 && autoRunAbleton && abletonConnected) {
        await runAbletonPlans(assistantId, res.abletonTracks, updatedConfig);
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-lg h-full bg-[#0A0C12] border-l border-[#1E2433] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1E2433] px-4 py-3.5 bg-[#08090C]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-500/15 border border-cyan-400/40">
              <MessageSquare className="h-4 w-4 text-cyan-300" />
            </div>
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-100">
                Producer AI Studio Chat
              </h2>
              <p className="font-mono text-[10px] text-slate-400">
                {config.ollamaModel} · Ableton {abletonConnected ? 'ON' : 'OFF'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isSpeaking && (
              <button
                type="button"
                onClick={stopSpeaking}
                title="Ferma voce"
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
              title={voiceEnabled ? 'Disattiva Voce AI' : 'Attiva Voce AI'}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-mono transition-colors cursor-pointer ${
                voiceEnabled
                  ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200'
                  : 'bg-[#0D1017] border-[#1E2433] text-slate-400'
              }`}
            >
              {voiceEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
              <span>{voiceEnabled ? 'Voce ON' : 'Voce OFF'}</span>
            </button>
            <label className="flex items-center gap-1.5 text-[10px] font-mono text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={autoRunAbleton}
                onChange={(e) => setAutoRunAbleton(e.target.checked)}
                className="accent-emerald-400"
              />
              Auto-Ableton
            </label>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#1E2433] p-1.5 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Voice Selector Bar (when voice enabled & voices loaded) */}
        {voiceEnabled && voices.length > 0 && (
          <div className="border-b border-[#1E2433] px-4 py-1.5 bg-[#08090C]/80 flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] text-slate-400">Voce Studio:</span>
            <select
              value={selectedVoiceUri}
              onChange={(e) => setSelectedVoiceUri(e.target.value)}
              className="max-w-[260px] rounded-md bg-[#0D1017] border border-[#1E2433] px-2 py-1 text-[10px] font-mono text-slate-200 focus:outline-none focus:border-cyan-400/50"
            >
              {voices.slice(0, 20).map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Quick Chips */}
        <div className="border-b border-[#1E2433] px-4 py-2.5 flex gap-1.5 overflow-x-auto bg-[#08090C]/60">
          {QUICK_PROMPTS.map((qp) => (
            <button
              key={qp}
              type="button"
              onClick={() => handleSend(qp)}
              className="shrink-0 rounded-lg border border-[#1E2433] bg-[#0D1017] hover:border-cyan-400/40 px-2.5 py-1 text-[10px] text-slate-300 hover:text-cyan-200 transition-colors cursor-pointer max-w-[230px] truncate"
              title={qp}
            >
              <Sparkles className="inline h-2.5 w-2.5 mr-1 text-cyan-400" />
              {qp}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-2.5 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.role === 'assistant' && (
                <div className="h-7 w-7 rounded-lg bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="h-3.5 w-3.5 text-cyan-300" />
                </div>
              )}
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed space-y-2 ${
                  m.role === 'user'
                    ? 'bg-cyan-500/20 border border-cyan-400/35 text-slate-100'
                    : 'bg-[#10141E] border border-[#1E2433] text-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="whitespace-pre-wrap flex-1">{m.content}</p>
                  {m.role === 'assistant' && (
                    <button
                      type="button"
                      onClick={() => speakText(m.content, true)}
                      title="Ascolta risposta"
                      className="shrink-0 rounded-md p-1 text-slate-400 hover:text-cyan-300 hover:bg-white/5 cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {m.actions && m.actions.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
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

                {m.abletonPlans && m.abletonPlans.length > 0 && (
                  <div className="rounded-xl bg-[#08090C] border border-[#1E2433] p-2.5 space-y-1.5">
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
                      <p className="font-mono text-[10px] text-emerald-300 pt-1">
                        ✓ {m.abletonExecuted}
                      </p>
                    )}
                  </div>
                )}
              </div>
              {m.role === 'user' && (
                <div className="h-7 w-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                  <User className="h-3.5 w-3.5 text-slate-300" />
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
          className="border-t border-[#1E2433] p-3 bg-[#08090C] flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Scrivi al tuo Producer AI (es. crea tracce, MIDI, automazioni, stem)..."
            className="flex-1 rounded-xl bg-[#0D1017] border border-[#1E2433] focus:border-cyan-400/60 focus:outline-none px-3.5 py-2.5 text-xs text-slate-100 placeholder:text-slate-500"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 px-3.5 py-2.5 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
};
