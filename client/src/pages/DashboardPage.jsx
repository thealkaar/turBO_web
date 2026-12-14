import { useState } from 'react';
import { CheckCircle2, Circle, Flame, Plus, Sparkles, History, ArrowUpRight, Trash2 } from 'lucide-react';
import { api } from '../api';

export function DashboardPage({ data, onRefresh, onNavigate }) {
  const [newTask, setNewTask] = useState('');
  const [reflection, setReflection] = useState('');
  const [savedReflection, setSavedReflection] = useState(false);

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const tasks = data?.tasks || [];
  const habits = data?.habits || [];
  const goals = data?.goals || [];
  const onThisDay = data?.onThisDay || [];
  const recentWords = data?.recentWords || [];

  const completedTasks = tasks.filter((t) => t.completed).length;
  const completedHabits = habits.filter((h) => h.completedToday).length;

  async function handleAddTask(e) {
    e.preventDefault();
    if (!newTask.trim()) return;
    await api.createTask({ title: newTask.trim() });
    setNewTask('');
    onRefresh();
  }

  async function handleToggleTask(task) {
    await api.updateTask(task.id, { completed: !task.completed });
    onRefresh();
  }

  async function handleDeleteTask(id) {
    await api.deleteTask(id);
    onRefresh();
  }

  async function handleToggleHabit(habit) {
    await api.toggleHabit(habit.id);
    onRefresh();
  }

  async function handleSaveReflection(e) {
    e.preventDefault();
    if (!reflection.trim()) return;
    await api.createEntry({
      module: 'journal',
      subtype: 'daily',
      title: `Daily Reflection — ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`,
      body: reflection.trim(),
      mood: 'reflective',
      tags: ['daily-reflection'],
    });
    setReflection('');
    setSavedReflection(true);
    setTimeout(() => setSavedReflection(false), 2500);
    onRefresh();
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
            {todayFormatted}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            Welcome back to your space.
          </h1>
        </div>
        <div className="flex gap-3 text-xs">
          <div className="rounded-xl border px-3.5 py-2" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}>
            <span style={{ color: 'var(--muted)' }}>Tasks: </span>
            <span className="font-semibold">{completedTasks}/{tasks.length}</span>
          </div>
          <div className="rounded-xl border px-3.5 py-2" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}>
            <span style={{ color: 'var(--muted)' }}>Habits: </span>
            <span className="font-semibold">{completedHabits}/{habits.length}</span>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Daily Tasks */}
        <section
          className="rounded-2xl border p-5 lg:col-span-2"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Today&apos;s Tasks</h2>
            <span className="text-xs" style={{ color: 'var(--muted)' }}>
              {tasks.length - completedTasks} remaining
            </span>
          </div>

          <form onSubmit={handleAddTask} className="mt-3 flex gap-2">
            <input
              type="text"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              placeholder="Add a task for today..."
              className="w-full rounded-xl border bg-transparent px-3.5 py-2 text-sm outline-none focus:border-amber-500"
              style={{ borderColor: 'var(--border)' }}
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-semibold text-black"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </form>

          <div className="mt-4 space-y-2">
            {tasks.length === 0 ? (
              <p className="py-4 text-center text-xs" style={{ color: 'var(--muted)' }}>
                No tasks yet. Add one above.
              </p>
            ) : (
              tasks.map((task) => (
                <div
                  key={task.id}
                  className="group flex items-center justify-between rounded-xl border px-3.5 py-2.5 transition"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-2)' }}
                >
                  <button
                    onClick={() => handleToggleTask(task)}
                    className="flex flex-1 items-center gap-3 text-left text-sm"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-400" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0" style={{ color: 'var(--muted)' }} />
                    )}
                    <span className={task.completed ? 'line-through opacity-55' : ''}>{task.title}</span>
                  </button>
                  <button
                    onClick={() => handleDeleteTask(task.id)}
                    className="opacity-0 group-hover:opacity-100 rounded p-1 hover:text-red-400"
                    title="Delete task"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Daily Habits */}
        <section
          className="rounded-2xl border p-5"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Daily Habits</h2>
            <button
              onClick={() => onNavigate('habits')}
              className="inline-flex items-center gap-1 text-xs hover:underline"
              style={{ color: 'var(--accent)' }}
            >
              All <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>
          <div className="mt-4 space-y-2.5">
            {habits.map((h) => (
              <button
                key={h.id}
                onClick={() => handleToggleHabit(h)}
                className="flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-2)' }}
              >
                <div className="flex items-center gap-2.5 text-sm">
                  {h.completedToday ? (
                    <CheckCircle2 className="h-4 w-4 text-amber-400" />
                  ) : (
                    <Circle className="h-4 w-4" style={{ color: 'var(--muted)' }} />
                  )}
                  <span className={h.completedToday ? 'opacity-70' : ''}>{h.title}</span>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium" style={{ color: 'var(--accent)' }}>
                  <Flame className="h-3.5 w-3.5" />
                  {h.streak}
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Second Row: Daily Reflection, Goals, On This Day */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <section
          className="rounded-2xl border p-5"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4" style={{ color: 'var(--accent)' }} />
            <h2 className="text-sm font-semibold">Quick Daily Reflection</h2>
          </div>
          <form onSubmit={handleSaveReflection} className="mt-3 space-y-3">
            <textarea
              rows={4}
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              placeholder="How did today feel? What's on your mind?"
              className="font-serif-personal w-full rounded-xl border bg-transparent p-3 text-[15px] outline-none focus:border-amber-500"
              style={{ borderColor: 'var(--border)' }}
            />
            <div className="flex items-center justify-between">
              <span className="text-xs text-emerald-400">
                {savedReflection ? 'Saved to Journal!' : ''}
              </span>
              <button
                type="submit"
                className="rounded-xl px-4 py-1.5 text-xs font-semibold text-black"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                Save Reflection
              </button>
            </div>
          </form>
        </section>

        <section
          className="rounded-2xl border p-5"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Active Goals</h2>
            <button
              onClick={() => onNavigate('goals')}
              className="inline-flex items-center gap-1 text-xs hover:underline"
              style={{ color: 'var(--accent)' }}
            >
              Manage <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {goals.map((g) => (
              <div key={g.id} className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="truncate pr-2">{g.title}</span>
                  <span style={{ color: 'var(--accent)' }}>{g.metadata?.progress ?? 0}%</span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${g.metadata?.progress ?? 0}%`, backgroundColor: 'var(--accent)' }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section
          className="rounded-2xl border p-5"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              <h2 className="text-sm font-semibold">On This Day</h2>
            </div>
            <button
              onClick={() => onNavigate('on-this-day')}
              className="inline-flex items-center gap-1 text-xs hover:underline"
              style={{ color: 'var(--accent)' }}
            >
              View all <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {onThisDay.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--muted)' }}>
                No past-year entries on this exact date yet.
              </p>
            ) : (
              onThisDay.slice(0, 2).map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border p-3"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-2)' }}
                >
                  <div className="text-[11px] font-medium" style={{ color: 'var(--accent)' }}>
                    {new Date(item.occurred_at).getFullYear()} · {item.module}
                  </div>
                  <div className="mt-0.5 text-sm font-medium">{item.title}</div>
                  <p className="mt-1 line-clamp-2 text-xs" style={{ color: 'var(--muted)' }}>
                    {item.body}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Recent Words */}
      {recentWords.length > 0 && (
        <section
          className="rounded-2xl border p-5"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">From My Words</h2>
            <button
              onClick={() => onNavigate('words')}
              className="inline-flex items-center gap-1 text-xs hover:underline"
              style={{ color: 'var(--accent)' }}
            >
              Open My Words <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {recentWords.map((w) => (
              <div
                key={w.id}
                className="rounded-xl border p-4"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-2)' }}
              >
                <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
                  {w.subtype}
                </div>
                <div className="mt-1 text-sm font-semibold">{w.title}</div>
                <p className="font-serif-personal mt-2 line-clamp-4 whitespace-pre-line text-sm opacity-85">
                  {w.body}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
