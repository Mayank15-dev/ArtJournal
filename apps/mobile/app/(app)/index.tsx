import { useAuth } from '@clerk/clerk-expo';
import { useRouter } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EntryCard } from '@/components/EntryCard';
import { useEntries } from '@/hooks/useEntries';
import { theme } from '@/theme';

export default function Journal() {
  const router = useRouter();
  const { signOut } = useAuth();
  const { data: entries, isLoading, isError, refetch, isRefetching } = useEntries();

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>Journal</Text>
        <Pressable onPress={() => signOut()} hitSlop={12}>
          <Text style={styles.signOut}>Sign out</Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.colors.accent} />
        </View>
      ) : isError ? (
        <View style={styles.center}>
          <Text style={styles.muted}>Could not load entries.</Text>
          <Pressable onPress={() => refetch()}>
            <Text style={styles.retry}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={entries}
          keyExtractor={(e) => e.id}
          contentContainerStyle={styles.list}
          onRefresh={refetch}
          refreshing={isRefetching}
          renderItem={({ item }) => (
            <EntryCard entry={item} onPress={() => router.push(`/entry/${item.id}`)} />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>Nothing here yet</Text>
              <Text style={styles.muted}>Write your first morning page or poem.</Text>
            </View>
          }
        />
      )}

      <Pressable style={styles.fab} onPress={() => router.push('/entry/new')}>
        <Text style={styles.fabText}>+ New</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.space(3),
    paddingTop: theme.space(2),
    paddingBottom: theme.space(1),
  },
  title: { color: theme.colors.text, fontSize: 30, fontWeight: '700' },
  signOut: { color: theme.colors.muted, fontSize: 14 },
  list: { paddingHorizontal: theme.space(3), paddingBottom: theme.space(12) },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: theme.space(1) },
  muted: { color: theme.colors.muted, fontSize: 15 },
  retry: { color: theme.colors.accent, fontSize: 15, fontWeight: '600', marginTop: theme.space(1) },
  empty: { alignItems: 'center', marginTop: theme.space(10), gap: theme.space(1) },
  emptyTitle: { color: theme.colors.text, fontSize: 18, fontWeight: '600' },
  fab: {
    position: 'absolute',
    right: theme.space(3),
    bottom: theme.space(4),
    backgroundColor: theme.colors.accent,
    paddingHorizontal: theme.space(3),
    paddingVertical: theme.space(2),
    borderRadius: 28,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  fabText: { color: theme.colors.bg, fontWeight: '700', fontSize: 16 },
});
