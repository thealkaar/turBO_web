import { useEffect, useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, Switch, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { mobileApi } from '../api';
import { EntryCard } from '../components/EntryCard';

const MODULE_META = {
  goals: { title: 'Goals & Aspirations', subtypes: ['short_term', 'long_term', 'career', 'bucket_list'] },
  journal: { title: 'My Journal & Thoughts', subtypes: ['daily', 'thought', 'lesson', 'experience'] },
  words: { title: 'My Words', subtypes: ['shayari', 'poem', 'quote', 'unsent_letter', 'favourite_line'] },
  entertainment: { title: 'Entertainment Library', subtypes: ['movie', 'series', 'song', 'playlist', 'book'] },
  vault: { title: 'My Knowledge Vault', subtypes: ['idea', 'link', 'resource', 'reference'] },
  memories: { title: 'My Life & Memories', subtypes: ['milestone', 'travel', 'birthday', 'person', 'memory'] },
};

export function ModuleEntriesScreen({ module, theme }) {
  const cfg = MODULE_META[module];
  const [entries, setEntries] = useState([]);
  const [filter, setFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);

  const [subtype, setSubtype] = useState(cfg.subtypes[0]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [mood, setMood] = useState('');
  const [tags, setTags] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [vaultPin, setVaultPin] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photos, setPhotos] = useState([]);
  const [error, setError] = useState('');

  function addPhotoUrl() {
    const cleaned = photoUrl.trim();
    if (!cleaned) return;
    setPhotos((prev) => [...prev, { id: `${Date.now()}`, url: cleaned, name: 'Attached photo' }].slice(0, 6));
    setPhotoUrl('');
  }

  const load = useCallback(async () => {
    setEntries(await mobileApi.listEntries(module));
  }, [module]);

  useEffect(() => {
    setFilter('all');
    setSubtype(cfg.subtypes[0]);
    setShowForm(false);
    load();
  }, [module, cfg.subtypes, load]);

  async function handleCreate() {
    if (!title.trim()) return;
    setError('');
    try {
      const metadata = module === 'goals' ? { progress: 0 } : module === 'entertainment' ? { rating: 5 } : {};
      if (photos.length > 0) metadata.photos = photos;

      await mobileApi.createEntry({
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
      setIsPrivate(false);
      setVaultPin('');
      setPhotoUrl('');
      setPhotos([]);
      setShowForm(false);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    await mobileApi.deleteEntry(id);
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }

  const visible = filter === 'all' ? entries : entries.filter((e) => e.subtype === filter);

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      automaticallyAdjustKeyboardInsets
    >
      <View style={styles.headerRow}>
        <Text style={[styles.heading, { color: theme.text }]}>{cfg.title}</Text>
        <TouchableOpacity
          onPress={() => setShowForm((s) => !s)}
          style={[styles.newBtn, { backgroundColor: theme.accent }]}
        >
          <Ionicons name={showForm ? 'close' : 'add'} size={16} color="#111" />
          <Text style={styles.newBtnText}>{showForm ? 'Close' : 'New'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
        <TouchableOpacity
          onPress={() => setFilter('all')}
          style={[styles.chip, { backgroundColor: filter === 'all' ? theme.accent : theme.surface }]}
        >
          <Text style={{ color: filter === 'all' ? '#111' : theme.muted, fontSize: 12, fontWeight: '600' }}>
            All ({entries.length})
          </Text>
        </TouchableOpacity>
        {cfg.subtypes.map((st) => (
          <TouchableOpacity
            key={st}
            onPress={() => setFilter(st)}
            style={[styles.chip, { backgroundColor: filter === st ? theme.accent : theme.surface }]}
          >
            <Text style={{ color: filter === st ? '#111' : theme.muted, fontSize: 12, fontWeight: '600', textTransform: 'capitalize' }}>
              {st.replace('_', ' ')}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {showForm ? (
        <View style={[styles.formCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
            {cfg.subtypes.map((st) => (
              <TouchableOpacity
                key={st}
                onPress={() => setSubtype(st)}
                style={[styles.chip, { backgroundColor: subtype === st ? theme.accent : theme.surface2 }]}
              >
                <Text style={{ color: subtype === st ? '#111' : theme.muted, fontSize: 11, textTransform: 'capitalize', fontWeight: '600' }}>
                  {st.replace('_', ' ')}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Title..."
            placeholderTextColor={theme.muted}
            style={[styles.input, { color: theme.text, borderColor: theme.border }]}
          />
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder="Write here..."
            placeholderTextColor={theme.muted}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            style={[styles.textarea, { color: theme.text, borderColor: theme.border }]}
          />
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
              placeholder="Tags"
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
            <Text style={{ color: theme.muted, fontSize: 12 }}>Lock with Vault PIN</Text>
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
              placeholder="Vault PIN"
              placeholderTextColor={theme.muted}
              secureTextEntry
              style={[styles.input, { color: theme.text, borderColor: theme.border }]}
            />
          ) : null}
          {error ? <Text style={{ color: theme.danger, fontSize: 12, marginBottom: 8 }}>{error}</Text> : null}
          <TouchableOpacity onPress={handleCreate} style={[styles.saveBtn, { backgroundColor: theme.accent }]}>
            <Text style={{ color: '#111', fontWeight: '700', fontSize: 13 }}>Save Entry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {visible.length === 0 ? (
        <View style={[styles.emptyCard, { borderColor: theme.border }]}>
          <Text style={{ color: theme.muted, fontSize: 13 }}>No entries here yet.</Text>
        </View>
      ) : (
        visible.map((item) => (
          <EntryCard
            key={item.id}
            entry={item}
            theme={theme}
            onDelete={handleDelete}
            onUpdated={(updated) => setEntries((prev) => prev.map((x) => (x.id === updated.id ? updated : x)))}
          />
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 120 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  heading: { fontSize: 22, fontWeight: '700', flex: 1 },
  newBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  newBtnText: { color: '#111', fontWeight: '700', fontSize: 12 },
  filterRow: { marginBottom: 14 },
  chip: { borderRadius: 999, paddingHorizontal: 13, paddingVertical: 7, marginRight: 8 },
  formCard: { borderRadius: 18, borderWidth: 1, padding: 16, marginBottom: 14 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, marginBottom: 10 },
  textarea: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, minHeight: 90, marginBottom: 10 },
  row: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  halfInput: { flex: 1, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13 },
  privateRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  saveBtn: { borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  emptyCard: { borderRadius: 16, borderWidth: 1, padding: 28, alignItems: 'center' },
  photoRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  photoInput: { flex: 1, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13 },
  photoAddBtn: { width: 42, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  thumbWrap: { position: 'relative', marginRight: 8 },
  thumb: { width: 56, height: 56, borderRadius: 10 },
  thumbRemove: { position: 'absolute', top: 2, right: 2, backgroundColor: 'rgba(0,0,0,0.7)', borderRadius: 999, padding: 2 },
});
