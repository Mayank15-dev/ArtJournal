import { useSignIn } from '@clerk/clerk-expo';
import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, ErrorText, Field, Screen, Subtitle, Title } from '@/components/ui';
import { useOAuth } from '@/hooks/useOAuth';
import { theme } from '@/theme';

export default function SignIn() {
  const { signIn, setActive, isLoaded } = useSignIn();
  const router = useRouter();
  const oauth = useOAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSignIn() {
    if (!isLoaded) return;
    setBusy(true);
    setError('');
    try {
      const attempt = await signIn.create({ identifier: email, password });
      if (attempt.status === 'complete' && attempt.createdSessionId) {
        await setActive({ session: attempt.createdSessionId });
        router.replace('/');
      } else {
        setError('Additional verification required.');
      }
    } catch (e: unknown) {
      setError(extractClerkError(e));
    } finally {
      setBusy(false);
    }
  }

  async function onOAuth(strategy: 'oauth_google' | 'oauth_apple') {
    setError('');
    try {
      await oauth(strategy);
    } catch (e: unknown) {
      setError(extractClerkError(e));
    }
  }

  return (
    <Screen>
      <Title>Welcome back</Title>
      <Subtitle>Sign in to keep writing.</Subtitle>

      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        textContentType="emailAddress"
        placeholder="you@example.com"
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        placeholder="••••••••"
      />
      <ErrorText>{error}</ErrorText>
      <Button title="Sign in" onPress={onSignIn} loading={busy} disabled={busy} />

      <View style={{ height: theme.space(2) }} />
      <Button title="Continue with Google" variant="ghost" onPress={() => onOAuth('oauth_google')} />
      <Button title="Continue with Apple" variant="ghost" onPress={() => onOAuth('oauth_apple')} />

      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: theme.space(3) }}>
        <Text style={{ color: theme.colors.muted }}>No account? </Text>
        <Link href="/sign-up" style={{ color: theme.colors.accent, fontWeight: '600' }}>
          Sign up
        </Link>
      </View>
    </Screen>
  );
}

export function extractClerkError(e: unknown): string {
  if (e && typeof e === 'object' && 'errors' in e) {
    const errs = (e as { errors?: { message?: string }[] }).errors;
    if (errs?.[0]?.message) return errs[0].message;
  }
  return 'Something went wrong. Try again.';
}
