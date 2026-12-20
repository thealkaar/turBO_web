import { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  AppState,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Speech from 'expo-speech';
import { mobileApi } from '../api';
import { useKeyboardHeight } from '../hooks/useKeyboardHeight';

const VOICE_STORAGE_KEY = 'divshi_voice_id';

const QUICK_COMMANDS = [
  'Show my pending tasks',
  'My habits',
  'Show my shayaris',
  'Open timeline',
  'On this day',
];

function cleanTextForSpeech(text) {
  return String(text || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*•✓○]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F\u200D]/gu, '')
    .replace(/[*#_~`>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function DivshiFloatingButton({ theme, hideFab = false, onNavigate, onRefresh }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [speakReplies, setSpeakReplies] = useState(true);
  const [voices, setVoices] = useState([]);
  const [selectedVoiceId, setSelectedVoiceId] = useState('');
  const [showVoicePicker, setShowVoicePicker] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: "Hey! I'm Divshi. Use your keyboard mic or type a command — I can add tasks, habits, shayaris, memories, mark things done, or open any screen.",
    },
  ]);

  const inputRef = useRef(null);
  const scrollRef = useRef(null);
  const keyboardHeight = useKeyboardHeight();

  function stopSpeaking() {
    try {
      Speech.stop();
    } catch {
      // ignore speech stop errors
    }
  }

  function speak(text, overrideVoiceId) {
    if (!speakReplies) return;
    const spokenText = cleanTextForSpeech(text);
    if (!spokenText) return;
    const activeId = overrideVoiceId !== undefined ? overrideVoiceId : selectedVoiceId;
    const voiceObj = voices.find((v) => v.identifier === activeId);
    try {
      Speech.stop();
      Speech.speak(spokenText, {
        language: voiceObj?.language || 'en-IN',
        voice: voiceObj?.identifier || undefined,
        rate: 1.05,
        pitch: 1.08,
      });
    } catch {
      // ignore speech errors
    }
  }

  useEffect(() => {
    let mounted = true;
    async function loadVoices() {
      try {
        const [available, savedId] = await Promise.all([
          Speech.getAvailableVoicesAsync(),
          AsyncStorage.getItem(VOICE_STORAGE_KEY),
        ]);
        if (!mounted) return;
        const sorted = [...(available || [])].sort((a, b) => {
          const aEn = /^en|^hi/i.test(a.language || '') ? 0 : 1;
          const bEn = /^en|^hi/i.test(b.language || '') ? 0 : 1;
          if (aEn !== bEn) return aEn - bEn;
          return (a.name || a.identifier || '').localeCompare(b.name || b.identifier || '');
        });
        setVoices(sorted);
        if (savedId && sorted.some((v) => v.identifier === savedId)) {
          setSelectedVoiceId(savedId);
        }
      } catch {
        // ignore voice discovery errors
      }
    }
    loadVoices();
    return () => {
      mounted = false;
    };
  }, []);

  async function selectVoice(identifier) {
    setSelectedVoiceId(identifier);
    try {
      await AsyncStorage.setItem(VOICE_STORAGE_KEY, identifier);
    } catch {
      // ignore storage errors
    }
    speak("Hi! I'm Divshi, apki dost.", identifier);
  }

  useEffect(() => {
    if (!open || !speakReplies) {
      stopSpeaking();
    }
  }, [open, speakReplies]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active') {
        stopSpeaking();
      }
    });
    return () => {
      sub.remove();
      stopSpeaking();
    };
  }, []);

  async function runCommand(raw) {
    const cmd = (raw ?? input).trim();
    if (!cmd || loading) return;
    setMessages((prev) => [...prev, { role: 'user', text: cmd }]);
    setInput('');
    setLoading(true);
    try {
      const res = await mobileApi.divshiCommand(cmd);
      setMessages((prev) => [...prev, { role: 'assistant', text: res.answer }]);
      speak(res.answer);
      if (res.refresh) onRefresh?.();
      if (res.navigateTo) {
        onNavigate?.(res.navigateTo === 'privacy' ? 'settings' : res.navigateTo);
      }
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'assistant', text: `Error: ${err.message}` }]);
    } finally {
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollToEnd?.({ animated: true }), 80);
    }
  }

  return (
    <>
      {!hideFab ? (
        <TouchableOpacity
          onPress={() => setOpen(true)}
          activeOpacity={0.88}
          style={[styles.fab, { backgroundColor: theme.accent }]}
        >
          <Ionicons name="sparkles" size={18} color="#111" />
          <Text style={styles.fabLabel}>Divshi</Text>
        </TouchableOpacity>
      ) : null}

      <Modal
        visible={open}
        animationType="slide"
        transparent
        onRequestClose={() => {
          stopSpeaking();
          setOpen(false);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[
            styles.backdrop,
            Platform.OS === 'android' && keyboardHeight > 0 && { paddingTop: 40, paddingBottom: 12 },
          ]}
        >
          <View
            style={[
              styles.sheet,
              { backgroundColor: theme.surface, borderColor: theme.border },
              keyboardHeight > 0 ? { flex: 1, height: undefined } : null,
            ]}
          >
            <View style={[styles.header, { borderBottomColor: theme.border }]}>
              <View style={styles.headerLeft}>
                <View style={[styles.avatar, { backgroundColor: theme.accent }]}>
                  <Ionicons name="sparkles" size={16} color="#111" />
                </View>
                <View>
                  <Text style={[styles.title, { color: theme.text }]}>Divshi</Text>
                  <Text style={{ color: theme.muted, fontSize: 11 }}>Apki Dost</Text>
                </View>
              </View>
              <View style={styles.headerActions}>
                <TouchableOpacity onPress={() => setShowVoicePicker((s) => !s)} hitSlop={8}>
                  <Ionicons
                    name="options-outline"
                    size={20}
                    color={showVoicePicker ? theme.accent : theme.muted}
                  />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setSpeakReplies((s) => !s)} hitSlop={8}>
                  <Ionicons
                    name={speakReplies ? 'volume-high-outline' : 'volume-mute-outline'}
                    size={21}
                    color={speakReplies ? theme.accent : theme.muted}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    stopSpeaking();
                    setOpen(false);
                  }}
                  hitSlop={8}
                >
                  <Ionicons name="close" size={22} color={theme.muted} />
                </TouchableOpacity>
              </View>
            </View>

            {showVoicePicker ? (
              <View style={[styles.voicePickerBox, { borderBottomColor: theme.border, backgroundColor: theme.surface2 }]}>
                <Text style={{ color: theme.muted, fontSize: 11, fontWeight: '600', marginBottom: 6 }}>
                  Select Divshi Voice ({voices.length} available)
                </Text>
                <ScrollView style={{ maxHeight: 130 }} nestedScrollEnabled>
                  <TouchableOpacity
                    onPress={() => selectVoice('')}
                    style={[
                      styles.voiceItem,
                      !selectedVoiceId && { backgroundColor: theme.accentSoft, borderColor: theme.accent },
                    ]}
                  >
                    <Text style={{ color: !selectedVoiceId ? theme.accent : theme.text, fontSize: 12 }}>
                      System Default (en-IN)
                    </Text>
                  </TouchableOpacity>
                  {voices.map((v) => {
                    const active = selectedVoiceId === v.identifier;
                    return (
                      <TouchableOpacity
                        key={v.identifier}
                        onPress={() => selectVoice(v.identifier)}
                        style={[
                          styles.voiceItem,
                          active && { backgroundColor: theme.accentSoft, borderColor: theme.accent },
                        ]}
                      >
                        <Text style={{ color: active ? theme.accent : theme.text, fontSize: 12 }} numberOfLines={1}>
                          {v.name || v.identifier} ({v.language})
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            ) : null}

            <ScrollView
              ref={scrollRef}
              style={styles.messages}
              contentContainerStyle={{ paddingBottom: 10 }}
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={() => scrollRef.current?.scrollToEnd?.({ animated: true })}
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
                  <Text style={{ color: m.role === 'user' ? '#111' : theme.text, fontSize: 13.5, lineHeight: 19 }}>
                    {m.text}
                  </Text>
                </View>
              ))}
              {loading ? (
                <Text style={{ color: theme.muted, fontSize: 12, marginTop: 4 }}>Divshi is working...</Text>
              ) : null}
            </ScrollView>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.chipsScroll}
              keyboardShouldPersistTaps="handled"
            >
              {QUICK_COMMANDS.map((cmd) => (
                <TouchableOpacity
                  key={cmd}
                  onPress={() => runCommand(cmd)}
                  style={[styles.chip, { borderColor: theme.border, backgroundColor: theme.surface2 }]}
                >
                  <Text style={{ color: theme.text, fontSize: 11 }}>{cmd}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={[styles.inputRow, { borderTopColor: theme.border }]}>
              <TouchableOpacity
                onPress={() => {
                  stopSpeaking();
                  inputRef.current?.focus();
                }}
                style={[styles.micBtn, { borderColor: theme.border, backgroundColor: theme.surface2 }]}
                accessibilityLabel="Focus input for voice dictation"
              >
                <Ionicons name="mic-outline" size={18} color={theme.accent} />
              </TouchableOpacity>
              <TextInput
                ref={inputRef}
                value={input}
                onChangeText={setInput}
                placeholder='Say or type "add task..."'
                placeholderTextColor={theme.muted}
                style={[styles.input, { color: theme.text, borderColor: theme.border }]}
                onSubmitEditing={() => runCommand()}
                returnKeyType="send"
              />
              <TouchableOpacity
                onPress={() => runCommand()}
                disabled={loading || !input.trim()}
                style={[styles.sendBtn, { backgroundColor: theme.accent, opacity: loading || !input.trim() ? 0.5 : 1 }]}
              >
                <Ionicons name="send" size={16} color="#111" />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 16,
    bottom: Platform.OS === 'ios' ? 88 : 74,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 999,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 5,
    zIndex: 50,
  },
  fabLabel: {
    color: '#111',
    fontSize: 13,
    fontWeight: '700',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    height: '72%',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  voicePickerBox: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  voiceItem: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 4,
  },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  messages: {
    flex: 1,
    paddingHorizontal: 14,
    paddingTop: 12,
  },
  bubble: {
    maxWidth: '86%',
    borderRadius: 16,
    paddingHorizontal: 13,
    paddingVertical: 9,
    marginBottom: 8,
  },
  chipsScroll: {
    maxHeight: 38,
    paddingHorizontal: 12,
    marginBottom: 6,
  },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 6,
    marginRight: 7,
    alignSelf: 'center',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    paddingBottom: Platform.OS === 'ios' ? 22 : 12,
    borderTopWidth: 1,
  },
  micBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
