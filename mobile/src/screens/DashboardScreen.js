import { useRef, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { mobileApi } from '../api';

export function DashboardScreen({ data, theme, onRefresh, onNavigate, refreshing }) {
  const [newTask, setNewTask] = useState('');
  const [reflection, setReflection] = useState('');
  const [savedMsg, setSavedMsg] = useState('');
  const scrollRef = useRef(null);

  const tasks = data?.tasks || [];
  const habits = data?.habits || [];
  const goals = data?.goals || [];
  const onThisDay = data?.onThisDay || [];
  const recentWords = data?.recentWords || [];

  const todayStr = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  async function addTask() {
    if (!newTask.trim()) return;
    await mobileApi.createTask({ title: newTask.trim() });
    setNewTask('');
    onRefresh();
  }

  async function toggleTask(t) {
    await mobileApi.updateTask(t.id, { completed: !t.completed });
    onRefresh();
  }

  async function toggleHabit(h) {
    await mobileApi.toggleHabit(h.id);
    onRefresh();
  }

  async function saveReflection() {
    if (!reflection.trim()) return;
    await mobileApi.createEntry({
      module: 'journal',
      subtype: 'daily',
      title: `Daily Reflection — ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`,
      body: reflection.trim(),
      mood: 'reflective',
      tags: ['daily-reflection'],
    });
    setReflection('');
    setSavedMsg('Saved to Journal');
    setTimeout(() => setSavedMsg(''), 2500);
    onRefresh();
  }

  return (
    <ScrollView
      ref={scrollRef}
      style={{ flex: 1 }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      automaticallyAdjustKeyboardInsets
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.accent} />}
    >
      <Text style={[styles.dateLabel, { color: theme.accent }]}>{todayStr.toUpperCase()}</Text>
      <Text style={[styles.heading, { color: theme.text }]}>Welcome back to your space.</Text>

      {/* Today's Tasks */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>Today&apos;s Tasks</Text>
        <View style={styles.addRow}>
          <TextInput
            value={newTask}
            onChangeText={setNewTask}
            placeholder="Add a task..."
            placeholderTextColor={theme.muted}
            style={[styles.input, { color: theme.text, borderColor: theme.border }]}
            onSubmitEditing={addTask}
          />
          <TouchableOpacity onPress={addTask} style={[styles.addBtn, { backgroundColor: theme.accent }]}>
            <Ionicons name="add" size={20} color="#111" />
          </TouchableOpacity>
        </View>
        {tasks.map((t) => (
          <TouchableOpacity
            key={t.id}
            onPress={() => toggleTask(t)}
            style={[styles.itemRow, { backgroundColor: theme.surface2, borderColor: theme.border }]}
          >
            <Ionicons
              name={t.completed ? 'checkmark-circle' : 'ellipse-outline'}
              size={20}
              color={t.completed ? theme.accent : theme.muted}
            />
            <Text
              style={[
                styles.itemText,
                { color: theme.text, textDecorationLine: t.completed ? 'line-through' : 'none', opacity: t.completed ? 0.55 : 1 },
              ]}
            >
              {t.title}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Daily Habits */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.rowBetween}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Daily Habits</Text>
          <TouchableOpacity onPress={() => onNavigate('habits')}>
            <Text style={{ color: theme.accent, fontSize: 12, fontWeight: '600' }}>All Habits</Text>
          </TouchableOpacity>
        </View>
        {habits.map((h) => (
          <TouchableOpacity
            key={h.id}
            onPress={() => toggleHabit(h)}
            style={[styles.itemRow, { backgroundColor: theme.surface2, borderColor: theme.border }]}
          >
            <Ionicons
              name={h.completedToday ? 'checkmark-circle' : 'ellipse-outline'}
              size={20}
              color={h.completedToday ? theme.accent : theme.muted}
            />
            <Text style={[styles.itemText, { color: theme.text }]}>{h.title}</Text>
            <View style={styles.streakBadge}>
              <Ionicons name="flame" size={13} color={theme.accent} />
              <Text style={{ color: theme.accent, fontSize: 12, fontWeight: '600' }}>{h.streak}d</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Quick Reflection */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>Quick Daily Reflection</Text>
        <TextInput
          value={reflection}
          onChangeText={setReflection}
          onFocus={() => setTimeout(() => scrollRef.current?.scrollTo?.({ y: 260, animated: true }), 150)}
          placeholder="How did today feel?"
          placeholderTextColor={theme.muted}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
          style={[styles.textarea, { color: theme.text, borderColor: theme.border }]}
        />
        <View style={styles.rowBetween}>
          <Text style={{ color: theme.success, fontSize: 12 }}>{savedMsg}</Text>
          <TouchableOpacity onPress={saveReflection} style={[styles.pillBtn, { backgroundColor: theme.accent }]}>
            <Text style={{ color: '#111', fontSize: 12, fontWeight: '700' }}>Save Reflection</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Active Goals */}
      {goals.length > 0 ? (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Active Goals</Text>
            <TouchableOpacity onPress={() => onNavigate('goals')}>
              <Text style={{ color: theme.accent, fontSize: 12, fontWeight: '600' }}>Manage</Text>
            </TouchableOpacity>
          </View>
          {goals.slice(0, 3).map((g) => (
            <View key={g.id} style={[styles.goalBox, { borderColor: theme.border }]}>
              <View style={styles.rowBetween}>
                <Text style={{ color: theme.text, fontSize: 13, fontWeight: '500', flex: 1 }}>{g.title}</Text>
                <Text style={{ color: theme.accent, fontSize: 12, fontWeight: '600' }}>{g.metadata?.progress ?? 0}%</Text>
              </View>
              <View style={[styles.track, { backgroundColor: theme.surface2 }]}>
                <View style={[styles.fill, { width: `${g.metadata?.progress ?? 0}%`, backgroundColor: theme.accent }]} />
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {/* On This Day */}
      {onThisDay.length > 0 ? (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>On This Day</Text>
            <TouchableOpacity onPress={() => onNavigate('on-this-day')}>
              <Text style={{ color: theme.accent, fontSize: 12, fontWeight: '600' }}>View all</Text>
            </TouchableOpacity>
          </View>
          {onThisDay.slice(0, 2).map((item) => (
            <View key={item.id} style={[styles.memoryBox, { backgroundColor: theme.surface2, borderColor: theme.border }]}>
              <Text style={{ color: theme.accent, fontSize: 11, fontWeight: '600' }}>
                {new Date(item.occurred_at).getFullYear()} · {item.module}
              </Text>
              <Text style={{ color: theme.text, fontSize: 14, fontWeight: '600', marginTop: 2 }}>{item.title}</Text>
              <Text numberOfLines={2} style={{ color: theme.muted, fontSize: 12, marginTop: 4 }}>{item.body}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {/* Recent Words */}
      {recentWords.length > 0 ? (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>From My Words</Text>
            <TouchableOpacity onPress={() => onNavigate('words')}>
              <Text style={{ color: theme.accent, fontSize: 12, fontWeight: '600' }}>Open</Text>
            </TouchableOpacity>
          </View>
          {recentWords.slice(0, 2).map((w) => (
            <View key={w.id} style={[styles.memoryBox, { backgroundColor: theme.surface2, borderColor: theme.border }]}>
              <Text style={{ color: theme.accent, fontSize: 11, textTransform: 'uppercase' }}>{w.subtype}</Text>
              <Text style={{ color: theme.text, fontSize: 14, fontWeight: '600', marginTop: 2 }}>{w.title}</Text>
              <Text numberOfLines={3} style={{ color: theme.text, fontSize: 13, marginTop: 4, opacity: 0.85 }}>
                {w.body}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 120 },
  dateLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1.5 },
  heading: { fontSize: 24, fontWeight: '700', marginTop: 4, marginBottom: 16 },
  card: { borderRadius: 18, borderWidth: 1, padding: 16, marginBottom: 14 },
  cardTitle: { fontSize: 15, fontWeight: '700', marginBottom: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  addRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  input: { flex: 1, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14 },
  addBtn: { borderRadius: 12, width: 42, alignItems: 'center', justifyContent: 'center' },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },
  itemText: { flex: 1, fontSize: 14 },
  streakBadge: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  textarea: { borderWidth: 1, borderRadius: 12, padding: 12, fontSize: 14, minHeight: 80, marginBottom: 10 },
  pillBtn: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8 },
  goalBox: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 8 },
  track: { height: 6, borderRadius: 999, marginTop: 8, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999 },
  memoryBox: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 8 },
});
