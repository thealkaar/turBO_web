import { useEffect, useState } from 'react';
import { Bot, Download, History, Shield, Send, Clock } from 'lucide-react';
import { api } from '../api';
import { EntryCard } from '../components/EntryCard';

export function TimelinePage() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    api.timeline().then(setItems);
  }, []);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Life Timeline</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
          Everything in your life, arranged chronologically.
        </p>
      </header>

      <div className="relative space-y-4 border-l pl-6" style={{ borderColor: 'var(--border)' }}>
        {items.map((item) => (
          <div key={item.id} className="relative">
            <span
              className="absolute -left-[29px] top-5 h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: 'var(--accent)' }}
            />
            <div className="mb-1 flex items-center gap-2 text-xs" style={{ color: 'var(--muted)' }}>
              <Clock className="h-3 w-3" />
              <span>{new Date(item.occurred_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
              <span>·</span>
              <span className="capitalize" style={{ color: 'var(--accent)' }}>{item.module}</span>
            </div>
            <EntryCard entry={item} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function OnThisDayPage() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    api.onThisDay().then(setItems);
  }, []);

  return (
    <div className="space-y-6">
      <header>
        <div className="flex items-center gap-2">
          <History className="h-5 w-5" style={{ color: 'var(--accent)' }} />
          <h1 className="text-2xl font-semibold tracking-tight">On This Day</h1>
        </div>
        <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
          Memories, thoughts, and milestones from this exact date in previous years.
        </p>
      </header>

      {items.length === 0 ? (
        <div
          className="rounded-2xl border p-10 text-center text-sm"
          style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
        >
          No past-year entries for today&apos;s date yet. Keep documenting your life and this view will fill with memories.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((item) => (
            <EntryCard key={item.id} entry={item} />
          ))}
        </div>
      )}
    </div>
  );
}

const SUGGESTED_PROMPTS = [
  'Show me all my shayaris',
  'Which movies have I watched?',
  'What are my current goals?',
  'What ideas did I have for my next project?',
];

export function AssistantPage() {
  const [question, setQuestion] = useState('');
  const [modeLabel, setModeLabel] = useState('Divshi');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: "Hey! I'm Divshi, your personal AI companion inside Alkaar. Ask me anything about your goals, shayaris, movies, habits, journal entries, or memories.",
    },
  ]);
  const [loading, setLoading] = useState(false);

  async function ask(q) {
    const prompt = (q ?? question).trim();
    if (!prompt) return;
    setMessages((prev) => [...prev, { role: 'user', text: prompt }]);
    setQuestion('');
    setLoading(true);
    try {
      const res = await api.askAi(prompt);
      if (res.mode === 'llm-rag') setModeLabel('Divshi · LLM RAG');
      else setModeLabel('Divshi · Archive Search');
      setMessages((prev) => [...prev, { role: 'assistant', text: res.answer }]);
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'assistant', text: `Error: ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col space-y-4">
      <header>
        <div className="flex items-center gap-2">
          <Bot className="h-5 w-5" style={{ color: 'var(--accent)' }} />
          <h1 className="text-2xl font-semibold tracking-tight">Divshi — Personal AI</h1>
          <span
            className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            {modeLabel}
          </span>
        </div>
        <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
          Your personal companion grounded in your private Alkaar archive.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {SUGGESTED_PROMPTS.map((p) => (
          <button
            key={p}
            onClick={() => ask(p)}
            className="rounded-full border px-3 py-1 text-xs transition hover:border-amber-500/50"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
          >
            {p}
          </button>
        ))}
      </div>

      <div
        className="flex-1 space-y-3 overflow-y-auto rounded-2xl border p-5"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        {messages.map((m, i) => (
          <div
            key={i}
            className={`max-w-3xl whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed ${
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
          <div className="text-xs" style={{ color: 'var(--muted)' }}>
            Divshi is searching your archive...
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask();
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask Divshi about your goals, shayaris, movies, or memories..."
          className="flex-1 rounded-xl border bg-transparent px-4 py-2.5 text-sm outline-none focus:border-amber-500"
          style={{ borderColor: 'var(--border)' }}
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-semibold text-black"
          style={{ backgroundColor: 'var(--accent)' }}
        >
          <Send className="h-4 w-4" />
          Ask
        </button>
      </form>
    </div>
  );
}

export function PrivacyExportPage() {
  const [pin, setPin] = useState('');
  const [status, setStatus] = useState('');
  const [hasPin, setHasPin] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [currentPasscode, setCurrentPasscode] = useState('');
  const [newPasscode, setNewPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [passcodeStatus, setPasscodeStatus] = useState('');
  const [changingPasscode, setChangingPasscode] = useState(false);

  useEffect(() => {
    api.profile().then((p) => setHasPin(p.hasVaultPin));
  }, []);

  async function handleSavePin(e) {
    e.preventDefault();
    try {
      await api.setupVaultPin(pin);
      setHasPin(true);
      setPin('');
      setStatus('Vault PIN updated. Private entries use AES-256-GCM encryption.');
    } catch (err) {
      setStatus(err.message);
    }
  }

  async function handleChangePasscode(e) {
    e.preventDefault();
    setPasscodeStatus('');
    if (newPasscode !== confirmPasscode) {
      setPasscodeStatus('New passcodes do not match.');
      return;
    }

    setChangingPasscode(true);
    try {
      await api.changePasscode(currentPasscode, newPasscode);
      setCurrentPasscode('');
      setNewPasscode('');
      setConfirmPasscode('');
      setPasscodeStatus('Passcode changed successfully.');
    } catch (err) {
      setPasscodeStatus(err.message);
    } finally {
      setChangingPasscode(false);
    }
  }

  async function handleExport() {
    setExporting(true);
    setStatus('');
    try {
      const data = await api.exportAll();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `alkaar-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setStatus('Backup downloaded successfully.');
    } catch (err) {
      setStatus(err.message);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Privacy, Encryption & Backup</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
          Your life data belongs to you. Lock sensitive entries and export anytime.
        </p>
      </header>

      <section
        className="rounded-2xl border p-5"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <h2 className="text-sm font-semibold">Change App Passcode</h2>
        <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
          Enter your current passcode and choose a new one (at least 4 characters).
        </p>
        <form onSubmit={handleChangePasscode} className="mt-4 space-y-3">
          <input
            type="password"
            autoComplete="current-password"
            value={currentPasscode}
            onChange={(e) => setCurrentPasscode(e.target.value)}
            placeholder="Current passcode"
            className="w-full rounded-xl border bg-transparent px-3.5 py-2 text-sm outline-none"
            style={{ borderColor: 'var(--border)' }}
            required
          />
          <input
            type="password"
            autoComplete="new-password"
            value={newPasscode}
            onChange={(e) => setNewPasscode(e.target.value)}
            placeholder="New passcode (min 4 characters)"
            className="w-full rounded-xl border bg-transparent px-3.5 py-2 text-sm outline-none"
            style={{ borderColor: 'var(--border)' }}
            minLength={4}
            required
          />
          <input
            type="password"
            autoComplete="new-password"
            value={confirmPasscode}
            onChange={(e) => setConfirmPasscode(e.target.value)}
            placeholder="Confirm new passcode"
            className="w-full rounded-xl border bg-transparent px-3.5 py-2 text-sm outline-none"
            style={{ borderColor: 'var(--border)' }}
            minLength={4}
            required
          />
          <button
            type="submit"
            disabled={changingPasscode}
            className="rounded-xl px-4 py-2 text-xs font-semibold text-black disabled:opacity-50"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            {changingPasscode ? 'Changing...' : 'Change Passcode'}
          </button>
        </form>
        {passcodeStatus && <p role="status" className="mt-2 text-xs" style={{ color: 'var(--accent)' }}>{passcodeStatus}</p>}
      </section>

      <section
        className="rounded-2xl border p-5"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4" style={{ color: 'var(--accent)' }} />
          <h2 className="text-sm font-semibold">Vault Lock PIN</h2>
        </div>
        <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
          Status: {hasPin ? 'Vault PIN is configured.' : 'No PIN set yet (set one before locking private entries).'}
        </p>
        <form onSubmit={handleSavePin} className="mt-4 flex gap-2">
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="Set or update Vault PIN (min 4 chars)"
            className="flex-1 rounded-xl border bg-transparent px-3.5 py-2 text-sm outline-none"
            style={{ borderColor: 'var(--border)' }}
            minLength={4}
            required
          />
          <button
            type="submit"
            className="rounded-xl px-4 py-2 text-xs font-semibold text-black"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            Save PIN
          </button>
        </form>
        {status && <p className="mt-2 text-xs" style={{ color: 'var(--accent)' }}>{status}</p>}
      </section>

      <section
        className="rounded-2xl border p-5"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <h2 className="text-sm font-semibold">Full Data Export</h2>
        <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
          Download a complete JSON backup of all your tasks, habits, journal entries, shayaris, goals, media, and memories.
        </p>
        <button
          onClick={handleExport}
          disabled={exporting}
          className="mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-black transition hover:opacity-90 disabled:opacity-50"
          style={{ backgroundColor: 'var(--accent)' }}
        >
          <Download className="h-4 w-4" />
          {exporting ? 'Preparing backup...' : 'Download Backup (.json)'}
        </button>
      </section>
    </div>
  );
}
