import { StyleSheet, Text } from 'react-native';

import { AuthColors } from '@/components/auth/auth-theme';

type AuthMessageProps = {
  message: string | null;
  tone?: 'error' | 'hint';
};

export function AuthMessage({ message, tone = 'error' }: AuthMessageProps) {
  if (!message) {
    return null;
  }

  return (
    <Text
      accessibilityLiveRegion="polite"
      style={[styles.message, tone === 'error' ? styles.error : styles.hint]}
    >
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  message: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 16,
  },
  error: {
    color: AuthColors.danger,
  },
  hint: {
    color: AuthColors.textDim,
  },
});
