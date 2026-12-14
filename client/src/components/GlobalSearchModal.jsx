import { useEffect, useState } from 'react';
import { Search, X, ArrowRight } from 'lucide-react';
import { api } from '../api';

export function GlobalSearchModal({ open, onClose, onNavigate }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ entries: [], tasks: [], habits: [] });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (!query.trim()) {
      setResults({ entries: [], tasks: [], habits: [] });
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await api.search(query);
        setResults(data);
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [query, open]);

  if (!open) return null;

  const total = results.entries.length + results.tasks.length + results.habits.length;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-20 backdrop-blur-sm">
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border shadow-2xl"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-3 border-b px-4 py-3.5" style={{ borderColor: 'var(--border)' }}>
          <Search className="h-4 w-4" style={{ color: 'var(--muted)' }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Search anything across your life (e.g., "shayari", "November 2025", "Tamasha")...'
            className="w-full bg-transparent text-sm outline-none"
            autoFocus
          />
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-white/10">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-4">
          {!query.trim() ? (
            <p className="py-8 text-center text-xs" style={{ color: 'var(--muted)' }}>
              Type a keyword, mood, tag, or month/year like <span className="font-medium">"December 2026"</span>.
            </p>
          ) : loading ? (
            <p className="py-8 text-center text-xs" style={{ color: 'var(--muted)' }}>Searching your universe...</p>
          ) : total === 0 ? (
            <p className="py-8 text-center text-xs" style={{ color: 'var(--muted)' }}>No matching items found.</p>
          ) : (
            <div className="space-y-4">
              {results.entries.length > 0 && (
                <div>
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                    Entries & Memories ({results.entries.length})
                  </div>
                  <div className="space-y-1.5">
                    {results.entries.map((entry) => (
                      <button
                        key={entry.id}
                        onClick={() => {
                          onNavigate(entry.module);
                          onClose();
                        }}
                        className="flex w-full items-center justify-between rounded-xl border p-3 text-left transition hover:border-amber-500/40"
                        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-2)' }}
                      >
                        <div className="min-w-0 pr-3">
                          <div className="flex items-center gap-2 text-[11px]" style={{ color: 'var(--accent)' }}>
                            <span className="capitalize">{entry.module}</span>
                            <span>·</span>
                            <span className="capitalize">{entry.subtype}</span>
                            <span>·</span>
                            <span style={{ color: 'var(--muted)' }}>
                              {new Date(entry.occurred_at).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="truncate text-sm font-medium">{entry.title}</div>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0" style={{ color: 'var(--muted)' }} />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.tasks.length > 0 && (
                <div>
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                    Tasks ({results.tasks.length})
                  </div>
                  <div className="space-y-1.5">
                    {results.tasks.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => {
                          onNavigate('dashboard');
                          onClose();
                        }}
                        className="flex w-full items-center justify-between rounded-xl border p-3 text-left text-sm"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <span className={t.completed ? 'line-through opacity-60' : ''}>{t.title}</span>
                        <span className="text-xs capitalize" style={{ color: 'var(--muted)' }}>{t.priority}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.habits.length > 0 && (
                <div>
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                    Habits ({results.habits.length})
                  </div>
                  <div className="space-y-1.5">
                    {results.habits.map((h) => (
                      <button
                        key={h.id}
                        onClick={() => {
                          onNavigate('habits');
                          onClose();
                        }}
                        className="flex w-full items-center justify-between rounded-xl border p-3 text-left text-sm"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <span>{h.title}</span>
                        <span className="text-xs" style={{ color: 'var(--accent)' }}>{h.streak}d streak</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
