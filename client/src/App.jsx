import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Target,
  BookOpen,
  Feather,
  Film,
  Brain,
  Heart,
  Flame,
  Clock,
  History,
  Bot,
  Shield,
  Search,
  Plus,
  Sun,
  Moon,
  Menu,
  X,
  Lock,
} from 'lucide-react';
import { api } from './api';
import { DashboardPage } from './pages/DashboardPage';
import { ModuleEntriesPage } from './pages/ModuleEntriesPage';
import { HabitsPage } from './pages/HabitsPage';
import { TimelinePage, OnThisDayPage, AssistantPage, PrivacyExportPage } from './pages/SpecialViews';
import { QuickCaptureModal } from './components/QuickCaptureModal';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { DivshiFloatingButton } from './components/DivshiFloatingButton';

const NAV_SECTIONS = [
  { id: 'dashboard', label: '01. My Day', icon: LayoutDashboard },
  { id: 'goals', label: '02. Goals & Dreams', icon: Target },
  { id: 'journal', label: '03. My Journal', icon: BookOpen },
  { id: 'words', label: '04. My Words', icon: Feather },
  { id: 'entertainment', label: '05. Entertainment', icon: Film },
  { id: 'vault', label: '06. Knowledge Vault', icon: Brain },
  { id: 'memories', label: '07. Life & Memories', icon: Heart },
  { id: 'habits', label: '08. Habits & Routines', icon: Flame },
];

const SPECIAL_VIEWS = [
  { id: 'timeline', label: 'Life Timeline', icon: Clock },
  { id: 'on-this-day', label: 'On This Day', icon: History },
  { id: 'assistant', label: 'Divshi AI', icon: Bot },
  { id: 'privacy', label: 'Privacy & Backup', icon: Shield },
];

