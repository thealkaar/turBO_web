import { useEffect, useState, useCallback } from 'react';
import { Plus, Lock, ImagePlus, X } from 'lucide-react';
import { api } from '../api';
import { EntryCard } from '../components/EntryCard';

const MODULE_CONFIG = {
  goals: {
    title: 'Goals & Aspirations',
    subtitle: 'Short-term targets, long-term dreams, career, and your bucket list.',
    subtypes: ['short_term', 'long_term', 'career', 'bucket_list', 'academic'],
    placeholderBody: 'Why this goal matters and the first milestone...',
  },
  journal: {
    title: 'My Journal & Thoughts',
    subtitle: 'Daily reflections, random thoughts, lessons learned, and private entries.',
    subtypes: ['daily', 'thought', 'lesson', 'experience'],
    placeholderBody: 'Write freely. This space belongs only to you...',
  },
  words: {
    title: 'My Words',
    subtitle: 'Shayaris, poems, quotes, unsent letters, and favourite lines.',
    subtypes: ['shayari', 'poem', 'quote', 'unsent_letter', 'favourite_line'],
    placeholderBody: 'Write your lines here...',
  },
  entertainment: {
    title: 'Entertainment Library',
    subtitle: 'Movies, web series, favourite songs, playlists, and books.',
    subtypes: ['movie', 'series', 'song', 'playlist', 'book'],
    placeholderBody: 'Your personal review, thoughts, or why you love it...',
  },
  vault: {
    title: 'My Knowledge Vault',
    subtitle: 'Useful links, learning resources, project ideas, and personal reference.',
    subtypes: ['idea', 'link', 'resource', 'reference'],
    placeholderBody: 'Notes, key takeaways, or details...',
  },
  memories: {
    title: 'My Life & Memories',
    subtitle: 'Milestones, travel memories, important dates, and people who matter.',
    subtypes: ['milestone', 'travel', 'birthday', 'person', 'memory'],
    placeholderBody: 'Tell the story behind this memory...',
  },
};

