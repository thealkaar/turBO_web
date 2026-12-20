import { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { mobileApi } from '../api';

export function HabitsScreen({ theme }) {
  const [habits, setHabits] = useState([]);
  const [title, setTitle] = useState('');
  const [routine, setRoutine] = useState('morning');

  async function load() {
    setHabits(await mobileApi.listHabits());
  }

  useEffect(() => {
    load();
  }, []);

  async function addHabit() {
    if (!title.trim()) return;
    await mobileApi.createHabit({ title: title.trim(), routine });
    setTitle('');
    load();
  }

  async function toggleHabit(id) {
    await mobileApi.toggleHabit(id);
    load();
  }

  async function deleteHabit(id) {
    await mobileApi.deleteHabit(id);
    load();
  }

  const routines = ['morning', 'night', 'anytime'];

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      automaticallyAdjustKeyboardInsets
    >
      <Text style={[styles.heading, { color: theme.text }]}>Habits & Routines</Text>
      <Text style={[styles.sub, { color: theme.muted }]}>Daily discipline, streaks, and routines.</Text>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="New daily habit..."
          placeholderTextColor={theme.muted}
          style={[styles.input, { color: theme.text, borderColor: theme.border }]}
        />
        <View style={styles.routineRow}>
          {routines.map((r) => (
            <TouchableOpacity
              key={r}
              onPress={() => setRoutine(r)}
              style={[
                styles.chip,
                { backgroundColor: routine === r ? theme.accent : theme.surface2 },
              ]}
            >
              <Text style={{ color: routine === r ? '#111' : theme.muted, fontSize: 12, textTransform: 'capitalize', fontWeight: '600' }}>
                {r}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity onPress={addHabit} style={[styles.addBtn, { backgroundColor: theme.accent }]}>
            <Text style={{ color: '#111', fontSize: 12, fontWeight: '700' }}>Add</Text>
          </TouchableOpacity>
        </View>
      </View>

      {routines.map((r) => {
        const list = habits.filter((h) => h.routine === r);
        if (list.length === 0) return null;
        return (
          <View key={r} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.sectionTitle, { color: theme.accent }]}>{r.toUpperCase()} ROUTINE</Text>
            {list.map((h) => (
              <View key={h.id} style={[styles.habitRow, { backgroundColor: theme.surface2, borderColor: theme.border }]}>
                <TouchableOpacity onPress={() => toggleHabit(h.id)} style={styles.habitMain}>
                  <Ionicons
                    name={h.completedToday ? 'checkmark-circle' : 'ellipse-outline'}
                    size={20}
                    color={h.completedToday ? theme.accent : theme.muted}
                  />
                  <Text style={{ color: theme.text, fontSize: 14, flex: 1 }}>{h.title}</Text>
                </TouchableOpacity>
                <View style={styles.rightActions}>
                  <Ionicons name="flame" size={14} color={theme.accent} />
                  <Text style={{ color: theme.accent, fontSize: 12, fontWeight: '600' }}>{h.streak}d</Text>
                  <TouchableOpacity onPress={() => deleteHabit(h.id)} hitSlop={8}>
                    <Ionicons name="trash-outline" size={16} color={theme.muted} />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 120 },
  heading: { fontSize: 22, fontWeight: '700' },
  sub: { fontSize: 13, marginTop: 4, marginBottom: 14 },
  card: { borderRadius: 18, borderWidth: 1, padding: 16, marginBottom: 14 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, marginBottom: 10 },
  routineRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  chip: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  addBtn: { borderRadius: 999, paddingHorizontal: 16, paddingVertical: 7, marginLeft: 'auto' },
  sectionTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginBottom: 10 },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  habitMain: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  rightActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
