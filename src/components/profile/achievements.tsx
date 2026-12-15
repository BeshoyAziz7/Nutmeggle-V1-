import {
  CalendarDays,
  CircleCheck,
  Crosshair,
  Flame,
  Lock,
  Star,
  Target,
  Trophy,
  type LucideIcon,
} from 'lucide-react-native';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import type { ProfileStats } from '@/components/profile/profile-stats';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Achievement = {
  id: string;
  label: string;
  description: string;
  Icon: LucideIcon;
  earned: (stats: ProfileStats) => boolean;
};

const CATALOGUE: Achievement[] = [
  {
    id: 'first-pick',
    label: 'First pick',
    description: 'Make your first prediction',
    Icon: Target,
    earned: (stats) => stats.picks >= 1,
  },
  {
    id: 'exact',
    label: 'Exact score',
    description: 'Get an exact score right',
    Icon: Star,
    earned: (stats) => stats.correctScore >= 1,
  },
  {
    id: 'streak',
    label: 'Streak',
    description: '3 correct picks in a row',
    Icon: Flame,
    earned: (stats) => stats.bestStreak >= 3,
  },
  {
    id: 'regular',
    label: 'Regular',
    description: 'Make 10 predictions',
    Icon: CalendarDays,
    earned: (stats) => stats.picks >= 10,
  },
  {
    id: 'twenty-five',
    label: '25 points',
    description: 'Reach 25 season points',
    Icon: Trophy,
    earned: (stats) => stats.points >= 25,
  },
  {
    id: 'sharp',
    label: 'Sharp shooter',
    description: '80% accuracy over 5+ picks',
    Icon: Crosshair,
    earned: (stats) => stats.scored >= 5 && stats.accuracy >= 0.8,
  },
];

export const ACHIEVEMENT_TOTAL = CATALOGUE.length;

export function countEarnedAchievements(stats: ProfileStats): number {
  return CATALOGUE.filter((achievement) => achievement.earned(stats)).length;
}

type AchievementsProps = {
  stats: ProfileStats;
};

export function Achievements({ stats }: AchievementsProps) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const narrow = width < 360;
  const earnedCount = countEarnedAchievements(stats);
  const next = CATALOGUE.find((achievement) => !achievement.earned(stats)) ?? null;
  const NextIcon = next ? next.Icon : Trophy;

  return (
    <View
      style={[styles.panel, { backgroundColor: theme.background, borderColor: theme.hairline }]}
    >
      <View style={styles.header}>
        <ThemedText style={styles.title}>The trophy cabinet</ThemedText>
        <ThemedText style={styles.meta} themeColor="textSecondary">
          {earnedCount} of {CATALOGUE.length} earned
        </ThemedText>
      </View>

      <View
        accessibilityLabel={`${earnedCount} of ${CATALOGUE.length} achievements earned`}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: CATALOGUE.length, now: earnedCount }}
        style={styles.progress}
      >
        {CATALOGUE.map((achievement) => (
          <View
            key={achievement.id}
            style={[
              styles.progressSegment,
              {
                backgroundColor: achievement.earned(stats) ? theme.tint : theme.chip,
              },
            ]}
          />
        ))}
      </View>

      {next ? (
        <View
          accessibilityLabel={`Next achievement: ${next.label}. ${next.description}`}
          accessible
          style={[styles.next, { backgroundColor: theme.chip, borderColor: theme.hairline }]}
        >
          <View style={[styles.nextIcon, { backgroundColor: theme.background }]}>
            <NextIcon color={theme.tint} size={18} strokeWidth={1.75} />
          </View>
          <View style={styles.nextText}>
            <ThemedText style={styles.nextKicker} themeColor="textSecondary">
              Next up
            </ThemedText>
            <ThemedText style={styles.nextLabel}>{next.label}</ThemedText>
            <ThemedText style={styles.nextDescription} themeColor="textSecondary">
              {next.description}
            </ThemedText>
          </View>
        </View>
      ) : (
        <View
          accessibilityLabel="Cabinet complete. Every badge is yours."
          accessible
          style={[styles.next, { backgroundColor: theme.tintMuted, borderColor: theme.hairline }]}
        >
          <View style={[styles.nextIcon, { backgroundColor: theme.background }]}>
            <NextIcon color={theme.tint} size={18} strokeWidth={1.75} />
          </View>
          <View style={styles.nextText}>
            <ThemedText style={styles.nextKicker} themeColor="textSecondary">
              Cabinet complete
            </ThemedText>
            <ThemedText style={styles.nextLabel}>Every badge is yours.</ThemedText>
          </View>
        </View>
      )}

      <View style={styles.grid}>
        {CATALOGUE.map((achievement) => (
          <Badge
            achievement={achievement}
            earned={achievement.earned(stats)}
            key={achievement.id}
            wide={narrow}
          />
        ))}
      </View>
    </View>
  );
}

type BadgeProps = {
  achievement: Achievement;
  earned: boolean;
  wide: boolean;
};

function Badge({ achievement, earned, wide }: BadgeProps) {
  const theme = useTheme();
  const Icon = achievement.Icon;
  const accent = earned ? theme.tint : theme.textSecondary;

  return (
    <View
      accessibilityLabel={`${achievement.label}, ${
        earned ? 'earned' : 'locked'
      }. ${achievement.description}`}
      accessible
      style={[
        styles.badge,
        wide && styles.badgeWide,
        {
          backgroundColor: theme.chip,
          borderColor: earned ? theme.tintMuted : theme.hairline,
        },
      ]}
    >
      <View style={styles.badgeTop}>
        <View
          style={[
            styles.iconWrap,
            { backgroundColor: earned ? theme.tintMuted : theme.background },
          ]}
        >
          <Icon color={accent} size={18} strokeWidth={1.75} />
        </View>
        {earned ? (
          <CircleCheck color={theme.tint} size={18} strokeWidth={1.75} />
        ) : (
          <Lock color={theme.textSecondary} size={16} strokeWidth={1.75} />
        )}
      </View>

      <View style={styles.badgeText}>
        <ThemedText style={styles.badgeLabel} themeColor={earned ? undefined : 'textSecondary'}>
          {achievement.label}
        </ThemedText>
        <ThemedText style={styles.badgeDescription} themeColor="textSecondary">
          {achievement.description}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: 14,
    borderWidth: 1,
    padding: Spacing.three,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    columnGap: Spacing.two,
    rowGap: 2,
  },
  title: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  meta: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  progress: {
    flexDirection: 'row',
    gap: Spacing.one,
  },
  progressSegment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  nextIcon: {
    width: 36,
    height: 36,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  nextKicker: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '500',
  },
  nextLabel: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  nextDescription: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  badge: {
    flexGrow: 1,
    flexBasis: '45%',
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  badgeWide: {
    flexBasis: '100%',
  },
  badgeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    gap: 2,
  },
  badgeLabel: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  badgeDescription: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
});
