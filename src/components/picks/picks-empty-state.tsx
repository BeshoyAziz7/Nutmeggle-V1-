import { Target } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function PicksEmptyState({ idPrefix: _idPrefix = 'picks-empty' }: { idPrefix?: string }) {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.iconWrap,
          { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected },
        ]}
      >
        <Target color={theme.textSecondary} size={28} strokeWidth={2} />
      </View>

      <ThemedText style={styles.title} type="smallBold">
        No picks yet
      </ThemedText>
      <ThemedText style={styles.detail} themeColor="textSecondary" type="small">
        Predict a score on the Matches tab to start building your history.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.five,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
  },
  title: {
    textAlign: 'center',
  },
  detail: {
    maxWidth: 320,
    textAlign: 'center',
  },
});
