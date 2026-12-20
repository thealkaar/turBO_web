import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { mobileApi, getServerUrl, setServerUrl } from '../api';
import { EntryCard } from '../components/EntryCard';

export function TimelineScreen({ theme }) {
  const [items, setItems] = useState([]);
  useEffect(() => {
    mobileApi.timeline().then(setItems);
  }, []);

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.container}>
      <Text style={[styles.heading, { color: theme.text }]}>Life Timeline</Text>
      <Text style={[styles.sub, { color: theme.muted }]}>Everything in your life, chronologically.</Text>
      {items.map((item) => (
        <EntryCard key={item.id} entry={item} theme={theme} />
      ))}
    </ScrollView>
  );
}

export function OnThisDayScreen({ theme }) {
  const [items, setItems] = useState([]);
  useEffect(() => {
    mobileApi.onThisDay().then(setItems);
  }, []);

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.container}>
      <Text style={[styles.heading, { color: theme.text }]}>On This Day</Text>
      <Text style={[styles.sub, { color: theme.muted }]}>Memories from this date in previous years.</Text>
      {items.length === 0 ? (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={{ color: theme.muted, fontSize: 13 }}>No past-year entries for today&apos;s date yet.</Text>
        </View>
      ) : (
        items.map((item) => <EntryCard key={item.id} entry={item} theme={theme} />)
      )}
    </ScrollView>
  );
}

