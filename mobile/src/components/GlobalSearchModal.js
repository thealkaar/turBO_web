import { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { mobileApi } from '../api';
import { useKeyboardHeight } from '../hooks/useKeyboardHeight';

export function GlobalSearchModal({ visible, theme, onClose, onNavigate }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ entries: [], tasks: [], habits: [] });
  const keyboardHeight = useKeyboardHeight();

  useEffect(() => {
    if (!visible || !query.trim()) {
      setResults({ entries: [], tasks: [], habits: [] });
      return;
    }
    const t = setTimeout(async () => {
      try {
        setResults(await mobileApi.search(query));
      } catch {
        // ignore transient search errors
      }
    }, 200);
    return () => clearTimeout(t);
  }, [query, visible]);

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[
          styles.backdrop,
          Platform.OS === 'android' && keyboardHeight > 0 && { paddingBottom: 16 },
        ]}
      >
        <View style={[styles.container, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={[styles.searchRow, { borderBottomColor: theme.border }]}>
            <Ionicons name="search" size={18} color={theme.muted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder='Search anything (e.g. "shayari", "December 2026")...'
              placeholderTextColor={theme.muted}
              style={[styles.input, { color: theme.text }]}
              autoFocus
            />
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={20} color={theme.muted} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.results} keyboardShouldPersistTaps="handled">
            {results.entries.map((e) => (
              <TouchableOpacity
                key={e.id}
                onPress={() => {
                  onNavigate(e.module);
                  onClose();
                }}
                style={[styles.resultItem, { backgroundColor: theme.surface2, borderColor: theme.border }]}
              >
                <Text style={{ color: theme.accent, fontSize: 11, textTransform: 'capitalize' }}>
                  {e.module} · {e.subtype}
                </Text>
                <Text style={{ color: theme.text, fontSize: 14, fontWeight: '600', marginTop: 2 }}>
                  {e.title}
                </Text>
              </TouchableOpacity>
            ))}

            {results.tasks.map((t) => (
              <TouchableOpacity
                key={t.id}
                onPress={() => {
                  onNavigate('dashboard');
                  onClose();
                }}
                style={[styles.resultItem, { backgroundColor: theme.surface2, borderColor: theme.border }]}
              >
                <Text style={{ color: theme.muted, fontSize: 11 }}>Task</Text>
                <Text style={{ color: theme.text, fontSize: 14, marginTop: 2 }}>{t.title}</Text>
              </TouchableOpacity>
            ))}

            {query.trim() && results.entries.length === 0 && results.tasks.length === 0 ? (
              <Text style={{ color: theme.muted, textAlign: 'center', marginTop: 24, fontSize: 13 }}>
                No matching items found.
              </Text>
            ) : null}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingTop: 64,
    paddingHorizontal: 16,
  },
  container: {
    borderRadius: 20,
    borderWidth: 1,
    maxHeight: '75%',
    overflow: 'hidden',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  input: {
    flex: 1,
    fontSize: 14,
  },
  results: {
    padding: 14,
  },
  resultItem: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginBottom: 8,
  },
});
