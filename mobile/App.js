import { useEffect, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
  StyleSheet,
  Platform,
  StatusBar as RNStatusBar,
  KeyboardAvoidingView,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { DARK_THEME, LIGHT_THEME } from './src/theme';
import { mobileApi, updateWidgetData } from './src/api';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { HabitsScreen } from './src/screens/HabitsScreen';
import { ModuleEntriesScreen } from './src/screens/ModuleEntriesScreen';
import { TimelineScreen, OnThisDayScreen, AssistantScreen, SettingsScreen } from './src/screens/SpecialScreens';
import { QuickCaptureModal } from './src/components/QuickCaptureModal';
import { GlobalSearchModal } from './src/components/GlobalSearchModal';

const TABS = [
  { id: 'dashboard', label: 'My Day', icon: 'sunny-outline' },
  { id: 'words', label: 'My Words', icon: 'create-outline' },
  { id: 'journal', label: 'Journal', icon: 'book-outline' },
  { id: 'habits', label: 'Habits', icon: 'flame-outline' },
  { id: 'more', label: 'More', icon: 'grid-outline' },
];

const MORE_ITEMS = [
  { id: 'goals', label: '02. Goals & Dreams', icon: 'flag-outline' },
  { id: 'entertainment', label: '05. Entertainment Library', icon: 'film-outline' },
  { id: 'vault', label: '06. Knowledge Vault', icon: 'bulb-outline' },
  { id: 'memories', label: '07. Life & Memories', icon: 'heart-outline' },
  { id: 'timeline', label: 'Life Timeline', icon: 'time-outline' },
  { id: 'on-this-day', label: 'On This Day', icon: 'calendar-outline' },
  { id: 'assistant', label: 'Personal AI Assistant', icon: 'sparkles-outline' },
  { id: 'settings', label: 'Server & Vault Settings', icon: 'shield-checkmark-outline' },
];

function LoginScreen({ theme, onLogin, onSetup }) {
  const [mode, setMode] = useState('login');
  const [passcode, setPasscode] = useState('');
  const [name, setName] = useState('Alok');
  const [spaceName, setSpaceName] = useState('Alkaar');
  const [tagline, setTagline] = useState('Your private digital universe.');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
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

  const loginCardStyle = {
    ...styles.loginCard,
    backgroundColor: theme.surface,
    borderColor: theme.border,
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.loginContainer}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      <View style={loginCardStyle}>
        <View style={styles.loginHeader}>
          <Text style={[styles.loginTitle, { color: theme.accent }]}>Alkaar</Text>
          <Text style={[styles.loginSubtitle, { color: theme.muted }]}>Ek Sachha Saathi</Text>
        </View>

        {mode === 'login' ? (
          <View style={styles.form}>
            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.muted }]}>Passcode</Text>
              <TextInput
                value={passcode}
                onChangeText={setPasscode}
                placeholder="Enter your passcode"
                placeholderTextColor={theme.muted}
                secureTextEntry
                style={[styles.input, { color: theme.text, borderColor: theme.border }]}
                autoFocus
              />
            </View>
            {error ? <Text style={[styles.error, { color: theme.danger }]}>{error}</Text> : null}
            <TouchableOpacity onPress={handleSubmit} disabled={loading || !passcode.trim()} style={[styles.submitBtn, { backgroundColor: theme.accent, opacity: loading || !passcode.trim() ? 0.6 : 1 }]}>
              <Text style={styles.submitBtnText}>{loading ? 'Unlocking...' : 'Unlock Alkaar'}</Text>
            </TouchableOpacity>
            <Text style={{ color: theme.muted, fontSize: 13, textAlign: 'center', marginTop: 16 }}>
              First time? <Text onPress={() => { setMode('setup'); setError(''); }} style={{ color: theme.accent, fontWeight: '600', textDecorationLine: 'underline' }}>Set up your space</Text>
            </Text>
          </View>
        ) : (
          <View style={styles.form}>
            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.muted }]}>Your Name</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Alok"
                placeholderTextColor={theme.muted}
                style={[styles.input, { color: theme.text, borderColor: theme.border }]}
                autoFocus
              />
            </View>
            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.muted }]}>Space Name</Text>
              <TextInput
                value={spaceName}
                onChangeText={setSpaceName}
                placeholder="Alkaar"
                placeholderTextColor={theme.muted}
                style={[styles.input, { color: theme.text, borderColor: theme.border }]}
              />
            </View>
            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.muted }]}>Tagline</Text>
              <TextInput
                value={tagline}
                onChangeText={setTagline}
                placeholder="Your private digital universe."
                placeholderTextColor={theme.muted}
                style={[styles.input, { color: theme.text, borderColor: theme.border }]}
              />
            </View>
            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.muted }]}>Passcode (min 4 chars)</Text>
              <TextInput
                value={passcode}
                onChangeText={setPasscode}
                placeholder="Create a passcode"
                placeholderTextColor={theme.muted}
                secureTextEntry
                style={[styles.input, { color: theme.text, borderColor: theme.border }]}
              />
            </View>
            {error ? <Text style={[styles.error, { color: theme.danger }]}>{error}</Text> : null}
            <TouchableOpacity onPress={handleSubmit} disabled={loading || !passcode.trim() || passcode.length < 4 || !name.trim() || !spaceName.trim()} style={[styles.submitBtn, { backgroundColor: theme.accent, opacity: loading || !passcode.trim() || passcode.length < 4 || !name.trim() || !spaceName.trim() ? 0.6 : 1 }]}>
              <Text style={styles.submitBtnText}>{loading ? 'Creating...' : 'Create Alkaar Space'}</Text>
            </TouchableOpacity>
            <Text style={{ color: theme.muted, fontSize: 13, textAlign: 'center', marginTop: 16 }}>
              Already have an account? <Text onPress={() => { setMode('login'); setError(''); }} style={{ color: theme.accent, fontWeight: '600', textDecorationLine: 'underline' }}>Sign in</Text>
            </Text>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

