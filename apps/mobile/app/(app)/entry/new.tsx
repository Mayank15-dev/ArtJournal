import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { EntryType } from '@artjournal/shared';
import { analyzePage } from '@artjournal/shared/analysis';
import { moodToTokens } from '@artjournal/shared/wallpaper';
import { SegmentedToggle } from '@/components/SegmentedToggle';
import { ErrorText } from '@/components/ui';
import { useCreateEntry } from '@/hooks/useEntries';
import { clearDraft, loadDraft, saveDraft } from '@/lib/drafts';
import { theme } from '@/theme';

const DRAFT_ID = 'new';

export default function NewEntry() {
  const router = useRouter();
  const create = useCreateEntry();

  const [type, setType] = useState<EntryType>('page');
  const [body, setBody] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');

  // Restore an unsaved draft (R8).
  useEffect(() => {
    loadDraft(DRAFT_ID).then((d) => {
      if (d) {
        setType(d.type);
        setBody(d.body);
      }
      setLoaded(true);
    });
  }, []);

  // Debounced autosave so nothing is lost offline or on crash (R8).
  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => void saveDraft(DRAFT_ID, { type, body }), 500);
    return () => clearTimeout(t);
  }, [type, body, loaded]);

  const mood = useMemo(() => (body.trim() ? analyzePage(body).mood : null), [body]);
  const tint = mood ? moodToTokens(mood).background[0] : theme.colors.surface;

  async function onSave() {
    if (!body.trim()) return;
    setError('');
    try {
      await create.mutateAsync({ type, body });
      await clearDraft(DRAFT_ID);
      router.back();
    } catch {
      setError('Could not save. Your draft is kept locally — try again.');
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.headerBtn}>Cancel</Text>
        </Pressable>
        <Pressable onPress={onSave} hitSlop={12} disabled={!body.trim() || create.isPending}>
          <Text style={[styles.headerBtn, styles.save, (!body.trim() || create.isPending) && styles.disabled]}>
            {create.isPending ? 'Saving…' : 'Save'}
          </Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <SegmentedToggle
            value={type}
            onChange={setType}
            options={[
              { label: 'Morning page', value: 'page' },
              { label: 'Poetry', value: 'poem' },
            ]}
          />

          <View style={[styles.moodBar, { backgroundColor: tint }]}>
            <Text style={styles.moodText}>
              {mood ? `${mood.label} · valence ${mood.valence.toFixed(2)}` : 'start writing…'}
            </Text>
          </View>

          <TextInput
            style={styles.input}
            multiline
            autoFocus
            value={body}
            onChangeText={setBody}
            placeholder={type === 'poem' ? 'Write your poem…' : 'What is on your mind this morning?'}
            placeholderTextColor={theme.colors.muted}
          />
          <ErrorText>{error}</ErrorText>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: theme.space(3),
    paddingVertical: theme.space(2),
  },
  headerBtn: { color: theme.colors.muted, fontSize: 16 },
  save: { color: theme.colors.accent, fontWeight: '700' },
  disabled: { opacity: 0.4 },
  content: { padding: theme.space(3), gap: theme.space(2) },
  moodBar: { borderRadius: theme.radius, paddingVertical: theme.space(1.25), paddingHorizontal: theme.space(2) },
  moodText: { color: theme.colors.text, fontSize: 13 },
  input: {
    minHeight: 320,
    color: theme.colors.text,
    fontSize: 18,
    lineHeight: 27,
    textAlignVertical: 'top',
  },
});
