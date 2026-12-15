import { Timer, Trophy } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import type { PicksSection } from '@/components/picks/picks-utils';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type GameweekHeaderProps = {
  section: PicksSection;
};

export function GameweekHeader({ section }: GameweekHeaderProps) {
  const theme = useTheme();
  const hasResult = section.scored > 0;

  return (
    <View style={[styles.header, { backgroundColor: theme.background }]}>
      <View style={[styles.tile, { backgroundColor: theme.tintMuted, borderColor: theme.tint }]}>
        <ThemedText style={[styles.tileText, { color: theme.tint }]} type="smallBold">
          {section.gameweek}
        </ThemedText>
      </View>

      <View style={styles.left}>
        <ThemedText type="smallBold">{`Gameweek ${section.gameweek}`}</ThemedText>
        {section.summary ? (
          <ThemedText themeColor="textSecondary" type="caption">
            {section.summary}
          </ThemedText>
        ) : null}
      </View>

      <View
        style={[
          styles.points,
          {
            backgroundColor: hasResult ? theme.successMuted : theme.backgroundSelected,
            borderColor: hasResult ? theme.success : theme.backgroundSelected,
          },
        ]}
      >
        <ThemedText
          style={{ color: hasResult ? theme.success : theme.textSecondary }}
          type="smallBold"
        >
          {hasResult ? `${section.points} pts` : 'Pending'}
        </ThemedText>
        {hasResult ? (
          <Trophy color={theme.success} size={12} strokeWidth={2.5} />
        ) : (
          <Timer color={theme.textSecondary} size={12} strokeWidth={2.5} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.three,
  },
  tile: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileText: {
    fontSize: 16,
    fontWeight: '600',
  },
  left: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.half,
  },
  points: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: 999,
    borderWidth: 1,
  },
});
