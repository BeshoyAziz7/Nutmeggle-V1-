import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthField } from '@/components/auth/auth-field';
import { AuthHeading } from '@/components/auth/auth-heading';
import { AuthLink } from '@/components/auth/auth-link';
import { AuthMessage } from '@/components/auth/auth-message';
import { AuthScreen } from '@/components/auth/auth-screen';
import { getAuthErrorMessage } from '@/lib/auth-errors';
import { supabase } from '@/lib/supabase';
import { getSignInError } from '@/lib/validation';

export default function SignInScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  async function handleSubmit() {
    if (isSubmitting) {
      return;
    }

    const validationError = getSignInError({ email, password });
    if (validationError) {
      setHint(null);
      setError(validationError);
      return;
    }

    setError(null);
    setHint(null);
    setNeedsConfirmation(false);
    setIsSubmitting(true);

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (signInError) {
      setError(getAuthErrorMessage(signInError));
      setNeedsConfirmation(signInError.code === 'email_not_confirmed');
      setIsSubmitting(false);
    }
  }

  async function handleResendConfirmation() {
    if (isResending) {
      return;
    }

    setError(null);
    setHint(null);
    setIsResending(true);

    const { error: resendError } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
    });

    setIsResending(false);

    if (resendError) {
      setError(getAuthErrorMessage(resendError));
      return;
    }

    setNeedsConfirmation(false);
    setHint('Confirmation email sent.');
  }

  return (
    <AuthScreen>
      <AuthHeading title="Sign in" />

      <View>
        <AuthField
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          editable={!isSubmitting}
          keyboardType="email-address"
          label="Email"
          onChangeText={(value) => {
            setEmail(value);
            setError(null);
            setNeedsConfirmation(false);
          }}
          placeholder="you@club.com"
          returnKeyType="next"
          textContentType="username"
          value={email}
        />

        <AuthField
          autoCapitalize="none"
          autoComplete="current-password"
          editable={!isSubmitting}
          label="Password"
          onChangeText={(value) => {
            setPassword(value);
            setError(null);
            setNeedsConfirmation(false);
          }}
          onSubmitEditing={handleSubmit}
          placeholder="Your password"
          returnKeyType="go"
          secureTextEntry
          textContentType="password"
          value={password}
        />

        <AuthButton busy={isSubmitting} label="Sign in" onPress={handleSubmit} />

        <AuthMessage message={error ?? hint} tone={error ? 'error' : 'hint'} />

        {needsConfirmation ? (
          <View style={styles.resendRow}>
            <AuthLink
              label={isResending ? 'Sending...' : 'Resend confirmation email'}
              onPress={handleResendConfirmation}
            />
          </View>
        ) : null}

        <View style={styles.footer}>
          <AuthLink
            label="Forgot password"
            onPress={() => {
              setError(null);
              setHint(null);
              router.push('/forgot-password');
            }}
          />
          <AuthLink label="Create account" onPress={() => router.push('/sign-up')} />
        </View>
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  resendRow: {
    marginTop: 16,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 32,
  },
});
