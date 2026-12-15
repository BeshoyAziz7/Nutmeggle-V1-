import { Check, ListChecks } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const TRACK_HEIGHT = 8;

type PickProgressProps = {
  picked: number;
  total: number;
  showLabel?: boolean;
  idPrefix?: string;
};

export function PickProgress({
  picked,
  total,
  showLabel = true,
  idPrefix: _idPrefix = 'pick-progress',
}: PickProgressProps) {
  const theme = useTheme();

  const safeTotal = Math.max(0, total);
  const safePicked = Math.min(Math.max(0, picked), safeTotal);
  const complete = safeTotal > 0 && safePicked >= safeTotal;
  const percent = safeTotal > 0 ? Math.round((safePicked / safeTotal) * 100) : 0;

  const accent = complete ? theme.success : theme.tint;
  const accentMuted = complete ? theme.successMuted : theme.tintMuted;
  const label = complete ? 'All picks in' : `${safePicked} of ${safeTotal} picked`;

  return (
    <View style={styles.container}>
      {showLabel ? (
        <View style={styles.row}>
          <View style={styles.labelRow}>
            <View style={[styles.iconChip, { backgroundColor: accentMuted }]}>
              {complete ? (
                <Check color={accent} size={12} strokeWidth={3} />
              ) : (
                <ListChecks color={accent} size={12} strokeWidth={2.5} />
              )}
            </View>
            <ThemedText type="smallBold">{label}</ThemedText>
          </View>

          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[styles.percentPill, { backgroundColor: accentMuted }]}
          >
            <ThemedText style={{ color: accent }} type="caption">
              {`${percent}%`}
            </ThemedText>
          </View>
        </View>
      ) : null}

      {safeTotal > 0 ? (
        <View
          accessible={!showLabel}
          accessibilityLabel={showLabel ? undefined : `${label}. ${percent} percent.`}
          accessibilityRole={showLabel ? undefined : 'progressbar'}
          accessibilityValue={showLabel ? undefined : { min: 0, max: safeTotal, now: safePicked }}
          accessibilityElementsHidden={showLabel}
          importantForAccessibility={showLabel ? 'no-hide-descendants' : 'auto'}
          style={styles.track}
        >
          {Array.from({ length: safeTotal }, (_, index) => (
            <View
              key={index}
              style={[
                styles.segment,
                { backgroundColor: index < safePicked ? accent : theme.backgroundSelected },
              ]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  labelRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + Spacing.half,
  },
  iconChip: {
    width: 22,
    height: 22,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  percentPill: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 1,
    borderRadius: 999,
  },
  track: {
    flexDirection: 'row',
    gap: 3,
    height: TRACK_HEIGHT,
  },
  segment: {
    flex: 1,
    borderRadius: 4,
  },
});
