import {
  CalendarOff,
  CircleCheckBig,
  CircleDashed,
  Target,
  Trophy,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import type { PickCounts } from '@/components/picks/picks-utils';
import { ThemedText } from '@/components/themed-text';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type PicksSummaryProps = {
  points: number;
  total: number;
  counts: PickCounts;
  idPrefix?: string;
};

export function PicksSummary({
  points,
  total,
  counts,
  idPrefix: _idPrefix = 'picks-summary',
}: PicksSummaryProps) {
  const theme = useTheme();

  const scored = counts.correctScore + counts.correctWinner + counts.wrong;
  const correct = counts.correctScore + counts.correctWinner;
  const accuracy = scored > 0 ? Math.round((correct / scored) * 100) : null;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected },
      ]}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      >
        <Trophy color={theme.tint} size={132} strokeWidth={1.5} style={styles.watermark} />
      </View>

      <View style={styles.topRow}>
        <View style={styles.headline}>
          <View style={styles.pointsRow}>
            <ThemedText style={styles.points}>{points}</ThemedText>
            <ThemedText style={styles.pointsUnit} themeColor="textSecondary" type="smallBold">
              pts
            </ThemedText>
          </View>
          <ThemedText themeColor="textSecondary" type="caption">
            {total === 1 ? '1 pick made' : `${total} picks made`}
          </ThemedText>
        </View>

        <View
          accessibilityLabel={
            accuracy === null
              ? 'No scored picks yet'
              : `${accuracy}% accuracy, ${correct} of ${scored} scored picks correct`
          }
          accessible
          style={[
            styles.accuracy,
            {
              borderColor: accuracy === null ? theme.backgroundSelected : theme.tintMuted,
              backgroundColor: theme.background,
            },
          ]}
        >
          <ThemedText
            style={[styles.accuracyValue, { color: accuracy === null ? theme.text : theme.tint }]}
            type="smallBold"
          >
            {accuracy === null ? '\u2014' : `${accuracy}%`}
          </ThemedText>
          <ThemedText themeColor="textSecondary" type="caption">
            accuracy
          </ThemedText>
        </View>
      </View>

      <View style={[styles.divider, { backgroundColor: theme.backgroundSelected }]} />

      <View style={styles.legend}>
        <StatChip
          background={theme.successMuted}
          color={theme.success}
          icon={CircleCheckBig}
          label="Correct score"
          value={counts.correctScore}
        />
        <StatChip
          background={theme.warningMuted}
          color={theme.warning}
          icon={Target}
          label="Correct winner"
          value={counts.correctWinner}
        />
        <StatChip
          background={theme.dangerMuted}
          color={theme.danger}
          icon={X}
          label="Wrong"
          value={counts.wrong}
        />
        <StatChip
          background={theme.backgroundSelected}
          color={theme.textSecondary}
          icon={CircleDashed}
          label="Pending"
          value={counts.pending}
        />
        {counts.cancelled > 0 ? (
          <StatChip
            background={theme.backgroundSelected}
            color={theme.textSecondary}
            icon={CalendarOff}
            label="Cancelled"
            value={counts.cancelled}
          />
        ) : null}
      </View>
    </View>
  );
}

type StatChipProps = {
  icon: LucideIcon;
  color: string;
  background: string;
  label: string;
  value: number;
};

function StatChip({ icon: Icon, color, background, label, value }: StatChipProps) {
  const theme = useTheme();

  return (
    <View style={[styles.chip, { backgroundColor: theme.backgroundSelected }]}>
      <View style={[styles.chipIcon, { backgroundColor: background }]}>
        <Icon color={color} size={11} strokeWidth={2.75} />
      </View>
      <ThemedText themeColor="textSecondary" type="caption">
        {label}
      </ThemedText>
      <ThemedText style={styles.chipValue} type="caption">
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: Spacing.three,
    gap: Spacing.three,
    overflow: 'hidden',
  },
  watermark: {
    position: 'absolute',
    right: -34,
    bottom: -46,
    opacity: 0.35,
    transform: [{ rotate: '-10deg' }],
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  headline: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.half,
  },
  pointsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.one,
  },
  points: {
    fontFamily: Fonts.display,
    fontWeight: 'normal',
    fontSize: 40,
    lineHeight: 44,
    fontVariant: ['tabular-nums'],
  },
  pointsUnit: {
    paddingBottom: Spacing.one,
  },
  accuracy: {
    minWidth: 84,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 12,
    borderWidth: 1,
  },
  accuracyValue: {
    fontSize: 20,
    lineHeight: 24,
    fontVariant: ['tabular-nums'],
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: 8,
  },
  chipIcon: {
    width: 18,
    height: 18,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipValue: {
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
});