export function AssistantScreen({ theme }) {
  const [question, setQuestion] = useState('');
  const [modeLabel, setModeLabel] = useState('Divshi');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: "Hey! I'm Divshi, your personal AI companion inside Alkaar. Ask me about your goals, shayaris, movies, habits, or memories.",
    },
  ]);
  const [loading, setLoading] = useState(false);

  async function ask(preset) {
    const q = (preset ?? question).trim();
    if (!q) return;
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setQuestion('');
    setLoading(true);
    try {
      const res = await mobileApi.askAi(q);
      if (res.mode === 'llm-rag') setModeLabel('LLM RAG');
      else setModeLabel('Archive Search');
      setMessages((prev) => [...prev, { role: 'assistant', text: res.answer }]);
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'assistant', text: err.message }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <View style={styles.assistantHeaderRow}>
        <Text style={[styles.heading, { color: theme.text }]}>Divshi AI</Text>
        <View style={[styles.modeBadge, { backgroundColor: theme.accentSoft }]}>
          <Text style={{ color: theme.accent, fontSize: 11, fontWeight: '600' }}>{modeLabel}</Text>
        </View>
      </View>
      <Text style={[styles.sub, { color: theme.muted }]}>Grounded in your private Alkaar archive.</Text>

      <ScrollView
        style={[styles.chatBox, { backgroundColor: theme.surface, borderColor: theme.border }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        {messages.map((m, i) => (
          <View
            key={i}
            style={[
              styles.bubble,
              m.role === 'user'
                ? { alignSelf: 'flex-end', backgroundColor: theme.accent }
                : { alignSelf: 'flex-start', backgroundColor: theme.surface2 },
            ]}
          >
            <Text style={{ color: m.role === 'user' ? '#111' : theme.text, fontSize: 13.5, lineHeight: 20 }}>
              {m.text}
            </Text>
          </View>
        ))}
        {loading ? <Text style={{ color: theme.muted, fontSize: 12 }}>Divshi is searching...</Text> : null}
      </ScrollView>

      <View style={styles.askRow}>
        <TextInput
          value={question}
          onChangeText={setQuestion}
          placeholder="Ask Divshi about your shayaris, goals, movies..."
          placeholderTextColor={theme.muted}
          style={[styles.askInput, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surface }]}
          onSubmitEditing={() => ask()}
        />
        <TouchableOpacity onPress={() => ask()} style={[styles.sendBtn, { backgroundColor: theme.accent }]}>
          <Ionicons name="send" size={18} color="#111" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

export function SettingsScreen({ theme, onServerChanged }) {
  const [serverUrlInput, setServerUrlInput] = useState('');
  const [pin, setPin] = useState('');
  const [currentPasscode, setCurrentPasscode] = useState('');
  const [newPasscode, setNewPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [status, setStatus] = useState('');
  const [passcodeStatus, setPasscodeStatus] = useState('');
  const [changingPasscode, setChangingPasscode] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    getServerUrl().then(setServerUrlInput);
  }, []);

  async function saveServer() {
    const saved = await setServerUrl(serverUrlInput);
    setStatus(`Server URL saved: ${saved}`);
    onServerChanged?.();
  }

  async function savePin() {
    try {
      await mobileApi.setupVaultPin(pin);
      setPin('');
      setStatus('Vault PIN updated.');
    } catch (err) {
      setStatus(err.message);
    }
  }

  async function changePasscode() {
    setPasscodeStatus('');
    if (newPasscode !== confirmPasscode) {
      setPasscodeStatus('New passcodes do not match.');
      return;
    }

    setChangingPasscode(true);
    try {
      await mobileApi.changePasscode(currentPasscode, newPasscode);
      setCurrentPasscode('');
      setNewPasscode('');
      setConfirmPasscode('');
      setPasscodeStatus('Passcode changed successfully.');
    } catch (err) {
      setPasscodeStatus(err.message);
    } finally {
      setChangingPasscode(false);
    }
  }

  async function handleExport() {
    setExporting(true);
    setStatus('');
    try {
      const data = await mobileApi.exportAll();
      const json = JSON.stringify(data, null, 2);
      try {
        await Share.share({ message: json, title: 'Alkaar Backup', url: `data:application/json,${encodeURIComponent(json)}` });
        setStatus('Backup exported successfully.');
      } catch {
        Alert.alert('Backup Ready', 'Backup data prepared. Use the share sheet to save or send the JSON file.');
      }
    } catch (err) {
      setStatus(err.message);
    } finally {
      setExporting(false);
    }
  }

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      automaticallyAdjustKeyboardInsets
    >
      <Text style={[styles.heading, { color: theme.text }]}>Settings & Privacy</Text>
      <Text style={[styles.sub, { color: theme.muted }]}>Manage your passcode, connect to your Alkaar server, and manage Vault PIN.</Text>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>Change App Passcode</Text>
        <TextInput
          value={currentPasscode}
          onChangeText={setCurrentPasscode}
          placeholder="Current passcode"
          placeholderTextColor={theme.muted}
          secureTextEntry
          autoComplete="current-password"
          returnKeyType="next"
          style={[styles.input, { color: theme.text, borderColor: theme.border }]}
        />
        <TextInput
          value={newPasscode}
          onChangeText={setNewPasscode}
          placeholder="New passcode (min 4 characters)"
          placeholderTextColor={theme.muted}
          secureTextEntry
          autoComplete="new-password"
          returnKeyType="next"
          style={[styles.input, { color: theme.text, borderColor: theme.border }]}
        />
        <TextInput
          value={confirmPasscode}
          onChangeText={setConfirmPasscode}
          placeholder="Confirm new passcode"
          placeholderTextColor={theme.muted}
          secureTextEntry
          autoComplete="new-password"
          returnKeyType="done"
          onSubmitEditing={changePasscode}
          style={[styles.input, { color: theme.text, borderColor: theme.border }]}
        />
        <TouchableOpacity
          onPress={changePasscode}
          disabled={changingPasscode || !currentPasscode || newPasscode.length < 4 || !confirmPasscode}
          style={[styles.btn, { backgroundColor: theme.accent, opacity: changingPasscode ? 0.6 : 1 }]}
        >
          <Text style={{ color: '#111', fontWeight: '700', fontSize: 13 }}>
            {changingPasscode ? 'Changing...' : 'Change Passcode'}
          </Text>
        </TouchableOpacity>
        {passcodeStatus ? <Text accessibilityRole="alert" style={{ color: theme.accent, fontSize: 13, marginTop: 10 }}>{passcodeStatus}</Text> : null}
      </View>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>Backend Server URL</Text>
        <Text style={{ color: theme.muted, fontSize: 12, marginBottom: 10 }}>
          Use http://10.0.2.2:4000 on Android Emulator, or your PC&apos;s Wi-Fi IP (e.g. http://192.168.1.10:4000) on a physical phone.
        </Text>
        <TextInput
          value={serverUrlInput}
          onChangeText={setServerUrlInput}
          autoCapitalize="none"
          style={[styles.input, { color: theme.text, borderColor: theme.border }]}
        />
        <TouchableOpacity onPress={saveServer} style={[styles.btn, { backgroundColor: theme.accent }]}>
          <Text style={{ color: '#111', fontWeight: '700', fontSize: 13 }}>Save Server URL</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>Vault Lock PIN</Text>
        <TextInput
          value={pin}
          onChangeText={setPin}
          placeholder="Set PIN (min 4 chars)"
          placeholderTextColor={theme.muted}
          secureTextEntry
          style={[styles.input, { color: theme.text, borderColor: theme.border }]}
        />
        <TouchableOpacity onPress={savePin} style={[styles.btn, { backgroundColor: theme.accent }]}>
          <Text style={{ color: '#111', fontWeight: '700', fontSize: 13 }}>Save Vault PIN</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>Data Export</Text>
        <Text style={{ color: theme.muted, fontSize: 12, marginBottom: 10 }}>
          Download a complete JSON backup of all your data.
        </Text>
        <TouchableOpacity onPress={handleExport} disabled={exporting} style={[styles.btn, { backgroundColor: theme.accent, opacity: exporting ? 0.6 : 1 }]}>
          <Text style={{ color: '#111', fontWeight: '700', fontSize: 13 }}>{exporting ? 'Preparing backup...' : 'Export Backup (.json)'}</Text>
        </TouchableOpacity>
      </View>

      {status ? <Text style={{ color: theme.accent, fontSize: 13, textAlign: 'center', marginTop: 10 }}>{status}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 120 },
  heading: { fontSize: 22, fontWeight: '700' },
  assistantHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  modeBadge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  sub: { fontSize: 13, marginTop: 4, marginBottom: 14 },
  card: { borderRadius: 18, borderWidth: 1, padding: 16, marginBottom: 14 },
  cardTitle: { fontSize: 15, fontWeight: '700', marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, marginBottom: 10 },
  btn: { borderRadius: 12, paddingVertical: 11, alignItems: 'center' },
  chatBox: { flex: 1, borderRadius: 18, borderWidth: 1, padding: 14, marginBottom: 10 },
  bubble: { maxWidth: '85%', borderRadius: 16, padding: 12, marginBottom: 10 },
  askRow: { flexDirection: 'row', gap: 8 },
  askInput: { flex: 1, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14 },
  sendBtn: { width: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
