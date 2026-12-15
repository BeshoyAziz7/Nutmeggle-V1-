import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthField } from '@/components/auth/auth-field';
import { AuthHeading } from '@/components/auth/auth-heading';
import { AuthLink } from '@/components/auth/auth-link';
import { AuthMessage } from '@/components/auth/auth-message';
import { AuthScreen } from '@/components/auth/auth-screen';
import { AuthColors } from '@/components/auth/auth-theme';
import { getAuthErrorMessage } from '@/lib/auth-errors';
import { supabase } from '@/lib/supabase';
import { getEmailError } from '@/lib/validation';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);

  async function sendResetLink() {
    setError(null);
    setHint(null);
    setIsSubmitting(true);

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: Linking.createURL('reset-password'),
    });

    setIsSubmitting(false);
    return resetError;
  }

  async function handleSubmit() {
    if (isSubmitting) {
      return;
    }

    const validationError = getEmailError(email);
    if (validationError) {
      setHint(null);
      setError(validationError);
      return;
    }

    const resetError = await sendResetLink();

    if (resetError) {
      setError(getAuthErrorMessage(resetError));
      return;
    }

    setIsSent(true);
  }

  async function handleResend() {
    if (isSubmitting) {
      return;
    }

    const resetError = await sendResetLink();

    if (resetError) {
      setError(getAuthErrorMessage(resetError));
      return;
    }

    setHint('Reset link sent again.');
  }

  if (isSent) {
    return (
      <AuthScreen>
        <AuthHeading title={'Check your\ninbox'} />

        <View>
          <Text style={styles.body}>
            If an account exists for <Text style={styles.bodyStrong}>{email.trim()}</Text>, we sent
            a reset link. Open it on this device to choose a new password.
          </Text>

          <AuthButton
            busy={isSubmitting}
            label="Back to sign in"
            onPress={() => router.dismissTo('/sign-in')}
          />

          <AuthMessage message={error ?? hint} tone={error ? 'error' : 'hint'} />

          <View style={styles.footer}>
            <AuthLink label={isSubmitting ? 'Sending...' : 'Send again'} onPress={handleResend} />
            <AuthLink
              label="Use a different email"
              onPress={() => {
                setIsSent(false);
                setError(null);
                setHint(null);
              }}
            />
          </View>
        </View>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen>
      <AuthHeading title={'Reset\naccess'} />

      <View>
        <Text style={styles.body}>
          Enter the email you signed up with and we will send a link to choose a new password.
        </Text>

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
          }}
          onSubmitEditing={handleSubmit}
          placeholder="you@club.com"
          returnKeyType="go"
          textContentType="username"
          value={email}
        />

        <AuthButton busy={isSubmitting} label="Send reset link" onPress={handleSubmit} />

        <AuthMessage message={error ?? hint} tone={error ? 'error' : 'hint'} />

        <View style={styles.footer}>
          <AuthLink label="Back to sign in" onPress={() => router.dismissTo('/sign-in')} />
          <AuthLink label="Create account" onPress={() => router.dismissTo('/sign-up')} />
        </View>
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  body: {
    color: AuthColors.textDim,
    fontSize: 15,
    lineHeight: 24,
    marginBottom: 28,
  },
  bodyStrong: {
    color: AuthColors.text,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 40,
  },
});
