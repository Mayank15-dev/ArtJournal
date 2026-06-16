import { useSignUp } from '@clerk/clerk-expo';
import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, ErrorText, Field, Screen, Subtitle, Title } from '@/components/ui';
import { theme } from '@/theme';
import { extractClerkError } from './sign-in';

export default function SignUp() {
  const { signUp, setActive, isLoaded } = useSignUp();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [pendingVerification, setPending] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onCreate() {
    if (!isLoaded) return;
    setBusy(true);
    setError('');
    try {
      await signUp.create({ emailAddress: email, password });
      await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
      setPending(true);
    } catch (e: unknown) {
      setError(extractClerkError(e));
    } finally {
      setBusy(false);
    }
  }

  async function onVerify() {
    if (!isLoaded) return;
    setBusy(true);
    setError('');
    try {
      const attempt = await signUp.attemptEmailAddressVerification({ code });
      // Log the full attempt so the true blocker is visible in Metro.
      console.log('[signup] verify attempt', JSON.stringify(attempt, null, 2));
      if (attempt.status === 'complete' && attempt.createdSessionId) {
        await setActive({ session: attempt.createdSessionId });
        router.replace('/');
      } else if (attempt.status === 'missing_requirements') {
        // Clerk instance requires more than email+password (e.g. username).
        const missing = [...attempt.missingFields, ...attempt.unverifiedFields].join(', ');
        setError(`Account needs more info (${missing || 'unknown'}). Disable these in Clerk → User & Authentication.`);
      } else {
        setError(`Verification returned status "${attempt.status}". Check the code and try again.`);
      }
    } catch (e: unknown) {
      console.log('[signup] verify error', JSON.stringify(e, Object.getOwnPropertyNames(e ?? {})));
      setError(extractClerkError(e));
    } finally {
      setBusy(false);
    }
  }

  if (pendingVerification) {
    return (
      <Screen>
        <Title>Check your email</Title>
        <Subtitle>We sent a 6-digit code to {email}.</Subtitle>
        <Field
          label="Verification code"
          value={code}
          onChangeText={setCode}
          keyboardType="number-pad"
          placeholder="123456"
        />
        <ErrorText>{error}</ErrorText>
        <Button title="Verify & continue" onPress={onVerify} loading={busy} disabled={busy} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Title>Create account</Title>
      <Subtitle>Start turning your words into wallpapers.</Subtitle>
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
        placeholder="At least 8 characters"
      />
      <ErrorText>{error}</ErrorText>
      <Button title="Sign up" onPress={onCreate} loading={busy} disabled={busy} />

      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: theme.space(3) }}>
        <Text style={{ color: theme.colors.muted }}>Have an account? </Text>
        <Link href="/sign-in" style={{ color: theme.colors.accent, fontWeight: '600' }}>
          Sign in
        </Link>
      </View>
    </Screen>
  );
}
