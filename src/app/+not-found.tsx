import { router, useCanGoBack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthHeading } from '@/components/auth/auth-heading';
import { AuthLink } from '@/components/auth/auth-link';
import { AuthScreen } from '@/components/auth/auth-screen';
import { AuthColors } from '@/components/auth/auth-theme';

export default function NotFoundScreen() {
  const canGoBack = useCanGoBack();

  return (
    <AuthScreen>
      <StatusBar style="light" />

      <AuthHeading title={'Page not\nfound'} />

      <View>
        <Text style={styles.body}>
          The page you are looking for does not exist. It may have moved, or the link may be wrong.
        </Text>

        <AuthButton label="Go home" onPress={() => router.replace('/')} />

        {canGoBack ? (
          <View style={styles.footer}>
            <AuthLink label="Go back" onPress={() => router.back()} />
          </View>
        ) : null}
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
  footer: {
    alignItems: 'center',
    marginTop: 32,
  },
});
