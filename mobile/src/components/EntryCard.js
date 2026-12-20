import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, Image, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getServerUrl, mobileApi } from '../api';

export function EntryCard({ entry, theme, onDelete, onUpdated }) {
  const [unlockedBody, setUnlockedBody] = useState(null);
  const [showPin, setShowPin] = useState(false);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(entry.title || '');
  const [editBody, setEditBody] = useState(entry.body || '');
  const [editMood, setEditMood] = useState(entry.mood || '');
  const [editTags, setEditTags] = useState((entry.tags || []).join(', '));
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    getServerUrl().then(setBaseUrl).catch(() => {});
  }, []);

  const isLocked = entry.locked && unlockedBody === null;
  const displayBody = unlockedBody !== null ? unlockedBody : entry.body;
  const isLiterary = entry.module === 'words' || entry.module === 'journal';
  const dateLabel = new Date(entry.occurred_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  async function handleUnlock() {
    setError('');
    try {
      const res = await mobileApi.unlockEntry(entry.id, pin);
      setUnlockedBody(res.body);
      setShowPin(false);
      setPin('');
    } catch (err) {
      setError(err.message);
    }
  }

  async function bumpProgress(delta) {
    const cur = entry.metadata?.progress ?? 0;
    const next = Math.max(0, Math.min(100, cur + delta));
    const updated = await mobileApi.updateEntry(entry.id, {
      metadata: { ...(entry.metadata || {}), progress: next },
    });
    onUpdated?.(updated);
  }

  function startEditing() {
    setEditTitle(entry.title || '');
    setEditBody(displayBody || '');
    setEditMood(entry.mood || '');
    setEditTags((entry.tags || []).join(', '));
    setEditing(true);
  }

  async function saveEdit() {
    if (!editTitle.trim() || savingEdit) return;
    setSavingEdit(true);
    try {
      const patch = {
        title: editTitle.trim(),
        mood: editMood.trim() || null,
        tags: editTags.split(',').map((t) => t.trim()).filter(Boolean),
      };
      if (!entry.is_private) {
        patch.body = editBody;
      }
      const updated = await mobileApi.updateEntry(entry.id, patch);
      onUpdated?.(updated);
      setEditing(false);
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.badges}>
          <View style={[styles.badge, { backgroundColor: theme.accentSoft }]}>
            <Text style={[styles.badgeText, { color: theme.accent }]}>
              {entry.subtype.replace('_', ' ')}
            </Text>
          </View>
          {entry.mood ? (
            <View style={[styles.badge, { borderColor: theme.border, borderWidth: 1 }]}>
              <Text style={[styles.badgeText, { color: theme.muted }]}>{entry.mood}</Text>
            </View>
          ) : null}
          <Text style={[styles.dateText, { color: theme.muted }]}>{dateLabel}</Text>
        </View>
        <View style={styles.cardActions}>
          {!isLocked ? (
            <TouchableOpacity onPress={editing ? () => setEditing(false) : startEditing} hitSlop={8}>
              <Ionicons name={editing ? 'close-outline' : 'pencil-outline'} size={16} color={theme.muted} />
            </TouchableOpacity>
          ) : null}
          {onDelete ? (
            <TouchableOpacity onPress={() => onDelete(entry.id)} hitSlop={8}>
              <Ionicons name="trash-outline" size={16} color={theme.muted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {editing ? (
        <View style={styles.editForm}>
          <TextInput
            value={editTitle}
            onChangeText={setEditTitle}
            placeholder="Title"
            placeholderTextColor={theme.muted}
            style={[styles.editInput, { color: theme.text, borderColor: theme.border, fontWeight: '600' }]}
          />
          {!entry.is_private ? (
            <TextInput
              value={editBody}
              onChangeText={setEditBody}
              placeholder="Write details..."
              placeholderTextColor={theme.muted}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              style={[styles.editTextarea, { color: theme.text, borderColor: theme.border }]}
            />
          ) : null}
          <View style={styles.editRow}>
            <TextInput
              value={editMood}
              onChangeText={setEditMood}
              placeholder="Mood"
              placeholderTextColor={theme.muted}
              style={[styles.editHalfInput, { color: theme.text, borderColor: theme.border }]}
            />
            <TextInput
              value={editTags}
              onChangeText={setEditTags}
              placeholder="Tags"
              placeholderTextColor={theme.muted}
              style={[styles.editHalfInput, { color: theme.text, borderColor: theme.border }]}
            />
          </View>
          <View style={styles.editBtnRow}>
            <TouchableOpacity onPress={() => setEditing(false)} style={[styles.stepBtn, { borderColor: theme.border }]}>
              <Text style={{ color: theme.muted, fontSize: 12 }}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={saveEdit}
              disabled={savingEdit}
              style={[styles.unlockBtn, { backgroundColor: theme.accent, opacity: savingEdit ? 0.6 : 1 }]}
            >
              <Text style={styles.unlockBtnText}>{savingEdit ? 'Saving...' : 'Save'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <>
          <Text style={[styles.title, { color: theme.text }]}>{entry.title}</Text>

          {isLocked ? (
            <View style={[styles.lockBox, { backgroundColor: theme.surface2, borderColor: theme.border }]}>
              {!showPin ? (
                <TouchableOpacity style={styles.lockRow} onPress={() => setShowPin(true)}>
                  <Ionicons name="lock-closed" size={14} color={theme.accent} />
                  <Text style={[styles.lockText, { color: theme.accent }]}>
                    Encrypted — Tap to unlock with Vault PIN
                  </Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.pinRow}>
                  <TextInput
                    value={pin}
                    onChangeText={setPin}
                    placeholder="Vault PIN"
                    placeholderTextColor={theme.muted}
                    secureTextEntry
                    style={[styles.pinInput, { color: theme.text, borderColor: theme.border }]}
                  />
                  <TouchableOpacity
                    onPress={handleUnlock}
                    style={[styles.unlockBtn, { backgroundColor: theme.accent }]}
                  >
                    <Text style={styles.unlockBtnText}>Unlock</Text>
                  </TouchableOpacity>
                </View>
              )}
              {error ? <Text style={[styles.errorText, { color: theme.danger }]}>{error}</Text> : null}
            </View>
          ) : displayBody ? (
            <Text
              style={[
                styles.body,
                { color: theme.text },
                isLiterary && { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontSize: 15.5 },
              ]}
            >
              {displayBody}
            </Text>
          ) : null}
        </>
      )}

      {entry.module === 'goals' && entry.metadata?.progress !== undefined ? (
        <View style={styles.goalWrap}>
          <View style={styles.goalHeader}>
            <Text style={{ color: theme.muted, fontSize: 12 }}>Progress</Text>
            <Text style={{ color: theme.accent, fontSize: 12, fontWeight: '600' }}>
              {entry.metadata.progress}%
            </Text>
          </View>
          <View style={[styles.progressTrack, { backgroundColor: theme.surface2 }]}>
            <View
              style={[
                styles.progressFill,
                { width: `${entry.metadata.progress}%`, backgroundColor: theme.accent },
              ]}
            />
          </View>
          <View style={styles.goalButtons}>
            <TouchableOpacity
              onPress={() => bumpProgress(-10)}
              style={[styles.stepBtn, { borderColor: theme.border }]}
            >
              <Text style={{ color: theme.muted, fontSize: 11 }}>-10%</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => bumpProgress(10)}
              style={[styles.stepBtn, { borderColor: theme.border }]}
            >
              <Text style={{ color: theme.accent, fontSize: 11 }}>+10%</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {entry.module === 'entertainment' && entry.metadata?.rating ? (
        <View style={styles.starsRow}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Ionicons
              key={i}
              name={i < entry.metadata.rating ? 'star' : 'star-outline'}
              size={14}
              color={theme.accent}
            />
          ))}
        </View>
      ) : null}

      {Array.isArray(entry.metadata?.photos) && entry.metadata.photos.length > 0 ? (
        <View style={styles.photoGrid}>
          {entry.metadata.photos.map((photo, idx) => {
            const uri = /^https?:\/\//i.test(photo.url) || photo.url?.startsWith('data:')
              ? photo.url
              : baseUrl
              ? `${baseUrl}${photo.url}`
              : null;
            if (!uri) return null;
            return (
              <Image
                key={photo.id || photo.url || idx}
                source={{ uri }}
                style={[
                  styles.photoItem,
                  entry.metadata.photos.length === 1 && { width: '100%', height: 200 },
                ]}
                resizeMode="cover"
              />
            );
          })}
        </View>
      ) : null}

      {entry.tags?.length > 0 ? (
        <View style={styles.tagsRow}>
          {entry.tags.map((t) => (
            <View key={t} style={[styles.tagChip, { backgroundColor: theme.surface2 }]}>
              <Text style={{ color: theme.muted, fontSize: 11 }}>#{t}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badges: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  dateText: {
    fontSize: 11,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 10,
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    opacity: 0.9,
  },
  lockBox: {
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  lockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  lockText: {
    fontSize: 12,
    fontWeight: '500',
  },
  pinRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  pinInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
  },
  unlockBtn: {
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  unlockBtnText: {
    color: '#111',
    fontWeight: '600',
    fontSize: 12,
  },
  errorText: {
    fontSize: 11,
    marginTop: 6,
  },
  goalWrap: {
    marginTop: 12,
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  goalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 8,
  },
  stepBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 10,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  tagChip: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  photoItem: {
    width: '48%',
    height: 140,
    borderRadius: 12,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  editForm: {
    marginTop: 12,
    gap: 8,
  },
  editInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
  },
  editTextarea: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13.5,
    minHeight: 72,
  },
  editRow: {
    flexDirection: 'row',
    gap: 8,
  },
  editHalfInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 12.5,
  },
  editBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
});
