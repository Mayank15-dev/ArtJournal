import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  type PressableProps,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '@/theme';

export function Screen({ children }: { children: ReactNode }) {
  return <SafeAreaView style={styles.screen}>{children}</SafeAreaView>;
}

export function Title({ children }: { children: ReactNode }) {
  return <Text style={styles.title}>{children}</Text>;
}

export function Subtitle({ children }: { children: ReactNode }) {
  return <Text style={styles.subtitle}>{children}</Text>;
}

export function Field({ label, ...rest }: { label: string } & TextInputProps) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        placeholderTextColor={theme.colors.muted}
        autoCapitalize="none"
        {...rest}
      />
    </View>
  );
}

export function Button({
  title,
  loading,
  variant = 'primary',
  ...rest
}: { title: string; loading?: boolean; variant?: 'primary' | 'ghost' } & PressableProps) {
  const isGhost = variant === 'ghost';
  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        isGhost && styles.buttonGhost,
        pressed && { opacity: 0.8 },
        rest.disabled && { opacity: 0.5 },
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={isGhost ? theme.colors.text : theme.colors.bg} />
      ) : (
        <Text style={[styles.buttonText, isGhost && styles.buttonTextGhost]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return <Text style={styles.error}>{children}</Text>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.bg, padding: theme.space(3) },
  title: { color: theme.colors.text, fontSize: 32, fontWeight: '700', marginBottom: theme.space(1) },
  subtitle: { color: theme.colors.muted, fontSize: 15, marginBottom: theme.space(3) },
  fieldWrap: { marginBottom: theme.space(2) },
  label: { color: theme.colors.muted, fontSize: 13, marginBottom: theme.space(0.5) },
  input: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius,
    padding: theme.space(2),
    color: theme.colors.text,
    fontSize: 16,
  },
  button: {
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radius,
    paddingVertical: theme.space(2),
    alignItems: 'center',
    marginTop: theme.space(1),
  },
  buttonGhost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: theme.colors.border },
  buttonText: { color: theme.colors.bg, fontSize: 16, fontWeight: '700' },
  buttonTextGhost: { color: theme.colors.text },
  error: { color: theme.colors.danger, fontSize: 14, marginTop: theme.space(1) },
});
