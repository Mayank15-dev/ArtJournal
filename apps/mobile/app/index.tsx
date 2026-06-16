import { useMemo, useState } from 'react';
import { SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
// Import only client-safe subpaths — the root barrel pulls in the Drizzle
// schema (Node-oriented) which must never enter the mobile bundle.
import { analyzePage } from '@artjournal/shared/analysis';
import { moodToTokens } from '@artjournal/shared/wallpaper';

/**
 * Phase 0 home screen: proves the shared on-device analysis + token mapper run
 * inside React Native. Auth and the real editor land in Phases 1-2.
 */
export default function Home() {
  const [text, setText] = useState('Today felt calm and bright. I am grateful.');
  const { mood, tokens } = useMemo(() => {
    const analysis = analyzePage(text);
    return { mood: analysis.mood, tokens: moodToTokens(analysis.mood) };
  }, [text]);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: tokens.background[0] }]}>
      <View style={styles.body}>
        <Text style={[styles.title, { color: tokens.textColor }]}>ArtJournal</Text>
        <Text style={[styles.subtitle, { color: tokens.textColor }]}>
          mood: {mood.label} · valence {mood.valence.toFixed(2)} · arousal {mood.arousal.toFixed(2)}
        </Text>
        <TextInput
          style={[styles.input, { color: tokens.textColor, borderColor: tokens.accentColor }]}
          multiline
          value={text}
          onChangeText={setText}
          placeholder="Write a few lines…"
          placeholderTextColor="#999"
        />
        <Text style={[styles.hint, { color: tokens.accentColor }]}>
          live on-device analysis (no network)
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { flex: 1, padding: 24, justifyContent: 'center', gap: 16 },
  title: { fontSize: 40, fontWeight: '700' },
  subtitle: { fontSize: 14, opacity: 0.9 },
  input: {
    minHeight: 140,
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    fontSize: 18,
    textAlignVertical: 'top',
  },
  hint: { fontSize: 12 },
});
