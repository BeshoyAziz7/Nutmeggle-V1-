import { CalendarOff, Check, Clock, Target, X } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import type { PickStatus } from '@/components/picks/picks-utils';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type PointsBadgeProps = {
  points: 0 | 1 | 2 | null;
  status?: PickStatus;
};

export function PointsBadge({ points, status }: PointsBadgeProps) {
  const theme = useTheme();

  const { Icon, color, background, label } =
    status === 'cancelled'
      ? {
          Icon: CalendarOff,
          color: theme.textSecondary,
          background: theme.backgroundSelected,
          label: 'Cancelled',
        }
      : points === 2
        ? {
            Icon: Target,
            color: theme.success,
            background: theme.successMuted,
            label: '2 pts \u00b7 Correct score',
          }
        : points === 1
          ? {
              Icon: Check,
              color: theme.tint,
              background: theme.tintMuted,
              label: '1 pt \u00b7 Correct winner',
            }
          : points === 0
            ? {
                Icon: X,
                color: theme.danger,
                background: theme.dangerMuted,
                label: '0 pts \u00b7 Wrong',
              }
            : {
                Icon: Clock,
                color: theme.textSecondary,
                background: theme.backgroundSelected,
                label: 'Pending',
              };

  return (
    <View
      accessibilityLabel={label}
      style={[styles.badge, { backgroundColor: background, borderColor: color }]}
    >
      <Icon color={color} size={12} strokeWidth={2.5} />
      <ThemedText style={[styles.text, { color }]} type="caption">
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: 999,
    borderWidth: 1,
  },
  text: {},
});
