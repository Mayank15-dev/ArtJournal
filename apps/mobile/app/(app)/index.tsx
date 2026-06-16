import { useAuth, useUser } from '@clerk/clerk-expo';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { analyzePage } from '@artjournal/shared/analysis';
import { moodToTokens } from '@artjournal/shared/wallpaper';
import { Button, Screen, Title } from '@/components/ui';
import { useApi, type Profile } from '@/hooks/useApi';
import { theme } from '@/theme';

export default function Home() {
  const { signOut } = useAuth();
  const { user } = useUser();
  const api = useApi();

  // Proves the Clerk token verifies against the API and the profile exists (R5).
  const { data, isLoading, isError } = useQuery({
    queryKey: ['me'],
    queryFn: () => api<{ profile: Profile }>('/api/me'),
  });

  const [text, setText] = useState('Today felt calm and bright. I am grateful.');
  const { mood, tokens } = useMemo(() => {
    const analysis = analyzePage(text);
    return { mood: analysis.mood, tokens: moodToTokens(analysis.mood) };
  }, [text]);

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: theme.space(4) }}>
        <Title>Good morning</Title>
        <Text style={styles.muted}>
          {user?.primaryEmailAddress?.emailAddress ?? 'signed in'}
        </Text>
        <Text style={styles.muted}>
          {isLoading ? 'syncing profile…' : isError ? 'profile sync failed' : `profile ${data?.profile.id.slice(0, 8)}…`}
        </Text>

        <View style={[styles.card, { backgroundColor: tokens.background[0] }]}>
          <Text style={[styles.cardLabel, { color: tokens.textColor }]}>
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
          <Text style={[styles.hint, { color: tokens.accentColor }]}>live on-device analysis</Text>
        </View>

        <Button title="Sign out" variant="ghost" onPress={() => signOut()} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  muted: { color: theme.colors.muted, fontSize: 14 },
  card: { borderRadius: theme.radius, padding: theme.space(2), marginVertical: theme.space(3), gap: theme.space(1.5) },
  cardLabel: { fontSize: 13, opacity: 0.9 },
  input: {
    minHeight: 140,
    borderWidth: 1,
    borderRadius: 12,
    padding: theme.space(2),
    fontSize: 18,
    textAlignVertical: 'top',
  },
  hint: { fontSize: 12 },
});
