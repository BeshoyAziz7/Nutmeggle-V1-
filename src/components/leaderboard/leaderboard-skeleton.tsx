import { StyleSheet, View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { EXACT_WIDTH, POINTS_WIDTH, RANK_WIDTH } from '@/components/leaderboard/leaderboard-table';
import { SkeletonBlock, useShimmer } from '@/components/ui/skeleton-shimmer';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const ROW_COUNT = 6;

const STEP_HEIGHT: readonly number[] = [30, 44, 24];
const MEDALLION_SIZE: readonly number[] = [44, 54, 40];

export function LeaderboardSkeleton() {
  const theme = useTheme();
  const sweep = useShimmer();

  return (
    <View style={styles.wrap}>
      <View style={styles.podium}>
        {[0, 1, 2].map((slot) => (
          <View key={slot} style={styles.column}>
            <SkeletonBlock
              style={[
                styles.medallion,
                {
                  width: MEDALLION_SIZE[slot],
                  height: MEDALLION_SIZE[slot],
                  borderRadius: MEDALLION_SIZE[slot] / 2,
                },
              ]}
              sweep={sweep}
            />
            <SkeletonBlock style={[styles.bar, styles.nameBar]} sweep={sweep} />
            <SkeletonBlock style={styles.pointsBar} sweep={sweep} />
            <SkeletonBlock style={[styles.step, { height: STEP_HEIGHT[slot] }]} sweep={sweep} />
          </View>
        ))}
      </View>

      <View
        style={[
          styles.table,
          { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected },
        ]}
      >
        <View style={[styles.headerRow, { backgroundColor: theme.backgroundSelected }]}>
          <SkeletonCells sweep={sweep} />
        </View>

        {Array.from({ length: ROW_COUNT }, (_, index) => (
          <View
            key={index}
            style={[
              styles.row,
              index > 0 && {
                borderTopColor: theme.backgroundSelected,
                borderTopWidth: StyleSheet.hairlineWidth,
              },
            ]}
          >
            <SkeletonCells sweep={sweep} />
          </View>
        ))}
      </View>
    </View>
  );
}

function SkeletonCells({ sweep }: { sweep: SharedValue<number> }) {
  return (
    <>
      <View style={styles.rankCell}>
        <SkeletonBlock style={[styles.bar, styles.rankBar]} sweep={sweep} />
      </View>
      <View style={styles.nameCell}>
        <SkeletonBlock style={[styles.bar, styles.nameBar]} sweep={sweep} />
      </View>
      <View style={[styles.pointsCell, styles.alignEnd]}>
        <SkeletonBlock style={[styles.bar, styles.numberBar]} sweep={sweep} />
      </View>
      <View style={[styles.exactCell, styles.alignEnd]}>
        <SkeletonBlock style={[styles.bar, styles.numberBar]} sweep={sweep} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.three,
  },
  podium: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
  },
  column: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.one,
  },
  medallion: {
    marginBottom: Spacing.one,
  },
  pointsBar: {
    width: 28,
    height: 20,
    borderRadius: 6,
  },
  step: {
    alignSelf: 'stretch',
    marginTop: Spacing.two,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  table: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 50,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  bar: {
    height: 12,
    borderRadius: 6,
  },
  rankBar: {
    width: 14,
  },
  nameBar: {
    width: '55%',
  },
  numberBar: {
    width: 20,
  },
  rankCell: {
    width: RANK_WIDTH,
  },
  nameCell: {
    flex: 1,
    minWidth: 0,
  },
  pointsCell: {
    width: POINTS_WIDTH,
  },
  exactCell: {
    width: EXACT_WIDTH,
  },
  alignEnd: {
    alignItems: 'flex-end',
  },
});
