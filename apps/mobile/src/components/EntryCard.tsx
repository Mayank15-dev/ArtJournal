import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { analyzePage } from '@artjournal/shared/analysis';
import { moodToTokens } from '@artjournal/shared/wallpaper';
import type { Entry } from '@/hooks/useEntries';
import { theme } from '@/theme';

/** History card. Mood is computed on-device from the body for an instant tint. */
export function EntryCard({ entry, onPress }: { entry: Entry; onPress: () => void }) {
  const { mood, tint } = useMemo(() => {
    const m = analyzePage(entry.body).mood;
    return { mood: m, tint: moodToTokens(m).background[0] };
  }, [entry.body]);

  const snippet = entry.body.trim().replace(/\s+/g, ' ').slice(0, 90);
  const date = new Date(entry.createdAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });

  return (
    <Pressable onPress={onPress} style={styles.card}>
      <View style={[styles.moodDot, { backgroundColor: tint }]} />
      <View style={styles.body}>
        <View style={styles.row}>
          <Text style={styles.badge}>{entry.type === 'poem' ? 'Poem' : 'Page'}</Text>
          <Text style={styles.meta}>
            {date} · {mood.label}
          </Text>
        </View>
        <Text style={styles.snippet} numberOfLines={2}>
          {snippet || 'Untitled'}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: theme.space(1.5),
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius,
    padding: theme.space(2),
    marginBottom: theme.space(1.5),
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  moodDot: { width: 10, height: 10, borderRadius: 5, marginTop: 6 },
  body: { flex: 1, gap: theme.space(0.5) },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: {
    color: theme.colors.accent,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  meta: { color: theme.colors.muted, fontSize: 12 },
  snippet: { color: theme.colors.text, fontSize: 15, lineHeight: 21 },
});
