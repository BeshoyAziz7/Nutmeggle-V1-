import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthField, type AuthFieldTone } from '@/components/auth/auth-field';
import { AuthHeading } from '@/components/auth/auth-heading';
import { AuthLink } from '@/components/auth/auth-link';
import { AuthMessage } from '@/components/auth/auth-message';
import { AuthScreen } from '@/components/auth/auth-screen';
import { AuthColors } from '@/components/auth/auth-theme';
import { EMAIL_TAKEN, getAuthErrorMessage } from '@/lib/auth-errors';
import { checkUsernameAvailable } from '@/lib/profile';
import { supabase } from '@/lib/supabase';
import { getSignUpError, MIN_PASSWORD_LENGTH, USERNAME_PATTERN } from '@/lib/validation';

const USERNAME_CHECK_DEBOUNCE_MS = 400;

export default function SignUpScreen() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [usernameCheck, setUsernameCheck] = useState<{
    username: string;
    available: boolean;
  } | null>(null);

  const trimmedUsername = username.trim();

  useEffect(() => {
    if (isSubmitting || pendingEmail || !USERNAME_PATTERN.test(trimmedUsername)) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(() => {
      void checkUsernameAvailable(trimmedUsername).then((available) => {
        if (cancelled || available === null) {
          return;
        }
        setUsernameCheck({ username: trimmedUsername, available });
      });
    }, USERNAME_CHECK_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isSubmitting, pendingEmail, trimmedUsername]);

  const usernameMessage =
    usernameCheck && usernameCheck.username === trimmedUsername
      ? usernameCheck.available
        ? `${usernameCheck.username} is available`
        : 'That username is already taken.'
      : null;
  const usernameTone: AuthFieldTone =
    usernameMessage === null ? 'hint' : usernameCheck?.available ? 'success' : 'error';

  async function handleSubmit() {
    if (isSubmitting) {
      return;
    }

    const validationError = getSignUpError({ email, password, username: trimmedUsername });
    if (validationError) {
      setHint(null);
      setError(validationError);
      return;
    }

    setError(null);
    setHint(null);
    setIsSubmitting(true);

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { username: username.trim() } },
    });

    if (signUpError) {
      setError(getAuthErrorMessage(signUpError));
      setIsSubmitting(false);
      return;
    }

    setIsSubmitting(false);

    if (data.user && data.user.identities?.length === 0) {
      setError(EMAIL_TAKEN);
      return;
    }

    if (!data.session) {
      setPendingEmail(email.trim());
    }
  }

  async function handleResend() {
    if (!pendingEmail || isResending) {
      return;
    }

    setError(null);
    setHint(null);
    setIsResending(true);

    const { error: resendError } = await supabase.auth.resend({
      type: 'signup',
      email: pendingEmail,
    });

    setIsResending(false);

    if (resendError) {
      setError(getAuthErrorMessage(resendError));
      return;
    }

    setHint('Confirmation email sent again.');
  }

  if (pendingEmail) {
    return (
      <AuthScreen>
        <AuthHeading title="Confirm your email" />

        <View>
          <Text style={styles.body}>
            We sent a confirmation link to <Text style={styles.bodyStrong}>{pendingEmail}</Text>.
            Open it, then sign in.
          </Text>

          <AuthButton label="Back to sign in" onPress={() => router.dismissTo('/sign-in')} />

          <AuthMessage message={error ?? hint} tone={error ? 'error' : 'hint'} />

          <View style={styles.footer}>
            <AuthLink label={isResending ? 'Sending...' : 'Resend email'} onPress={handleResend} />
            <AuthLink
              label="Use a different email"
              onPress={() => {
                setPendingEmail(null);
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
      <AuthHeading title="Create account" />

      <View>
        <AuthField
          autoCapitalize="none"
          autoComplete="username-new"
          autoCorrect={false}
          editable={!isSubmitting}
          label="Username"
          message={usernameMessage}
          messageTone={usernameTone}
          onChangeText={(value) => {
            setUsername(value.toLowerCase());
            setError(null);
          }}
          placeholder="striker09"
          returnKeyType="next"
          textContentType="username"
          value={username}
        />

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
          placeholder="you@club.com"
          returnKeyType="next"
          textContentType="username"
          value={email}
        />

        <AuthField
          autoCapitalize="none"
          autoComplete="new-password"
          editable={!isSubmitting}
          label="Password"
          onChangeText={(value) => {
            setPassword(value);
            setError(null);
          }}
          onSubmitEditing={handleSubmit}
          placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
          returnKeyType="go"
          secureTextEntry
          textContentType="newPassword"
          value={password}
        />

        <AuthButton busy={isSubmitting} label="Create account" onPress={handleSubmit} />

        <AuthMessage message={error ?? hint} tone={error ? 'error' : 'hint'} />

        <View style={styles.footer}>
          <AuthLink
            label="Forgot password"
            onPress={() => {
              setError(null);
              setHint(null);
              router.push('/forgot-password');
            }}
          />
          <AuthLink label="Sign in" onPress={() => router.dismissTo('/sign-in')} />
        </View>
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  body: {
    color: AuthColors.textDim,
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 8,
  },
  bodyStrong: {
    color: AuthColors.text,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 32,
  },
});
