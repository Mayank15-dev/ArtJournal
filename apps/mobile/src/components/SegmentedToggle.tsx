import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '@/theme';

export function SegmentedToggle<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.wrap}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={[styles.segment, active && styles.segmentActive]}
          >
            <Text style={[styles.label, active && styles.labelActive]}>{opt.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius,
    padding: 4,
    gap: 4,
  },
  segment: { flex: 1, paddingVertical: theme.space(1.25), alignItems: 'center', borderRadius: theme.radius - 4 },
  segmentActive: { backgroundColor: theme.colors.accent },
  label: { color: theme.colors.muted, fontWeight: '600' },
  labelActive: { color: theme.colors.bg },
});
