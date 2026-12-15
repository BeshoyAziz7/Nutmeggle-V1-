import { StyleSheet, Text, View } from 'react-native';

import { AuthColors } from '@/components/auth/auth-theme';
import { Fonts } from '@/constants/theme';

type AuthHeadingProps = {
  kicker?: string;
  title: string;
};

export function AuthHeading({ kicker, title }: AuthHeadingProps) {
  return (
    <View style={styles.header}>
      {kicker ? <Text style={styles.kicker}>{kicker}</Text> : null}
      <Text style={styles.title}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: 32,
    gap: 8,
  },
  kicker: {
    color: AuthColors.textDim,
    fontSize: 12,
    lineHeight: 16,
  },
  title: {
    color: AuthColors.text,
    fontFamily: Fonts.display,
    fontSize: 32,
    lineHeight: 40,
  },
});
