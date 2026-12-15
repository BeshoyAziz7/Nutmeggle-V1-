import { AlertTriangle } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { MOCK_FIXTURES_ENABLED } from '@/lib/matches';

export function DemoModeBanner() {
  const theme = useTheme();

  if (!MOCK_FIXTURES_ENABLED) {
    return null;
  }

  return (
    <View
      accessibilityLabel="Demo data. Picks won't be saved."
      accessibilityRole="alert"
      accessible
      style={[styles.banner, { backgroundColor: theme.warningMuted, borderColor: theme.warning }]}
    >
      <AlertTriangle color={theme.warning} size={18} strokeWidth={2.5} />
      <ThemedText style={[styles.text, { color: theme.warning }]} type="smallBold">
        {'Demo data \u2014 picks won\u2019t be saved'}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
});
