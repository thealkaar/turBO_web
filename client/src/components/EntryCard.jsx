import { useState } from 'react';
import { Lock, Unlock, Trash2, Star, Calendar, ExternalLink } from 'lucide-react';
import { api } from '../api';

export function EntryCard({ entry, onDelete, onUpdated }) {
  const [unlockedBody, setUnlockedBody] = useState(null);
  const [pinInput, setPinInput] = useState('');
  const [unlockError, setUnlockError] = useState('');
  const [showPinBox, setShowPinBox] = useState(false);

  const isLocked = entry.locked && unlockedBody === null;
  const displayBody = unlockedBody !== null ? unlockedBody : entry.body;
  const isLiterary = entry.module === 'words' || entry.module === 'journal';
  const dateLabel = new Date(entry.occurred_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  async function handleUnlock(e) {
    e.preventDefault();
    setUnlockError('');
    try {
      const res = await api.unlockEntry(entry.id, pinInput);
      setUnlockedBody(res.body);
      setShowPinBox(false);
      setPinInput('');
    } catch (err) {
      setUnlockError(err.message);
    }
  }

  async function handleProgressChange(nextProgress) {
    const updated = await api.updateEntry(entry.id, {
      metadata: { ...(entry.metadata || {}), progress: nextProgress },
    });
    onUpdated?.(updated);
  }

  return (
    <article
      className="group rounded-2xl border p-5 transition-all hover:border-amber-500/40"
      style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--muted)' }}>
          <span
            className="rounded-full px-2.5 py-0.5 font-medium capitalize"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            {entry.subtype.replace('_', ' ')}
          </span>
          {entry.mood && (
            <span className="rounded-full border px-2 py-0.5 capitalize" style={{ borderColor: 'var(--border)' }}>
              {entry.mood}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            {dateLabel}
          </span>
          {entry.is_private && (
            <span className="inline-flex items-center gap-1 text-amber-500">
              {isLocked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
              {isLocked ? 'Locked' : 'Unlocked'}
            </span>
          )}
        </div>

        {onDelete && (
          <button
            onClick={() => onDelete(entry.id)}
            className="opacity-0 group-hover:opacity-100 rounded-lg p-1.5 text-xs transition hover:bg-red-500/10 hover:text-red-400"
            title="Delete entry"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      <h3 className="mt-2.5 text-base font-semibold tracking-tight">{entry.title}</h3>

      {isLocked ? (
        <div className="mt-3 rounded-xl border p-3.5" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-2)' }}>
          {!showPinBox ? (
            <button
              onClick={() => setShowPinBox(true)}
              className="inline-flex items-center gap-2 text-xs font-medium"
              style={{ color: 'var(--accent)' }}
            >
              <Lock className="h-3.5 w-3.5" />
              Encrypted entry — click to unlock with Vault PIN
            </button>
          ) : (
            <form onSubmit={handleUnlock} className="flex flex-wrap items-center gap-2">
              <input
                type="password"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Enter Vault PIN"
                className="rounded-lg border bg-transparent px-2.5 py-1 text-xs outline-none"
                style={{ borderColor: 'var(--border)' }}
                autoFocus
              />
              <button
                type="submit"
                className="rounded-lg px-3 py-1 text-xs font-medium text-black"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                Unlock
              </button>
              {unlockError && <span className="text-xs text-red-400">{unlockError}</span>}
            </form>
          )}
        </div>
      ) : (
        displayBody && (
          <p
            className={`mt-2 whitespace-pre-line text-sm leading-relaxed ${
              isLiterary ? 'font-serif-personal text-[15.5px]' : ''
            }`}
            style={{ color: 'var(--text)', opacity: 0.9 }}
          >
            {displayBody}
          </p>
        )
      )}

      {entry.module === 'goals' && entry.metadata?.progress !== undefined && (
        <div className="mt-4">
          <div className="mb-1 flex items-center justify-between text-xs" style={{ color: 'var(--muted)' }}>
            <span>{entry.metadata.horizon || 'goal'} progress</span>
            <span>{entry.metadata.progress}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={entry.metadata.progress}
            onChange={(e) => handleProgressChange(Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer accent-amber-500"
          />
        </div>
      )}

      {entry.module === 'entertainment' && entry.metadata?.rating && (
        <div className="mt-3 flex items-center gap-1 text-amber-400">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className={`h-3.5 w-3.5 ${i < entry.metadata.rating ? 'fill-amber-400' : 'opacity-25'}`}
            />
          ))}
          {entry.metadata.creator && (
            <span className="ml-2 text-xs" style={{ color: 'var(--muted)' }}>
              {entry.metadata.creator}
            </span>
          )}
        </div>
      )}

      {entry.metadata?.url && (
        <a
          href={entry.metadata.url}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 text-xs hover:underline"
          style={{ color: 'var(--accent)' }}
        >
          <ExternalLink className="h-3 w-3" />
          {entry.metadata.url}
        </a>
      )}

      {entry.tags?.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {entry.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-md px-2 py-0.5 text-[11px]"
              style={{ backgroundColor: 'var(--surface-2)', color: 'var(--muted)' }}
            >
              #{tag}
            </span>
          ))}
        </div>
      )}
    </article>
  );
}