export default function App() {
  const [dark, setDark] = useState(true);
  const theme = dark ? DARK_THEME : LIGHT_THEME;

  const [authenticated, setAuthenticated] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [activeScreen, setActiveScreen] = useState('dashboard');
  const [dashboardData, setDashboardData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [captureOpen, setCaptureOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [connError, setConnError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  async function checkAuth() {
    if (!(await mobileApi.isAuthenticated())) {
      setCheckingAuth(false);
      return;
    }
    try {
      await mobileApi.me();
      setAuthenticated(true);
    } catch {
      await mobileApi.clearToken();
      setAuthenticated(false);
    } finally {
      setCheckingAuth(false);
    }
  }

  async function handleLogin(passcode) {
    const { token } = await mobileApi.login(passcode);
    await mobileApi.setToken(token);
    setAuthenticated(true);
  }

  async function handleSetup(data) {
    const { token } = await mobileApi.setup(data);
    await mobileApi.setToken(token);
    setAuthenticated(true);
  }

  async function handleLogout() {
    await mobileApi.clearToken();
    setAuthenticated(false);
    setDashboardData(null);
  }

  async function loadDashboard() {
    setRefreshing(true);
    setConnError('');
    try {
      const data = await mobileApi.dashboard();
      setDashboardData(data);
      if (data && Platform.OS === 'android') {
        const tasksCount = data.tasks?.filter(t => !t.completed).length || 0;
        const habitsCount = data.habits?.length || 0;
        const streakCount = data.habits?.reduce((max, h) => Math.max(max, h.streak || 0), 0) || 0;
        updateWidgetData(tasksCount, habitsCount, streakCount);
      }
    } catch (err) {
      setConnError(err.message);
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (authenticated) loadDashboard();
  }, [authenticated, refreshKey]);

  function refreshAll() {
    setRefreshKey((k) => k + 1);
  }

  function renderScreen() {
    if (activeScreen === 'dashboard') {
      return (
        <DashboardScreen
          data={dashboardData}
          theme={theme}
          refreshing={refreshing}
          onRefresh={refreshAll}
          onNavigate={setActiveScreen}
        />
      );
    }
    if (['goals', 'journal', 'words', 'entertainment', 'vault', 'memories'].includes(activeScreen)) {
      return <ModuleEntriesScreen key={`${activeScreen}-${refreshKey}`} module={activeScreen} theme={theme} />;
    }
    if (activeScreen === 'habits') return <HabitsScreen key={refreshKey} theme={theme} />;
    if (activeScreen === 'timeline') return <TimelineScreen key={refreshKey} theme={theme} />;
    if (activeScreen === 'on-this-day') return <OnThisDayScreen key={refreshKey} theme={theme} />;
    if (activeScreen === 'assistant') return <AssistantScreen theme={theme} />;
    if (activeScreen === 'settings') return <SettingsScreen theme={theme} onServerChanged={refreshAll} />;
    return null;
  }

  if (checkingAuth) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <View style={styles.loadingContent}>
          <Ionicons name="refresh" size={28} color={theme.accent} spin />
          <Text style={{ color: theme.muted, marginTop: 12, fontSize: 14 }}>Loading Alkaar...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!authenticated) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
        <LoginScreen theme={theme} onLogin={handleLogin} onSetup={handleSetup} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[
        styles.safe,
        {
          backgroundColor: theme.bg,
          paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight : 0,
        },
      ]}
    >
      <StatusBar style={dark ? 'light' : 'dark'} />

      {/* Top Bar */}
      <View style={[styles.topBar, { borderBottomColor: theme.border, backgroundColor: theme.surface }]}>
        <TouchableOpacity onPress={() => setActiveScreen('dashboard')}>
          <Text style={[styles.brand, { color: theme.accent }]}>Alkaar</Text>
        </TouchableOpacity>

        <View style={styles.topActions}>
          <TouchableOpacity
            onPress={() => setSearchOpen(true)}
            style={[styles.iconBtn, { borderColor: theme.border, backgroundColor: theme.surface2 }]}
          >
            <Ionicons name="search" size={18} color={theme.text} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setCaptureOpen(true)}
            style={[styles.captureBtn, { backgroundColor: theme.accent }]}
          >
            <Ionicons name="add" size={18} color="#111" />
            <Text style={{ color: '#111', fontSize: 12, fontWeight: '700' }}>Capture</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setDark((d) => !d)}
            style={[styles.iconBtn, { borderColor: theme.border, backgroundColor: theme.surface2 }]}
          >
            <Ionicons name={dark ? 'sunny-outline' : 'moon-outline'} size={18} color={theme.text} />
          </TouchableOpacity>
        </View>
      </View>

      {connError ? (
        <TouchableOpacity
          onPress={() => setActiveScreen('settings')}
          style={[styles.banner, { backgroundColor: theme.accentSoft, borderBottomColor: theme.border }]}
        >
          <Text style={{ color: theme.accent, fontSize: 12 }}>
            Cannot reach server ({connError}). Tap to configure Server URL.
          </Text>
        </TouchableOpacity>
      ) : null}

      {/* Main Content */}
      <View style={{ flex: 1 }}>{renderScreen()}</View>

      {/* Bottom Tab Bar */}
      <View style={[styles.tabBar, { borderTopColor: theme.border, backgroundColor: theme.surface }]}>
        {TABS.map((tab) => {
          const isActive = tab.id === activeScreen || (tab.id === 'more' && !['dashboard', 'words', 'journal', 'habits'].includes(activeScreen));
          return (
            <TouchableOpacity
              key={tab.id}
              onPress={() => {
                if (tab.id === 'more') setMoreOpen(true);
                else setActiveScreen(tab.id);
              }}
              style={styles.tabItem}
            >
              <Ionicons name={tab.icon} size={20} color={isActive ? theme.accent : theme.muted} />
              <Text style={{ color: isActive ? theme.accent : theme.muted, fontSize: 10, fontWeight: '600', marginTop: 2 }}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* More Sections Drawer */}
      <Modal visible={moreOpen} animationType="slide" transparent onRequestClose={() => setMoreOpen(false)}>
        <TouchableOpacity style={styles.drawerBackdrop} activeOpacity={1} onPress={() => setMoreOpen(false)}>
          <View style={[styles.drawerSheet, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.drawerHeader}>
              <Text style={{ color: theme.muted, fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginBottom: 12 }}>
                ALL SECTIONS
              </Text>
              <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
                <Ionicons name="lock-closed-outline" size={18} color={theme.danger} />
                <Text style={{ color: theme.danger, fontSize: 15, fontWeight: '500', marginLeft: 8 }}>Lock & Exit</Text>
              </TouchableOpacity>
            </View>
            <ScrollView>
              {MORE_ITEMS.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => {
                    setActiveScreen(item.id);
                    setMoreOpen(false);
                  }}
                  style={[styles.drawerItem, { borderBottomColor: theme.border }]}
                >
                  <Ionicons name={item.icon} size={18} color={theme.accent} />
                  <Text style={{ color: theme.text, fontSize: 15, fontWeight: '500' }}>{item.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      <QuickCaptureModal
        visible={captureOpen}
        theme={theme}
        onClose={() => setCaptureOpen(false)}
        onSaved={refreshAll}
      />

      <GlobalSearchModal
        visible={searchOpen}
        theme={theme}
        onClose={() => setSearchOpen(false)}
        onNavigate={setActiveScreen}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingContent: { alignItems: 'center' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  brand: { fontSize: 19, fontWeight: '700', letterSpacing: -0.3 },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: { borderRadius: 10, borderWidth: 1, padding: 7 },
  captureBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 7 },
  banner: { paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1 },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingVertical: 8,
    paddingBottom: Platform.OS === 'ios' ? 20 : 10,
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  drawerBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  drawerSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, padding: 20, maxHeight: '70%' },
  drawerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  drawerItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: 1 },
  loginContainer: { flex: 1, justifyContent: 'center', padding: 20 },
  loginCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 28,
    width: '100%',
  },
  loginHeader: { alignItems: 'center', marginBottom: 28 },
  loginTitle: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5 },
  loginSubtitle: { fontSize: 14, marginTop: 4 },
  form: { gap: 16 },
  field: { gap: 6 },
  label: { fontSize: 12, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  error: { fontSize: 13, textAlign: 'center', marginTop: 4 },
  submitBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  submitBtnText: { color: '#111', fontWeight: '700', fontSize: 14 },
});