import { StyleSheet, View } from 'react-native';

import { SkeletonBlock, useShimmer } from '@/components/ui/skeleton-shimmer';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function LeagueCardSkeleton() {
  const theme = useTheme();
  const sweep = useShimmer();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected },
      ]}
    >
      <SkeletonBlock style={styles.crest} sweep={sweep} />
      <View style={styles.body}>
        <SkeletonBlock style={[styles.bar, styles.nameBar]} sweep={sweep} />
        <SkeletonBlock style={[styles.bar, styles.metaBar]} sweep={sweep} />
      </View>
      <SkeletonBlock style={styles.chevron} sweep={sweep} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 68,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 18,
    borderWidth: 1,
  },
  crest: {
    width: 44,
    height: 44,
    borderRadius: 14,
  },
  body: {
    flex: 1,
    gap: Spacing.two,
  },
  bar: {
    height: 12,
    borderRadius: 6,
  },
  nameBar: {
    width: '55%',
  },
  metaBar: {
    width: '30%',
  },
  chevron: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
});