function LoginScreen({ onLogin, onSetup }) {
  const [mode, setMode] = useState('login');
  const [passcode, setPasscode] = useState('');
  const [name, setName] = useState('Alok');
  const [spaceName, setSpaceName] = useState('Alkaar');
  const [tagline, setTagline] = useState('Your private digital universe.');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await onLogin(passcode);
      } else {
        await onSetup({ passcode, name, spaceName, tagline });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border p-8" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
        <div className="text-center mb-8">
          <img src="/logo.png" alt="Alkaar" className="mx-auto h-36 w-36 rounded-2xl object-cover" />
        </div>

        {mode === 'login' ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted)' }}>Passcode</label>
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter your passcode"
                className="w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
                style={{ borderColor: 'var(--border)' }}
                autoFocus
                required
              />
            </div>
            {error && <p className="text-xs text-red-400 text-center">{error}</p>}
            <button
              type="submit"
              disabled={loading || !passcode.trim()}
              className="w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-black transition hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              {loading ? 'Unlocking...' : 'Unlock Alkaar'}
            </button>
            <p className="text-xs text-center" style={{ color: 'var(--muted)' }}>
              First time? <button type="button" onClick={() => { setMode('setup'); setError(''); }} className="underline hover:text-amber-400">Set up your space</button>
            </p>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted)' }}>Your Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alok"
                className="w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
                style={{ borderColor: 'var(--border)' }}
                autoFocus
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted)' }}>Space Name</label>
              <input
                type="text"
                value={spaceName}
                onChange={(e) => setSpaceName(e.target.value)}
                placeholder="Alkaar"
                className="w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
                style={{ borderColor: 'var(--border)' }}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted)' }}>Tagline</label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Your private digital universe."
                className="w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
                style={{ borderColor: 'var(--border)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted)' }}>Passcode (min 4 chars)</label>
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Create a passcode"
                className="w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
                style={{ borderColor: 'var(--border)' }}
                minLength={4}
                required
              />
            </div>
            {error && <p className="text-xs text-red-400 text-center">{error}</p>}
            <button
              type="submit"
              disabled={loading || !passcode.trim() || passcode.length < 4 || !name.trim() || !spaceName.trim()}
              className="w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-black transition hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              {loading ? 'Creating...' : 'Create Alkaar Space'}
            </button>
            <p className="text-xs text-center" style={{ color: 'var(--muted)' }}>
              Already have an account? <button type="button" onClick={() => { setMode('login'); setError(''); }} className="underline hover:text-amber-400">Sign in</button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activePage, setActivePage] = useState('dashboard');
  const [dashboardData, setDashboardData] = useState(null);
  const [captureOpen, setCaptureOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dark, setDark] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  async function checkAuth() {
    if (!api.isAuthenticated()) {
      setCheckingAuth(false);
      return;
    }
    try {
      await api.me();
      setAuthenticated(true);
    } catch {
      api.clearToken();
      setAuthenticated(false);
    } finally {
      setCheckingAuth(false);
    }
  }

  async function handleLogin(passcode) {
    const { token } = await api.login(passcode);
    api.setToken(token);
    setAuthenticated(true);
  }

  async function handleSetup(data) {
    const { token } = await api.setup(data);
    api.setToken(token);
    setAuthenticated(true);
  }

  async function handleLogout() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore speech synthesis errors
      }
    }
    api.clearToken();
    setAuthenticated(false);
    setDashboardData(null);
    setCaptureOpen(false);
    setSearchOpen(false);
    setSidebarOpen(false);
  }

  useEffect(() => {
    if (!authenticated) return undefined;

    function lockOnLeave() {
      handleLogout();
    }

    function handleVisibilityChange() {
      if (document.hidden) {
        lockOnLeave();
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', lockOnLeave);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', lockOnLeave);
    };
  }, [authenticated]);

  async function loadDashboard() {
    try {
      const data = await api.dashboard();
      setDashboardData(data);
    } catch {
      // Ignore dashboard load errors
    }
  }

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (authenticated) loadDashboard();
  }, [authenticated, refreshKey]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  useEffect(() => {
    function onKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((s) => !s);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setCaptureOpen((s) => !s);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  function triggerRefresh() {
    setRefreshKey((k) => k + 1);
  }

  function renderContent() {
    if (activePage === 'dashboard') {
      return <DashboardPage data={dashboardData} onRefresh={triggerRefresh} onNavigate={setActivePage} />;
    }
    if (['goals', 'journal', 'words', 'entertainment', 'vault', 'memories'].includes(activePage)) {
      return <ModuleEntriesPage key={`${activePage}-${refreshKey}`} module={activePage} />;
    }
    if (activePage === 'habits') return <HabitsPage key={refreshKey} />;
    if (activePage === 'timeline') return <TimelinePage key={refreshKey} />;
    if (activePage === 'on-this-day') return <OnThisDayPage key={refreshKey} />;
    if (activePage === 'assistant') return <AssistantPage />;
    if (activePage === 'privacy') return <PrivacyExportPage />;
    return null;
  }

  if (checkingAuth) {
    return (
      <div className="brand-splash" role="status" aria-label="Loading Alkaar">
        <img src="/logo.png" alt="" className="brand-splash-logo" />
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/15 border-t-amber-400" aria-hidden="true" />
      </div>
    );
  }

  if (!authenticated) {
    return <LoginScreen onLogin={handleLogin} onSetup={handleSetup} />;
  }

  return (
    <div className="flex min-h-screen">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r p-4 transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center justify-between px-2 py-2">
          <div>
            <div className="text-base font-semibold tracking-tight" style={{ color: 'var(--accent)' }}>
              Alkaar
            </div>
            <div className="text-[11px]" style={{ color: 'var(--muted)' }}>
              A Place of Mine
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="rounded-lg p-1 lg:hidden">
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="mt-5 flex-1 space-y-6 overflow-y-auto">
          <div>
            <div className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-widest" style={{ color: 'var(--muted)' }}>
              Your Space
            </div>
            <div className="space-y-1">
              {NAV_SECTIONS.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActivePage(item.id);
                      setSidebarOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition"
                    style={
                      active
                        ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }
                        : { color: 'var(--text)' }
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-widest" style={{ color: 'var(--muted)' }}>
              Explore & Protect
            </div>
            <div className="space-y-1">
              {SPECIAL_VIEWS.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActivePage(item.id);
                      setSidebarOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition"
                    style={
                      active
                        ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }
                        : { color: 'var(--text)' }
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-auto pt-6 border-t" style={{ borderColor: 'var(--border)' }}>
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition hover:bg-red-500/10 hover:text-red-400"
              style={{ color: 'var(--muted)' }}
            >
              <Lock className="h-4 w-4 shrink-0" />
              Lock & Exit
            </button>
          </div>
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Top Bar */}
        <header
          className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b px-4 py-3 backdrop-blur-md sm:px-6"
          style={{ borderColor: 'var(--border)', backgroundColor: 'color-mix(in srgb, var(--bg) 85%, transparent)' }}
        >
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border p-2 lg:hidden"
              style={{ borderColor: 'var(--border)' }}
            >
              <Menu className="h-4 w-4" />
            </button>
            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs transition hover:border-amber-500/40 sm:w-72"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)', color: 'var(--muted)' }}
            >
              <Search className="h-3.5 w-3.5" />
              <span className="flex-1 text-left">Search your life...</span>
              <kbd className="hidden rounded border px-1.5 py-0.5 text-[10px] sm:inline" style={{ borderColor: 'var(--border)' }}>
                Ctrl+K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCaptureOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-black transition hover:opacity-90"
              style={{ backgroundColor: 'var(--accent)' }}
              title="Quick Capture (Ctrl+J)"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Quick Capture</span>
            </button>

            <button
              onClick={() => setDark((d) => !d)}
              className="rounded-xl border p-2 transition hover:border-amber-500/40"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
              title="Toggle theme"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">{renderContent()}</main>
      </div>

      <QuickCaptureModal
        open={captureOpen}
        onClose={() => setCaptureOpen(false)}
        onSaved={triggerRefresh}
      />

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={setActivePage}
      />

      <DivshiFloatingButton
        onNavigate={setActivePage}
        onRefresh={triggerRefresh}
      />
    </div>
  );
}