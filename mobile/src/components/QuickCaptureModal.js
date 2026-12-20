import { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Switch,
  Image,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { mobileApi } from '../api';
import { useKeyboardHeight } from '../hooks/useKeyboardHeight';

const MODES = [
  { id: 'task', label: 'Task', module: 'task', subtype: 'task' },
  { id: 'journal', label: 'Journal', module: 'journal', subtype: 'daily' },
  { id: 'shayari', label: 'Shayari', module: 'words', subtype: 'shayari' },
  { id: 'quote', label: 'Quote', module: 'words', subtype: 'quote' },
  { id: 'goal', label: 'Goal', module: 'goals', subtype: 'short_term' },
  { id: 'media', label: 'Movie/Song', module: 'entertainment', subtype: 'movie' },
  { id: 'vault', label: 'Idea/Note', module: 'vault', subtype: 'idea' },
  { id: 'memory', label: 'Memory', module: 'memories', subtype: 'milestone' },
];

export function QuickCaptureModal({ visible, theme, onClose, onSaved }) {
  const [mode, setMode] = useState(MODES[1]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [mood, setMood] = useState('');
  const [tags, setTags] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [vaultPin, setVaultPin] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photos, setPhotos] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const keyboardHeight = useKeyboardHeight();

  function addPhotoUrl() {
    const cleaned = photoUrl.trim();
    if (!cleaned) return;
    setPhotos((prev) => [...prev, { id: `${Date.now()}`, url: cleaned, name: 'Attached photo' }].slice(0, 6));
    setPhotoUrl('');
  }

  async function handleSave() {
    if (!title.trim()) return;
    setSaving(true);
    setError('');
    try {
      if (mode.id === 'task') {
        await mobileApi.createTask({ title: title.trim(), notes: body.trim() });
      } else {
        const metadata =
          mode.module === 'goals'
            ? { progress: 0 }
            : mode.module === 'entertainment'
            ? { rating: 5 }
            : {};
        if (photos.length > 0) metadata.photos = photos;

        await mobileApi.createEntry({
          module: mode.module,
          subtype: mode.subtype,
          title: title.trim(),
          body: body.trim(),
          mood: mood.trim() || null,
          tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
          is_private: isPrivate,
          vaultPin: isPrivate ? vaultPin : undefined,
          metadata,
        });
      }
      setTitle('');
      setBody('');
      setMood('');
      setTags('');
      setIsPrivate(false);
      setVaultPin('');
      setPhotoUrl('');
      setPhotos([]);
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[
          styles.backdrop,
          Platform.OS === 'android' && keyboardHeight > 0 && { paddingTop: 32, paddingBottom: 12 },
        ]}
      >
        <View style={[styles.sheet, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={styles.headerTitle}>
              <Ionicons name="sparkles" size={18} color={theme.accent} />
              <Text style={[styles.title, { color: theme.text }]}>Quick Capture</Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color={theme.muted} />
            </TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.modeScroll}>
            {MODES.map((m) => {
              const active = mode.id === m.id;
              return (
                <TouchableOpacity
                  key={m.id}
                  onPress={() => setMode(m)}
                  style={[
                    styles.modeChip,
                    { backgroundColor: active ? theme.accent : theme.surface2 },
                  ]}
                >
                  <Text style={{ color: active ? '#111' : theme.muted, fontSize: 12, fontWeight: '600' }}>
                    {m.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder={mode.id === 'task' ? 'What needs to be done?' : 'Title or headline...'}
            placeholderTextColor={theme.muted}
            style={[styles.input, { color: theme.text, borderColor: theme.border }]}
          />

          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder={mode.id === 'shayari' ? 'Write your shayari lines...' : 'Write your thought or note...'}
            placeholderTextColor={theme.muted}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            style={[styles.textarea, { color: theme.text, borderColor: theme.border }]}
          />

          {mode.id !== 'task' ? (
            <>
              <View style={styles.row}>
                <TextInput
                  value={mood}
                  onChangeText={setMood}
                  placeholder="Mood"
                  placeholderTextColor={theme.muted}
                  style={[styles.halfInput, { color: theme.text, borderColor: theme.border }]}
                />
                <TextInput
                  value={tags}
                  onChangeText={setTags}
                  placeholder="Tags (comma separated)"
                  placeholderTextColor={theme.muted}
                  style={[styles.halfInput, { color: theme.text, borderColor: theme.border }]}
                />
              </View>

              <View style={styles.photoRow}>
                <TextInput
                  value={photoUrl}
                  onChangeText={setPhotoUrl}
                  placeholder="Attach photo URL (optional)"
                  placeholderTextColor={theme.muted}
                  autoCapitalize="none"
                  style={[styles.photoInput, { color: theme.text, borderColor: theme.border }]}
                />
                <TouchableOpacity onPress={addPhotoUrl} style={[styles.photoAddBtn, { backgroundColor: theme.surface2, borderColor: theme.border }]}>
                  <Ionicons name="image-outline" size={18} color={theme.accent} />
                </TouchableOpacity>
              </View>

              {photos.length > 0 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                  {photos.map((p, idx) => (
                    <View key={p.id || idx} style={styles.thumbWrap}>
                      <Image source={{ uri: p.url }} style={styles.thumb} />
                      <TouchableOpacity
                        onPress={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                        style={styles.thumbRemove}
                      >
                        <Ionicons name="close" size={12} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </ScrollView>
              ) : null}

              <View style={styles.privateRow}>
                <View style={styles.privateLabel}>
                  <Ionicons name="lock-closed-outline" size={16} color={theme.muted} />
                  <Text style={{ color: theme.muted, fontSize: 13 }}>Lock with Vault PIN</Text>
                </View>
                <Switch
                  value={isPrivate}
                  onValueChange={setIsPrivate}
                  trackColor={{ true: theme.accent, false: theme.surface2 }}
                />
              </View>

              {isPrivate ? (
                <TextInput
                  value={vaultPin}
                  onChangeText={setVaultPin}
                  placeholder="Enter Vault PIN"
                  placeholderTextColor={theme.muted}
                  secureTextEntry
                  style={[styles.input, { color: theme.text, borderColor: theme.border }]}
                />
              ) : null}
            </>
          ) : null}

          {error ? <Text style={{ color: theme.danger, fontSize: 12, marginBottom: 8 }}>{error}</Text> : null}

          <TouchableOpacity
            onPress={handleSave}
            disabled={saving}
            style={[styles.saveBtn, { backgroundColor: theme.accent, opacity: saving ? 0.6 : 1 }]}
          >
            <Text style={styles.saveBtnText}>{saving ? 'Saving...' : 'Save to Alkaar'}</Text>
          </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    padding: 20,
    paddingBottom: 28,
    maxHeight: '88%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
  },
  modeScroll: {
    marginVertical: 14,
  },
  modeChip: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
    marginRight: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    marginBottom: 10,
  },
  textarea: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    minHeight: 96,
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  halfInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
  },
  privateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  privateLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  saveBtn: {
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  saveBtnText: {
    color: '#111',
    fontWeight: '700',
    fontSize: 14,
  },
  photoRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  photoInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
  },
  photoAddBtn: {
    width: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbWrap: {
    position: 'relative',
    marginRight: 8,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 10,
  },
  thumbRemove: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 999,
    padding: 2,
  },
});
