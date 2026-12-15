import { StyleSheet, View } from 'react-native';

import { SkeletonBlock, useShimmer } from '@/components/ui/skeleton-shimmer';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function PickRowSkeleton() {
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
        <SkeletonBlock style={styles.circle} sweep={sweep} />
        <SkeletonBlock style={styles.bar} sweep={sweep} />
        <SkeletonBlock style={styles.center} sweep={sweep} />
        <SkeletonBlock style={styles.bar} sweep={sweep} />
        <SkeletonBlock style={styles.circle} sweep={sweep} />
      </View>
      <View style={styles.row}>
        <SkeletonBlock style={styles.barShort} sweep={sweep} />
        <SkeletonBlock style={styles.badge} sweep={sweep} />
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
    gap: Spacing.two,
  },
  circle: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  bar: {
    flex: 1,
    maxWidth: 72,
    height: 12,
    borderRadius: 6,
  },
  barShort: {
    width: 80,
    height: 12,
    borderRadius: 6,
  },
  center: {
    width: 40,
    height: 12,
    borderRadius: 6,
  },
  badge: {
    marginLeft: 'auto',
    width: 96,
    height: 20,
    borderRadius: 10,
  },
});
