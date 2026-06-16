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
  const [code, setCode] = useState('');
  const [pendingCode, setPendingCode] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function complete(createdSessionId: string) {
    if (!setActive) return;
    await setActive({ session: createdSessionId });
    router.replace('/');
  }

  async function onSignIn() {
    if (!isLoaded) return;
    setBusy(true);
    setError('');
    try {
      const attempt = await signIn.create({ identifier: email, password });
      console.log('[signin] status', attempt.status, JSON.stringify(attempt.supportedFirstFactors));

      if (attempt.status === 'complete' && attempt.createdSessionId) {
        await complete(attempt.createdSessionId);
        return;
      }

      if (attempt.status === 'needs_first_factor') {
        // Instance wants an email code (passwordless / verification at sign-in).
        const emailFactor = attempt.supportedFirstFactors?.find(
          (f): f is Extract<typeof f, { strategy: 'email_code' }> => f.strategy === 'email_code',
        );
        if (emailFactor) {
          await signIn.prepareFirstFactor({
            strategy: 'email_code',
            emailAddressId: emailFactor.emailAddressId,
          });
          setPendingCode(true);
          return;
        }
        setError('This account needs a sign-in method that is not enabled in the app.');
        return;
      }

      if (attempt.status === 'needs_second_factor') {
        setError('Two-factor is enabled on this account. Disable MFA in Clerk for the dry run.');
        return;
      }

      setError(`Sign-in returned status "${attempt.status}".`);
    } catch (e: unknown) {
      console.log('[signin] error', JSON.stringify(e, Object.getOwnPropertyNames(e ?? {})));
      setError(extractClerkError(e));
    } finally {
      setBusy(false);
    }
  }

  async function onVerifyCode() {
    if (!isLoaded) return;
    setBusy(true);
    setError('');
    try {
      const attempt = await signIn.attemptFirstFactor({ strategy: 'email_code', code });
      if (attempt.status === 'complete' && attempt.createdSessionId) {
        await complete(attempt.createdSessionId);
      } else {
        setError('Invalid code. Try again.');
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

  if (pendingCode) {
    return (
      <Screen>
        <Title>Enter code</Title>
        <Subtitle>We sent a 6-digit code to {email}.</Subtitle>
        <Field
          label="Verification code"
          value={code}
          onChangeText={setCode}
          keyboardType="number-pad"
          placeholder="123456"
        />
        <ErrorText>{error}</ErrorText>
        <Button title="Verify & sign in" onPress={onVerifyCode} loading={busy} disabled={busy} />
      </Screen>
    );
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