export function ModuleEntriesPage({ module }) {
  const cfg = MODULE_CONFIG[module];
  const [entries, setEntries] = useState([]);
  const [filterSubtype, setFilterSubtype] = useState('all');
  const [showForm, setShowForm] = useState(false);

  const [subtype, setSubtype] = useState(cfg.subtypes[0]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [mood, setMood] = useState('');
  const [tags, setTags] = useState('');
  const [rating, setRating] = useState(5);
  const [url, setUrl] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [vaultPin, setVaultPin] = useState('');
  const [photos, setPhotos] = useState([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const data = await api.listEntries(module);
    setEntries(data);
  }, [module]);

  useEffect(() => {
    setSubtype(cfg.subtypes[0]);
    setFilterSubtype('all');
    setShowForm(false);
    load();
  }, [module, cfg.subtypes, load]);

  async function handlePhotoSelect(e) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingPhoto(true);
    setError('');
    try {
      const uploaded = [];
      for (const file of files.slice(0, 4)) {
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error('Could not read selected image.'));
          reader.readAsDataURL(file);
        });
        const saved = await api.uploadPhoto({ dataUrl, originalName: file.name });
        uploaded.push(saved);
      }
      setPhotos((prev) => [...prev, ...uploaded].slice(0, 6));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    if (!title.trim()) return;
    setError('');
    try {
      const metadata = {};
      if (module === 'goals') metadata.progress = 0;
      if (module === 'entertainment') metadata.rating = Number(rating);
      if (module === 'vault' && url.trim()) metadata.url = url.trim();
      if (photos.length > 0) metadata.photos = photos;

      await api.createEntry({
        module,
        subtype,
        title: title.trim(),
        body: body.trim(),
        mood: mood.trim() || null,
        tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
        is_private: isPrivate,
        vaultPin: isPrivate ? vaultPin : undefined,
        metadata,
      });
      setTitle('');
      setBody('');
      setMood('');
      setTags('');
      setUrl('');
      setIsPrivate(false);
      setVaultPin('');
      setPhotos([]);
      setShowForm(false);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    await api.deleteEntry(id);
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }

  const visible =
    filterSubtype === 'all' ? entries : entries.filter((e) => e.subtype === filterSubtype);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{cfg.title}</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
            {cfg.subtitle}
          </p>
        </div>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-black"
          style={{ backgroundColor: 'var(--accent)' }}
        >
          <Plus className="h-4 w-4" />
          New Entry
        </button>
      </header>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilterSubtype('all')}
          className="rounded-full px-3 py-1 text-xs font-medium transition"
          style={
            filterSubtype === 'all'
              ? { backgroundColor: 'var(--accent)', color: '#111' }
              : { backgroundColor: 'var(--surface)', color: 'var(--muted)' }
          }
        >
          All ({entries.length})
        </button>
        {cfg.subtypes.map((st) => (
          <button
            key={st}
            onClick={() => setFilterSubtype(st)}
            className="rounded-full px-3 py-1 text-xs font-medium capitalize transition"
            style={
              filterSubtype === st
                ? { backgroundColor: 'var(--accent)', color: '#111' }
                : { backgroundColor: 'var(--surface)', color: 'var(--muted)' }
            }
          >
            {st.replace('_', ' ')}
          </button>
        ))}
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="space-y-3 rounded-2xl border p-5"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <select
              value={subtype}
              onChange={(e) => setSubtype(e.target.value)}
              className="rounded-xl border bg-transparent px-3 py-2 text-xs capitalize outline-none"
              style={{ borderColor: 'var(--border)' }}
            >
              {cfg.subtypes.map((st) => (
                <option key={st} value={st} className="bg-neutral-900 text-white">
                  {st.replace('_', ' ')}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title..."
              className="rounded-xl border bg-transparent px-3.5 py-2 text-sm outline-none sm:col-span-2"
              style={{ borderColor: 'var(--border)' }}
              required
            />
          </div>

          <textarea
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={cfg.placeholderBody}
            className={`w-full rounded-xl border bg-transparent p-3.5 text-sm outline-none ${
              module === 'words' || module === 'journal' ? 'font-serif-personal text-base' : ''
            }`}
            style={{ borderColor: 'var(--border)' }}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={mood}
              onChange={(e) => setMood(e.target.value)}
              placeholder="Mood (optional)"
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
            {module === 'entertainment' ? (
              <select
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                className="rounded-xl border bg-transparent px-3 py-2 text-xs outline-none"
                style={{ borderColor: 'var(--border)' }}
              >
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r} className="bg-neutral-900 text-white">
                    {r} Stars
                  </option>
                ))}
              </select>
            ) : module === 'vault' ? (
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Reference URL (optional)"
                className="rounded-xl border bg-transparent px-3 py-2 text-xs outline-none"
                style={{ borderColor: 'var(--border)' }}
              />
            ) : (
              <div className="flex items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs" style={{ color: 'var(--muted)' }}>
                  <input
                    type="checkbox"
                    checked={isPrivate}
                    onChange={(e) => setIsPrivate(e.target.checked)}
                    className="accent-amber-500"
                  />
                  <Lock className="h-3.5 w-3.5" />
                  Lock
                </label>
                {isPrivate && (
                  <input
                    type="password"
                    value={vaultPin}
                    onChange={(e) => setVaultPin(e.target.value)}
                    placeholder="Vault PIN"
                    className="w-full rounded-lg border bg-transparent px-2.5 py-1 text-xs outline-none"
                    style={{ borderColor: 'var(--border)' }}
                    required
                  />
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition hover:border-amber-500/50"
              style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
            >
              <ImagePlus className="h-3.5 w-3.5" />
              {uploadingPhoto ? 'Uploading...' : 'Attach photo'}
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoSelect}
                className="hidden"
                disabled={uploadingPhoto}
              />
            </label>
            {photos.map((p, idx) => (
              <div key={p.id || idx} className="relative h-12 w-12 overflow-hidden rounded-lg border" style={{ borderColor: 'var(--border)' }}>
                <img src={p.url} alt={p.name || 'Attachment'} className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                  className="absolute right-0.5 top-0.5 rounded-full bg-black/70 p-0.5 text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl px-4 py-2 text-xs"
              style={{ color: 'var(--muted)' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl px-5 py-2 text-xs font-semibold text-black"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              Save
            </button>
          </div>
        </form>
      )}

      {visible.length === 0 ? (
        <div
          className="rounded-2xl border p-10 text-center text-sm"
          style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
        >
          Nothing here yet. Click <strong>New Entry</strong> to add your first item.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visible.map((entry) => (
            <EntryCard
              key={entry.id}
              entry={entry}
              onDelete={handleDelete}
              onUpdated={(updated) =>
                setEntries((prev) => prev.map((x) => (x.id === updated.id ? updated : x)))
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
