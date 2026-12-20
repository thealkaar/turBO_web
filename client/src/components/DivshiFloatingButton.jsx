import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Sparkles, SlidersHorizontal, Volume2, VolumeX, X } from 'lucide-react';
import { api } from '../api';

const VOICE_STORAGE_KEY = 'divshi_voice_uri';

const QUICK_COMMANDS = [
  'Show my pending tasks',
  'My habits',
  'Show my shayaris',
  'Open timeline',
  'On this day',
];

export function DivshiFloatingButton({ onNavigate, onRefresh }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [speakReplies, setSpeakReplies] = useState(true);
  const [voices, setVoices] = useState([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState(() =>
    typeof window !== 'undefined' ? window.localStorage.getItem(VOICE_STORAGE_KEY) || '' : ''
  );
  const [showVoicePicker, setShowVoicePicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: "Hey! I'm Divshi. Tap the mic or type a command — I can add tasks, habits, shayaris, memories, mark things done, or open any screen.",
    },
  ]);

  const recognitionRef = useRef(null);
  const scrollRef = useRef(null);
  const selectedVoiceRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;

    const PREFERRED_FEMALE_VOICES = [
      'neerja',
      'swara',
      'heera',
      'veena',
      'lekha',
      'aditi',
      'kajal',
      'priya',
      'aria',
      'jenny',
      'ava',
      'emma',
      'samantha',
      'google uk english female',
      'google us english',
      'karen',
      'moira',
      'tessa',
      'fiona',
      'victoria',
      'susan',
      'zira',
      'female',
    ];

    function pickBestFemaleVoice() {
      const list = window.speechSynthesis.getVoices();
      if (!list || list.length === 0) return;

      const sorted = [...list].sort((a, b) => {
        const aEn = /^en/i.test(a.lang) ? 0 : 1;
        const bEn = /^en/i.test(b.lang) ? 0 : 1;
        if (aEn !== bEn) return aEn - bEn;
        return a.name.localeCompare(b.name);
      });
      setVoices(sorted);

      const savedUri = window.localStorage.getItem(VOICE_STORAGE_KEY);
      if (savedUri) {
        const savedMatch = list.find((v) => v.voiceURI === savedUri);
        if (savedMatch) {
          selectedVoiceRef.current = savedMatch;
          setSelectedVoiceUri(savedMatch.voiceURI);
          return;
        }
      }

      for (const namePart of PREFERRED_FEMALE_VOICES) {
        const match = list.find((v) => v.name.toLowerCase().includes(namePart));
        if (match) {
          selectedVoiceRef.current = match;
          setSelectedVoiceUri(match.voiceURI);
          return;
        }
      }

      const fallbackEn = list.find((v) => /^en(-|_)/i.test(v.lang)) || list[0];
      if (fallbackEn) {
        selectedVoiceRef.current = fallbackEn;
        setSelectedVoiceUri(fallbackEn.voiceURI);
      }
    }

    pickBestFemaleVoice();
    window.speechSynthesis.addEventListener?.('voiceschanged', pickBestFemaleVoice);

    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', pickBestFemaleVoice);
    };
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  function stopSpeaking() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore speech synthesis errors
    }
  }

  useEffect(() => {
    if (!open || !speakReplies) {
      stopSpeaking();
    }
  }, [open, speakReplies]);

  useEffect(() => {
    function handleVisibilityChange() {
      if (document.hidden) stopSpeaking();
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        stopSpeaking();
        setOpen(false);
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', stopSpeaking);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', stopSpeaking);
      window.removeEventListener('keydown', handleKeyDown);
      stopSpeaking();
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore cleanup error
      }
    };
  }, []);

  function handleVoiceChange(uri) {
    setSelectedVoiceUri(uri);
    const match = voices.find((v) => v.voiceURI === uri) || null;
    selectedVoiceRef.current = match;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(VOICE_STORAGE_KEY, uri);
    }
  }

  function cleanTextForSpeech(text) {
    return String(text || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/`([^`]*)`/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/_([^_]+)_/g, '$1')
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/^\s*[-*•✓○]\s+/gm, '')
      .replace(/^\s*\d+\.\s+/gm, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F\u200D]/gu, '')
      .replace(/[*#_~`>|]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function speak(text) {
    if (!speakReplies || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const spokenText = cleanTextForSpeech(text);
      if (!spokenText) return;
      const utterance = new window.SpeechSynthesisUtterance(spokenText);
      if (selectedVoiceRef.current) {
        utterance.voice = selectedVoiceRef.current;
        utterance.lang = selectedVoiceRef.current.lang;
      } else {
        utterance.lang = 'en-IN';
      }
      utterance.rate = 1.15;
      utterance.pitch = 1.08;
      window.speechSynthesis.speak(utterance);
    } catch {
      // ignore speech synthesis errors
    }
  }

  async function runCommand(raw) {
    const cmd = (raw ?? input).trim();
    if (!cmd || loading) return;
    setMessages((prev) => [...prev, { role: 'user', text: cmd }]);
    setInput('');
    setLoading(true);
    try {
      const res = await api.divshiCommand(cmd);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.answer, action: res.action },
      ]);
      speak(res.answer);
      if (res.refresh) onRefresh?.();
      if (res.navigateTo) onNavigate?.(res.navigateTo);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: `Sorry, something went wrong: ${err.message}` },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function toggleVoice() {
    stopSpeaking();
    if (typeof window === 'undefined') return;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'Voice recognition is not supported in this browser. Try Chrome or Edge, or type your command.',
        },
      ]);
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-IN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        setListening(false);
        if (transcript) {
          setInput(transcript);
          runCommand(transcript);
        }
      };
      recognition.onerror = () => {
        setListening(false);
      };
      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <div
          className="flex h-[460px] w-[340px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border shadow-2xl"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between border-b px-4 py-3"
            style={{ borderColor: 'var(--border)' }}
          >
            <div className="flex items-center gap-2">
              <div
                className="flex h-7 w-7 items-center justify-center rounded-full text-black"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-semibold leading-tight">Divshi</div>
                <div className="text-[10px]" style={{ color: 'var(--muted)' }}>
                  {listening ? 'Listening...' : 'Apki Dost'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowVoicePicker((s) => !s)}
                className="rounded-lg p-1.5 transition hover:bg-white/10"
                title="Choose Divshi voice"
              >
                <SlidersHorizontal className="h-4 w-4" style={{ color: showVoicePicker ? 'var(--accent)' : 'var(--muted)' }} />
              </button>
              <button
                type="button"
                onClick={() => setSpeakReplies((s) => !s)}
                className="rounded-lg p-1.5 transition hover:bg-white/10"
                title={speakReplies ? 'Mute voice replies' : 'Speak voice replies'}
              >
                {speakReplies ? (
                  <Volume2 className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                ) : (
                  <VolumeX className="h-4 w-4" style={{ color: 'var(--muted)' }} />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setOpen(false);
                }}
                className="rounded-lg p-1.5 transition hover:bg-white/10"
                title="Close Divshi"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Voice Picker Bar */}
          {showVoicePicker && (
            <div
              className="flex items-center gap-2 border-b px-3 py-2"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-2)' }}
            >
              <select
                value={selectedVoiceUri}
                onChange={(e) => handleVoiceChange(e.target.value)}
                className="min-w-0 flex-1 rounded-lg border bg-transparent px-2 py-1 text-[11px] outline-none"
                style={{ borderColor: 'var(--border)' }}
              >
                {voices.length === 0 ? (
                  <option value="" className="bg-neutral-900 text-white">Default browser voice</option>
                ) : (
                  voices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI} className="bg-neutral-900 text-white">
                      {v.name} ({v.lang})
                    </option>
                  ))
                )}
              </select>
              <button
                type="button"
                onClick={() => speak("Hi! I'm Divshi, apki dost.")}
                className="shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-black"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                Test
              </button>
            </div>
          )}

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-2.5 overflow-y-auto p-3.5">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                  m.role === 'user' ? 'ml-auto text-black' : ''
                }`}
                style={
                  m.role === 'user'
                    ? { backgroundColor: 'var(--accent)' }
                    : { backgroundColor: 'var(--surface-2)' }
                }
              >
                {m.text}
              </div>
            ))}
            {loading && (
              <div className="text-[11px]" style={{ color: 'var(--muted)' }}>
                Divshi is working on it...
              </div>
            )}
          </div>

          {/* Quick Chips */}
          <div className="flex gap-1.5 overflow-x-auto px-3 pb-2">
            {QUICK_COMMANDS.map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => runCommand(cmd)}
                className="shrink-0 rounded-full border px-2.5 py-1 text-[10px] transition hover:border-amber-500/50"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-2)' }}
              >
                {cmd}
              </button>
            ))}
          </div>

          {/* Input + Mic */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runCommand();
            }}
            className="flex items-center gap-1.5 border-t p-2.5"
            style={{ borderColor: 'var(--border)' }}
          >
            <button
              type="button"
              onClick={toggleVoice}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
                listening ? 'animate-pulse bg-red-500 text-white' : 'border hover:border-amber-500/50'
              }`}
              style={listening ? undefined : { borderColor: 'var(--border)', backgroundColor: 'var(--surface-2)' }}
              title={listening ? 'Stop listening' : 'Speak a command'}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Try "add task buy milk"...'
              className="min-w-0 flex-1 rounded-xl border bg-transparent px-3 py-2 text-xs outline-none focus:border-amber-500"
              style={{ borderColor: 'var(--border)' }}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-black transition hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: 'var(--accent)' }}
              title="Send command"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Action Button */}
      <button
        type="button"
        onClick={() =>
          setOpen((s) => {
            if (s) stopSpeaking();
            return !s;
          })
        }
        className="group inline-flex h-12 items-center gap-2 rounded-full px-4 text-xs font-semibold text-black shadow-lg transition hover:scale-105 hover:opacity-95"
        style={{ backgroundColor: 'var(--accent)' }}
        title="Open Divshi Voice Assistant"
      >
        <Sparkles className="h-4 w-4" />
        <span>Divshi</span>
      </button>
    </div>
  );
}
