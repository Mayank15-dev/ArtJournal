import { useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { PageMetrics, SmileAnalysis } from '@artjournal/shared';
import { analyzePage } from '@artjournal/shared/analysis';
import { moodToTokens } from '@artjournal/shared/wallpaper';
import { useAnalyze, useEntryAnalysis } from '@/hooks/useAnalysis';
import type { Entry } from '@/hooks/useEntries';
import { theme } from '@/theme';

const pct = (n: number) => `${Math.round(n * 100)}%`;

export function AnalysisPanel({ entry }: { entry: Entry }) {
  // On-device analysis: instant, private, offline (always available).
  const local = useMemo(() => analyzePage(entry.body), [entry.body]);
  const tint = moodToTokens(local.mood).background[0];

  const saved = useEntryAnalysis(entry.id);
  const analyze = useAnalyze(entry.id);
  const smile = saved.data?.smile;

  return (
    <View style={styles.panel}>
      <Text style={styles.heading}>Analysis</Text>

      <View style={[styles.moodRow, { backgroundColor: tint }]}>
        <Text style={styles.moodLabel}>{local.mood.label}</Text>
        <Text style={styles.moodMeta}>
          valence {local.mood.valence.toFixed(2)} · arousal {local.mood.arousal.toFixed(2)} ·
          intensity {local.mood.intensity.toFixed(2)}
        </Text>
      </View>

      {entry.type === 'page' ? (
        <Metrics m={local.metrics!} />
      ) : (
        <PoemAnalysis
          smile={smile}
          loading={saved.isLoading}
          pending={analyze.isPending}
          degraded={analyze.data?.degraded}
          error={analyze.isError ? (analyze.error as Error).message : undefined}
          onAnalyze={() => analyze.mutate(true)}
        />
      )}
    </View>
  );
}

function Metrics({ m }: { m: PageMetrics }) {
  const rows: [string, string][] = [
    ['Words', String(m.wordCount)],
    ['Sentences', String(m.sentenceVariety.sentenceCount)],
    ['Sentence variety', m.sentenceVariety.lengthVariance.toFixed(1)],
    ['Fragments', pct(m.sentenceVariety.fragmentRatio)],
    ['Vocabulary richness', pct(m.vocabulary.typeTokenRatio)],
    ['Avg word length', m.vocabulary.avgWordLength.toFixed(1)],
    ['ALL-CAPS words', pct(m.capitalization.allCapsRatio)],
    ['Lowercase openings', pct(m.capitalization.lowercaseStartRatio)],
    ['Exclamation / sentence', m.punctuation.exclamationDensity.toFixed(2)],
    ['Ellipses', String(m.punctuation.ellipsis)],
  ];
  return (
    <View style={styles.metrics}>
      {rows.map(([k, v]) => (
        <View key={k} style={styles.metricRow}>
          <Text style={styles.metricKey}>{k}</Text>
          <Text style={styles.metricVal}>{v}</Text>
        </View>
      ))}
    </View>
  );
}

function PoemAnalysis({
  smile,
  loading,
  pending,
  degraded,
  error,
  onAnalyze,
}: {
  smile?: SmileAnalysis;
  loading: boolean;
  pending: boolean;
  degraded?: boolean;
  error?: string;
  onAnalyze: () => void;
}) {
  if (loading) return <ActivityIndicator color={theme.colors.accent} style={{ marginTop: 12 }} />;

  if (pending) {
    return (
      <View style={styles.pending}>
        <ActivityIndicator color={theme.colors.accent} />
        <Text style={styles.pendingText}>
          Analyzing… this can take up to a few minutes on local models.
        </Text>
      </View>
    );
  }

  if (smile) {
    const fields: [string, string][] = [
      ['Structure', smile.structure],
      ['Meaning', smile.meaning],
      ['Imagery', smile.imagery],
      ['Language', smile.language],
      ['Effect', smile.effect],
    ];
    return (
      <View style={styles.smile}>
        {fields.map(([k, v]) => (
          <View key={k} style={styles.smileField}>
            <Text style={styles.smileKey}>{k}</Text>
            <Text style={styles.smileVal}>{v}</Text>
          </View>
        ))}
        {!!smile.imageryTags.length && (
          <Text style={styles.tags}>{smile.imageryTags.join(' · ')}</Text>
        )}
      </View>
    );
  }

  return (
    <View style={styles.cta}>
      <Text style={styles.ctaNote}>
        Deep SMILE analysis sends this poem to your configured model. The on-device mood above
        stays private.
      </Text>
      {degraded && (
        <Text style={styles.degraded}>Deep analysis was unavailable — showing on-device mood.</Text>
      )}
      {!!error && <Text style={styles.degraded}>{error}</Text>}
      <Pressable style={styles.ctaBtn} onPress={onAnalyze}>
        <Text style={styles.ctaBtnText}>{error ? 'Retry analysis' : 'Analyze deeply (SMILE)'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { marginTop: theme.space(3), gap: theme.space(1.5) },
  heading: { color: theme.colors.text, fontSize: 18, fontWeight: '700' },
  moodRow: { borderRadius: theme.radius, padding: theme.space(2), gap: 2 },
  moodLabel: { color: theme.colors.text, fontSize: 16, fontWeight: '700', textTransform: 'capitalize' },
  moodMeta: { color: theme.colors.text, opacity: 0.85, fontSize: 12 },
  metrics: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.space(2),
  },
  metricRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  metricKey: { color: theme.colors.muted, fontSize: 14 },
  metricVal: { color: theme.colors.text, fontSize: 14, fontWeight: '600' },
  smile: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.space(2),
    gap: theme.space(1.5),
  },
  smileField: { gap: 2 },
  smileKey: {
    color: theme.colors.accent,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  smileVal: { color: theme.colors.text, fontSize: 15, lineHeight: 21 },
  tags: { color: theme.colors.muted, fontSize: 13, fontStyle: 'italic' },
  pending: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(1.5),
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.space(2),
  },
  pendingText: { color: theme.colors.muted, fontSize: 13, flex: 1 },
  cta: { gap: theme.space(1.5) },
  ctaNote: { color: theme.colors.muted, fontSize: 13, lineHeight: 19 },
  degraded: { color: theme.colors.danger, fontSize: 13 },
  ctaBtn: {
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radius,
    paddingVertical: theme.space(2),
    alignItems: 'center',
  },
  ctaBtnText: { color: theme.colors.bg, fontWeight: '700', fontSize: 15 },
});
