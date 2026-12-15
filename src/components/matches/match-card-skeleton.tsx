import { StyleSheet, View } from 'react-native';

import { SkeletonBlock, useShimmer } from '@/components/ui/skeleton-shimmer';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function MatchCardSkeleton() {
  const theme = useTheme();
  const sweep = useShimmer();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected },
      ]}
    >
      <View style={styles.row}>
        <View style={styles.side}>
          <SkeletonBlock style={styles.circle} sweep={sweep} />
          <SkeletonBlock style={styles.bar} sweep={sweep} />
        </View>
        <SkeletonBlock style={styles.center} sweep={sweep} />
        <View style={[styles.side, styles.sideEnd]}>
          <SkeletonBlock style={styles.bar} sweep={sweep} />
          <SkeletonBlock style={styles.circle} sweep={sweep} />
        </View>
        <SkeletonBlock style={styles.button} sweep={sweep} />
      </View>

      <View style={styles.footer}>
        <View style={styles.footerSummary}>
          <SkeletonBlock style={styles.footerLabel} sweep={sweep} />
          <SkeletonBlock style={styles.footerValue} sweep={sweep} />
        </View>
        <SkeletonBlock style={styles.footerPill} sweep={sweep} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    borderLeftWidth: 4,
    paddingTop: Spacing.three,
    paddingRight: Spacing.three,
    paddingBottom: Spacing.three,
    paddingLeft: Spacing.three - 3,
    gap: Spacing.three,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  side: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  sideEnd: {
    justifyContent: 'flex-end',
  },
  circle: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  bar: {
    flex: 1,
    maxWidth: 72,
    height: 12,
    borderRadius: 6,
  },
  center: {
    width: 48,
    height: 12,
    borderRadius: 6,
  },
  button: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    minHeight: 44,
  },
  footerSummary: {
    gap: 4,
  },
  footerLabel: {
    width: 52,
    height: 8,
    borderRadius: 4,
  },
  footerValue: {
    width: 72,
    height: 12,
    borderRadius: 6,
  },
  footerPill: {
    width: 84,
    height: 20,
    borderRadius: 999,
  },
});
