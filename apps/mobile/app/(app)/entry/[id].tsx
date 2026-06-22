import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import { analyzePage } from '@artjournal/shared/analysis';
import { moodToTokens } from '@artjournal/shared/wallpaper';
import { AnalysisPanel } from '@/components/AnalysisPanel';
import { useDeleteEntry, useEntry, useUpdateEntry } from '@/hooks/useEntries';
import { theme } from '@/theme';

export default function EntryDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: entry, isLoading, isError } = useEntry(id);
  const update = useUpdateEntry();
  const remove = useDeleteEntry();

  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState('');
  useEffect(() => {
    if (entry) setBody(entry.body);
  }, [entry]);

  const mood = useMemo(() => (body.trim() ? analyzePage(body).mood : null), [body]);
  const tint = mood ? moodToTokens(mood).background[0] : theme.colors.surface;

  async function onSave() {
    await update.mutateAsync({ id, body });
    setEditing(false);
  }

  function onDelete() {
    Alert.alert('Delete entry?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await remove.mutateAsync(id);
          router.back();
        },
      },
    ]);
  }

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        <ActivityIndicator color={theme.colors.accent} />
      </SafeAreaView>
    );
  }
  if (isError || !entry) {
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        <Text style={styles.muted}>Entry not found.</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.link}>Back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.headerBtn}>Back</Text>
        </Pressable>
        <View style={styles.headerRight}>
          {editing ? (
            <Pressable onPress={onSave} disabled={update.isPending} hitSlop={12}>
              <Text style={[styles.headerBtn, styles.accent]}>
                {update.isPending ? 'Saving…' : 'Save'}
              </Text>
            </Pressable>
          ) : (
            <Pressable onPress={() => setEditing(true)} hitSlop={12}>
              <Text style={[styles.headerBtn, styles.accent]}>Edit</Text>
            </Pressable>
          )}
          <Pressable onPress={onDelete} hitSlop={12}>
            <Text style={[styles.headerBtn, styles.danger]}>Delete</Text>
          </Pressable>
        </View>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={[styles.moodBar, { backgroundColor: tint }]}>
            <Text style={styles.moodText}>
              {entry.type === 'poem' ? 'Poem' : 'Page'}
              {mood ? ` · ${mood.label}` : ''}
            </Text>
          </View>

          {editing ? (
            <TextInput
              style={styles.input}
              multiline
              autoFocus
              value={body}
              onChangeText={setBody}
            />
          ) : (
            <>
              <Text style={styles.reader}>{entry.body}</Text>
              <AnalysisPanel entry={entry} />
              <Pressable style={styles.wallpaperBtn} onPress={() => router.push(`/wallpaper/${id}`)}>
                <Text style={styles.wallpaperBtnText}>Make wallpaper</Text>
              </Pressable>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  center: { alignItems: 'center', justifyContent: 'center', gap: theme.space(1) },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: theme.space(3),
    paddingVertical: theme.space(2),
  },
  headerRight: { flexDirection: 'row', gap: theme.space(2.5) },
  headerBtn: { color: theme.colors.muted, fontSize: 16 },
  accent: { color: theme.colors.accent, fontWeight: '700' },
  danger: { color: theme.colors.danger },
  content: { padding: theme.space(3), gap: theme.space(2) },
  moodBar: { borderRadius: theme.radius, paddingVertical: theme.space(1.25), paddingHorizontal: theme.space(2) },
  moodText: { color: theme.colors.text, fontSize: 13 },
  input: { minHeight: 320, color: theme.colors.text, fontSize: 18, lineHeight: 27, textAlignVertical: 'top' },
  reader: { color: theme.colors.text, fontSize: 18, lineHeight: 28 },
  wallpaperBtn: {
    marginTop: theme.space(3),
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radius,
    paddingVertical: theme.space(2),
    alignItems: 'center',
  },
  wallpaperBtnText: { color: theme.colors.bg, fontSize: 16, fontWeight: '700' },
  muted: { color: theme.colors.muted, fontSize: 15 },
  link: { color: theme.colors.accent, fontSize: 15, fontWeight: '600' },
});
