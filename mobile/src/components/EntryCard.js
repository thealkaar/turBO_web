import { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { mobileApi } from '../api';

export function EntryCard({ entry, theme, onDelete, onUpdated }) {
  const [unlockedBody, setUnlockedBody] = useState(null);
  const [showPin, setShowPin] = useState(false);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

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
        {onDelete ? (
          <TouchableOpacity onPress={() => onDelete(entry.id)} hitSlop={8}>
            <Ionicons name="trash-outline" size={16} color={theme.muted} />
          </TouchableOpacity>
        ) : null}
      </View>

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
});
