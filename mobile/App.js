import { useEffect, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  StyleSheet,
  Platform,
  StatusBar as RNStatusBar,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { DARK_THEME, LIGHT_THEME } from './src/theme';
import { mobileApi } from './src/api';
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

export default function App() {
  const [dark, setDark] = useState(true);
  const theme = dark ? DARK_THEME : LIGHT_THEME;

  const [activeScreen, setActiveScreen] = useState('dashboard');
  const [dashboardData, setDashboardData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [captureOpen, setCaptureOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [connError, setConnError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  async function loadDashboard() {
    setRefreshing(true);
    setConnError('');
    try {
      setDashboardData(await mobileApi.dashboard());
    } catch (err) {
      setConnError(err.message);
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, [refreshKey]);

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
            <Text style={{ color: theme.muted, fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginBottom: 12 }}>
              ALL SECTIONS
            </Text>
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
  drawerItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: 1 },
});
