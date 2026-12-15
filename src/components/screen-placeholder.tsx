import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { TOP_NAV_BAR_HEIGHT } from '@/components/ui/top-nav-bar';
import { Spacing } from '@/constants/theme';

type ScreenPlaceholderProps = {
  title: string;
  subtitle?: string;
};

export function ScreenPlaceholder({
  title,
  subtitle = 'Placeholder screen',
}: ScreenPlaceholderProps) {
  const insets = useSafeAreaInsets();

  return (
    <ThemedView
      style={[
        styles.container,
        {
          paddingTop: insets.top + TOP_NAV_BAR_HEIGHT + Spacing.five,
          paddingBottom: insets.bottom + Spacing.four,
        },
      ]}
    >
      <ThemedText type="subtitle">{title}</ThemedText>
      <ThemedText themeColor="textSecondary" type="small">
        {subtitle}
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
  },
});
