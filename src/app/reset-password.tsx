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
import { getNewPasswordError, MIN_PASSWORD_LENGTH } from '@/lib/validation';
import { useAuth } from '@/providers/auth-provider';

export default function ResetPasswordScreen() {
  const { session, hasRecoveryAccess, clearRecovery } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);

  async function handleSubmit() {
    if (isSubmitting) {
      return;
    }

    const validationError = getNewPasswordError({ password, confirmation });
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    setIsSubmitting(true);

    const { error: updateError } = await supabase.auth.updateUser({ password });

    setIsSubmitting(false);

    if (updateError) {
      setError(getAuthErrorMessage(updateError));
      return;
    }

    clearRecovery();
    setIsDone(true);
  }

  if (isDone) {
    return (
      <AuthScreen>
        <AuthHeading title="Password updated" />

        <View>
          <Text style={styles.body}>
            Your password has been updated. Use it the next time you sign in.
          </Text>

          <AuthButton label="Continue" onPress={() => router.replace('/')} />
        </View>
      </AuthScreen>
    );
  }

  if (!session || !hasRecoveryAccess) {
    const signedIn = session !== null;

    return (
      <AuthScreen>
        <AuthHeading title={signedIn ? 'Reset link required' : 'Link expired'} />

        <View>
          <Text style={styles.body}>
            {signedIn
              ? 'This screen only works from a password reset link. To change your password while signed in, use the change password option on your profile.'
              : 'This reset link is invalid or has expired. Request a new one and open it on this device.'}
          </Text>

          {signedIn ? (
            <AuthButton label="Go to profile" onPress={() => router.replace('/profile')} />
          ) : (
            <AuthButton
              label="Request a new link"
              onPress={() => router.dismissTo('/forgot-password')}
            />
          )}

          <View style={styles.footer}>
            <AuthLink
              label={signedIn ? 'Back to app' : 'Back to sign in'}
              onPress={() => router.replace(signedIn ? '/' : '/sign-in')}
            />
          </View>
        </View>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen>
      <AuthHeading title="New password" />

      <View>
        <Text style={styles.body}>
          Choose a new password for <Text style={styles.bodyStrong}>{session.user.email}</Text>.
        </Text>

        <AuthField
          autoCapitalize="none"
          autoComplete="new-password"
          editable={!isSubmitting}
          label="New password"
          onChangeText={(value) => {
            setPassword(value);
            setError(null);
          }}
          placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
          returnKeyType="next"
          secureTextEntry
          textContentType="newPassword"
          value={password}
        />

        <AuthField
          autoCapitalize="none"
          autoComplete="new-password"
          editable={!isSubmitting}
          label="Confirm password"
          onChangeText={(value) => {
            setConfirmation(value);
            setError(null);
          }}
          onSubmitEditing={handleSubmit}
          placeholder="Repeat password"
          returnKeyType="go"
          secureTextEntry
          textContentType="newPassword"
          value={confirmation}
        />

        <AuthButton busy={isSubmitting} label="Update password" onPress={handleSubmit} />

        <AuthMessage message={error} />
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  body: {
    color: AuthColors.textDim,
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 28,
  },
  bodyStrong: {
    color: AuthColors.text,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
    marginTop: 32,
  },
});
