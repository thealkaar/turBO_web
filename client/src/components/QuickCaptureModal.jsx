import { useState } from 'react';
import { X, Sparkles, Lock } from 'lucide-react';
import { api } from '../api';

const CAPTURE_MODES = [
  { id: 'task', label: 'Daily Task', module: 'task', subtype: 'task' },
  { id: 'journal', label: 'Journal / Thought', module: 'journal', subtype: 'daily' },
  { id: 'shayari', label: 'Shayari / Poem', module: 'words', subtype: 'shayari' },
  { id: 'quote', label: 'Quote / Line', module: 'words', subtype: 'quote' },
  { id: 'goal', label: 'Goal / Dream', module: 'goals', subtype: 'short_term' },
  { id: 'media', label: 'Movie / Song / Book', module: 'entertainment', subtype: 'movie' },
  { id: 'vault', label: 'Knowledge / Idea', module: 'vault', subtype: 'idea' },
  { id: 'memory', label: 'Life Memory', module: 'memories', subtype: 'milestone' },
];

export function QuickCaptureModal({ open, onClose, onSaved }) {
  const [mode, setMode] = useState(CAPTURE_MODES[1]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [mood, setMood] = useState('');
  const [tags, setTags] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [vaultPin, setVaultPin] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError('');
    try {
      if (mode.id === 'task') {
        await api.createTask({ title: title.trim(), notes: body.trim(), priority: 'medium' });
      } else {
        await api.createEntry({
          module: mode.module,
          subtype: mode.subtype,
          title: title.trim(),
          body: body.trim(),
          mood: mood.trim() || null,
          tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
          is_private: isPrivate,
          vaultPin: isPrivate ? vaultPin : undefined,
          metadata: mode.module === 'goals' ? { progress: 0, horizon: 'short-term' } : mode.module === 'entertainment' ? { rating: 5 } : {},
        });
      }
      setTitle('');
      setBody('');
      setMood('');
      setTags('');
      setIsPrivate(false);
      setVaultPin('');
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div
        className="w-full max-w-xl rounded-2xl border p-6 shadow-2xl"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4" style={{ color: 'var(--accent)' }} />
            <h2 className="text-base font-semibold">Quick Capture</h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-white/10">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {CAPTURE_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m)}
              className="rounded-full px-3 py-1 text-xs font-medium transition"
              style={
                mode.id === m.id
                  ? { backgroundColor: 'var(--accent)', color: '#111' }
                  : { backgroundColor: 'var(--surface-2)', color: 'var(--muted)' }
              }
            >
              {m.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={mode.id === 'task' ? 'What needs to be done?' : 'Title or headline...'}
            className="w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
            style={{ borderColor: 'var(--border)' }}
            autoFocus
          />

          <textarea
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={
              mode.id === 'shayari'
                ? 'Write your shayari or poem lines...'
                : 'Capture the full thought, note, or memory...'
            }
            className={`w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-amber-500 ${
              mode.module === 'words' ? 'font-serif-personal text-base' : ''
            }`}
            style={{ borderColor: 'var(--border)' }}
          />

          {mode.id !== 'task' && (
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                placeholder="Mood (e.g. calm, nostalgic)"
                className="rounded-xl border bg-transparent px-3 py-2 text-xs outline-none"
                style={{ borderColor: 'var(--border)' }}
              />
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="Tags (comma separated)"
                className="rounded-xl border bg-transparent px-3 py-2 text-xs outline-none"
                style={{ borderColor: 'var(--border)' }}
              />
            </div>
          )}

          {mode.id !== 'task' && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs" style={{ color: 'var(--muted)' }}>
                <input
                  type="checkbox"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                  className="accent-amber-500"
                />
                <Lock className="h-3.5 w-3.5" />
                Encrypt with Vault PIN
              </label>

              {isPrivate && (
                <input
                  type="password"
                  value={vaultPin}
                  onChange={(e) => setVaultPin(e.target.value)}
                  placeholder="Vault PIN"
                  className="rounded-lg border bg-transparent px-2.5 py-1 text-xs outline-none"
                  style={{ borderColor: 'var(--border)' }}
                  required
                />
              )}
            </div>
          )}

          {error && <p className="text-xs text-red-400">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-medium"
              style={{ color: 'var(--muted)' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl px-5 py-2 text-xs font-semibold text-black transition hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              {saving ? 'Saving...' : 'Save to Alkaar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
