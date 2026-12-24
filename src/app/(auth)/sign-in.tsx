// Sign-in screen: enter a UMD email, then the 6-digit code from the email. Owner: Theeksha.
// Test accounts (Apple's reviewers and the team) can sign in with a password instead.
// Uses the template's shared text, colors and spacing until Lily's components/ui exists.

import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { sendLoginCode, signInWithPassword, signOut, useSession, verifyLoginCode } from '@/lib/api';
import { APP_NAME } from '@/lib/config';

const RESEND_SECONDS = 60; // Supabase allows a new code once a minute.

export default function SignInScreen() {
  const session = useSession();
  const theme = useTheme();

  const [step, setStep] = useState<'email' | 'code' | 'password'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const onSendCode = () =>
    run(async () => {
      await sendLoginCode(email);
      setCode('');
      setStep('code');
      setResendIn(RESEND_SECONDS);
    });

  const onVerify = () => run(() => verifyLoginCode(email, code));
  const onPasswordSignIn = () => run(() => signInWithPassword(email, password));

  const goTo = (next: 'email' | 'password') => {
    setStep(next);
    setPassword('');
    setError(null);
  };

  const inputStyle = [styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }];

  // Loading: checking whether this phone is already signed in.
  if (session.status === 'loading') {
    return (
      <ThemedView style={styles.center}>
        <ActivityIndicator color={theme.text} />
      </ThemedView>
    );
  }

  // No-permission state: this phone has no login settings, so nobody can sign in from it.
  if (session.status === 'notSetUp') {
    return (
      <ThemedView style={styles.center}>
        <ThemedText type="subtitle">Login isn&apos;t set up</ThemedText>
        <ThemedText themeColor="textSecondary" style={{ textAlign: 'center' }}>
          This phone doesn&apos;t have the login settings yet. Ask Theeksha for the .env.local file.
        </ThemedText>
      </ThemedView>
    );
  }

  // Already signed in. Normally the login gate sends signed-in people straight to the app.
  if (session.status === 'signedIn') {
    return (
      <ThemedView style={styles.center}>
        <ThemedText type="subtitle">You&apos;re signed in</ThemedText>
        <ThemedText themeColor="textSecondary">{session.email}</ThemedText>
        <ActionButton label="Sign out" busy={busy} onPress={() => run(signOut)} />
        {error && <ErrorText message={error} />}
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.form}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ThemedText type="subtitle">{APP_NAME}</ThemedText>

          {step === 'email' ? (
            <>
              <ThemedText themeColor="textSecondary">
                Sign in with your UMD email. We&apos;ll send you a 6-digit code.
              </ThemedText>
              <TextInput
                style={inputStyle}
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  setError(null);
                }}
                placeholder="you@umd.edu"
                placeholderTextColor={theme.textSecondary}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                keyboardType="email-address"
                textContentType="emailAddress"
                returnKeyType="send"
                onSubmitEditing={() => email.trim() && !busy && onSendCode()}
                editable={!busy}
                accessibilityLabel="UMD email address"
              />
              <ActionButton
                label="Send code"
                busy={busy}
                disabled={!email.trim()}
                onPress={onSendCode}
              />
              <SmallLink label="Test account? Sign in with a password" busy={busy} onPress={() => goTo('password')} />
            </>
          ) : step === 'password' ? (
            <>
              <ThemedText themeColor="textSecondary">
                For test accounts only. Students sign in with a code.
              </ThemedText>
              <TextInput
                style={inputStyle}
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  setError(null);
                }}
                placeholder="Test account email"
                placeholderTextColor={theme.textSecondary}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                keyboardType="email-address"
                textContentType="username"
                editable={!busy}
                accessibilityLabel="Test account email"
              />
              <TextInput
                style={inputStyle}
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setError(null);
                }}
                placeholder="Password"
                placeholderTextColor={theme.textSecondary}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="password"
                returnKeyType="go"
                onSubmitEditing={() => email.trim() && password && !busy && onPasswordSignIn()}
                editable={!busy}
                accessibilityLabel="Password"
              />
              <ActionButton
                label="Sign in"
                busy={busy}
                disabled={!email.trim() || !password}
                onPress={onPasswordSignIn}
              />
              <SmallLink label="Sign in with a code instead" busy={busy} onPress={() => goTo('email')} />
            </>
          ) : (
            <>
              <ThemedText themeColor="textSecondary">
                We sent a code to {email.trim().toLowerCase()}. It can take a minute to arrive.
              </ThemedText>
              <TextInput
                style={[inputStyle, styles.codeInput]}
                value={code}
                onChangeText={(text) => {
                  setCode(text.replace(/\D/g, '').slice(0, 6));
                  setError(null);
                }}
                placeholder="123456"
                placeholderTextColor={theme.textSecondary}
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                maxLength={6}
                editable={!busy}
                accessibilityLabel="6-digit code"
              />
              <ActionButton
                label="Sign in"
                busy={busy}
                disabled={code.length !== 6}
                onPress={onVerify}
              />
              <Pressable
                disabled={busy || resendIn > 0}
                onPress={onSendCode}
                accessibilityRole="button">
                <ThemedText type="small" themeColor="textSecondary">
                  {resendIn > 0 ? `Send a new code in ${resendIn}s` : 'Send a new code'}
                </ThemedText>
              </Pressable>
              <Pressable
                disabled={busy}
                onPress={() => {
                  setStep('email');
                  setError(null);
                }}
                accessibilityRole="button">
                <ThemedText type="small" themeColor="textSecondary">
                  Use a different email
                </ThemedText>
              </Pressable>
            </>
          )}

          {error && <ErrorText message={error} />}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}

function ActionButton({
  label,
  busy,
  disabled,
  onPress,
}: {
  label: string;
  busy: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const inactive = busy || disabled;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: theme.text, opacity: inactive ? 0.4 : pressed ? 0.7 : 1 },
      ]}>
      {busy ? (
        <ActivityIndicator color={theme.background} />
      ) : (
        <ThemedText style={{ color: theme.background }}>{label}</ThemedText>
      )}
    </Pressable>
  );
}

function SmallLink({ label, busy, onPress }: { label: string; busy: boolean; onPress: () => void }) {
  return (
    <Pressable disabled={busy} onPress={onPress} accessibilityRole="button">
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </Pressable>
  );
}

function ErrorText({ message }: { message: string }) {
  return (
    <ThemedText type="small" accessibilityRole="alert" accessibilityLiveRegion="polite">
      {message}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  safeArea: {
    flex: 1,
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.four,
  },
  form: {
    flex: 1,
    justifyContent: 'center',
    gap: Spacing.three,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
  input: {
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    fontSize: 16,
  },
  codeInput: {
    fontSize: 24,
    letterSpacing: 8,
    textAlign: 'center',
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
});
