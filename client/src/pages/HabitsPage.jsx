import { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Flame, Plus, Trash2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { api } from '../api';

export function HabitsPage() {
  const [habits, setHabits] = useState([]);
  const [title, setTitle] = useState('');
  const [routine, setRoutine] = useState('morning');

  async function load() {
    setHabits(await api.listHabits());
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    if (!title.trim()) return;
    await api.createHabit({ title: title.trim(), routine });
    setTitle('');
    load();
  }

  async function handleToggle(id) {
    await api.toggleHabit(id);
    load();
  }

  async function handleDelete(id) {
    await api.deleteHabit(id);
    load();
  }

  // Build last 7 days chart data
  const chartData = Array.from({ length: 7 }).map((_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - idx));
    const dateKey = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { weekday: 'short' });
    const count = habits.filter((h) => h.completedDates?.includes(dateKey)).length;
    return { day: label, completed: count };
  });

  const routines = ['morning', 'night', 'anytime'];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Habits & Routines</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
          Morning rituals, night wind-downs, streaks, and weekly consistency.
        </p>
      </header>

      <form
        onSubmit={handleAdd}
        className="flex flex-wrap gap-2 rounded-2xl border p-4"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a daily habit..."
          className="min-w-[200px] flex-1 rounded-xl border bg-transparent px-3.5 py-2 text-sm outline-none"
          style={{ borderColor: 'var(--border)' }}
        />
        <select
          value={routine}
          onChange={(e) => setRoutine(e.target.value)}
          className="rounded-xl border bg-transparent px-3 py-2 text-xs capitalize outline-none"
          style={{ borderColor: 'var(--border)' }}
        >
          {routines.map((r) => (
            <option key={r} value={r} className="bg-neutral-900 text-white">
              {r} routine
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-black"
          style={{ backgroundColor: 'var(--accent)' }}
        >
          <Plus className="h-4 w-4" />
          Add Habit
        </button>
      </form>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {routines.map((r) => {
            const list = habits.filter((h) => h.routine === r);
            if (list.length === 0) return null;
            return (
              <section
                key={r}
                className="rounded-2xl border p-5"
                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
              >
                <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
                  {r} Routine
                </h2>
                <div className="mt-3 space-y-2">
                  {list.map((h) => (
                    <div
                      key={h.id}
                      className="group flex items-center justify-between rounded-xl border px-3.5 py-2.5"
                      style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-2)' }}
                    >
                      <button
                        onClick={() => handleToggle(h.id)}
                        className="flex flex-1 items-center gap-3 text-left text-sm"
                      >
                        {h.completedToday ? (
                          <CheckCircle2 className="h-4 w-4 text-amber-400" />
                        ) : (
                          <Circle className="h-4 w-4" style={{ color: 'var(--muted)' }} />
                        )}
                        <span>{h.title}</span>
                      </button>
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1 text-xs font-medium" style={{ color: 'var(--accent)' }}>
                          <Flame className="h-3.5 w-3.5" />
                          {h.streak}d
                        </span>
                        <button
                          onClick={() => handleDelete(h.id)}
                          className="opacity-0 group-hover:opacity-100 rounded p-1 hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        <section
          className="rounded-2xl border p-5"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <h2 className="text-sm font-semibold">7-Day Consistency</h2>
          <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
            Habits completed per day
          </p>
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="day" stroke="#9a9389" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} stroke="#9a9389" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#191816',
                    border: '1px solid #2c2925',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="completed" fill="#e2a856" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
