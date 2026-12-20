import { useState } from 'react';
import { Lock, Unlock, Trash2, Star, Calendar, ExternalLink, Pencil, Check, X } from 'lucide-react';
import { api } from '../api';

export function EntryCard({ entry, onDelete, onUpdated }) {
  const [unlockedBody, setUnlockedBody] = useState(null);
  const [pinInput, setPinInput] = useState('');
  const [unlockError, setUnlockError] = useState('');
  const [showPinBox, setShowPinBox] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(entry.title || '');
  const [editBody, setEditBody] = useState(entry.body || '');
  const [editMood, setEditMood] = useState(entry.mood || '');
  const [editTags, setEditTags] = useState((entry.tags || []).join(', '));
  const [savingEdit, setSavingEdit] = useState(false);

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

  function startEditing() {
    setEditTitle(entry.title || '');
    setEditBody(displayBody || '');
    setEditMood(entry.mood || '');
    setEditTags((entry.tags || []).join(', '));
    setEditing(true);
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (!editTitle.trim() || savingEdit) return;
    setSavingEdit(true);
    try {
      const patch = {
        title: editTitle.trim(),
        mood: editMood.trim() || null,
        tags: editTags.split(',').map((t) => t.trim()).filter(Boolean),
      };
      if (!entry.is_private) {
        patch.body = editBody;
      }
      const updated = await api.updateEntry(entry.id, patch);
      onUpdated?.(updated);
      setEditing(false);
    } finally {
      setSavingEdit(false);
    }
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

        <div className="flex items-center gap-1">
          {!isLocked && (
            <button
              onClick={editing ? () => setEditing(false) : startEditing}
              className="opacity-70 sm:opacity-0 sm:group-hover:opacity-100 rounded-lg p-1.5 text-xs transition hover:bg-white/10"
              title={editing ? 'Cancel edit' : 'Edit entry'}
            >
              {editing ? <X className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
            </button>
          )}
          {onDelete && (
            <button
              onClick={() => onDelete(entry.id)}
              className="opacity-70 sm:opacity-0 sm:group-hover:opacity-100 rounded-lg p-1.5 text-xs transition hover:bg-red-500/10 hover:text-red-400"
              title="Delete entry"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {editing ? (
        <form onSubmit={handleSaveEdit} className="mt-3 space-y-2.5">
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            placeholder="Title"
            className="w-full rounded-xl border bg-transparent px-3 py-2 text-sm font-semibold outline-none focus:border-amber-500"
            style={{ borderColor: 'var(--border)' }}
            required
          />
          {!entry.is_private && (
            <textarea
              rows={3}
              value={editBody}
              onChange={(e) => setEditBody(e.target.value)}
              placeholder="Write details..."
              className="w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none focus:border-amber-500"
              style={{ borderColor: 'var(--border)' }}
            />
          )}
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={editMood}
              onChange={(e) => setEditMood(e.target.value)}
              placeholder="Mood"
              className="rounded-xl border bg-transparent px-3 py-1.5 text-xs outline-none"
              style={{ borderColor: 'var(--border)' }}
            />
            <input
              type="text"
              value={editTags}
              onChange={(e) => setEditTags(e.target.value)}
              placeholder="Tags (comma separated)"
              className="rounded-xl border bg-transparent px-3 py-1.5 text-xs outline-none"
              style={{ borderColor: 'var(--border)' }}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded-lg px-3 py-1.5 text-xs"
              style={{ color: 'var(--muted)' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="inline-flex items-center gap-1 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-black disabled:opacity-50"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Check className="h-3.5 w-3.5" />
              {savingEdit ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      ) : (
        <>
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
        </>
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

      {Array.isArray(entry.metadata?.photos) && entry.metadata.photos.length > 0 && (
        <div
          className={`mt-3 grid gap-2 ${
            entry.metadata.photos.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
          }`}
        >
          {entry.metadata.photos.map((photo, idx) => (
            <a
              key={photo.id || photo.url || idx}
              href={photo.url}
              target="_blank"
              rel="noreferrer"
              className="block overflow-hidden rounded-xl border"
              style={{ borderColor: 'var(--border)' }}
            >
              <img
                src={photo.url}
                alt={photo.name || entry.title}
                className="h-44 w-full object-cover transition duration-300 hover:scale-[1.02]"
                loading="lazy"
              />
            </a>
          ))}
        </div>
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
