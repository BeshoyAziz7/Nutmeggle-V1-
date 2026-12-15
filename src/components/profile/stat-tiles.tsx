import { Star, Target, Trophy, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import type { ProfileStats } from '@/components/profile/profile-stats';
import { ThemedText } from '@/components/themed-text';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type StatTilesProps = {
  stats: ProfileStats;
};

export function StatTiles({ stats }: StatTilesProps) {
  const theme = useTheme();
  const best = stats.bestGameweek && stats.bestGameweek.points > 0 ? stats.bestGameweek : null;

  return (
    <View
      style={[styles.panel, { backgroundColor: theme.background, borderColor: theme.hairline }]}
    >
      <View style={styles.header}>
        <ThemedText style={styles.title}>The highlight reel</ThemedText>
        <ThemedText style={styles.meta} themeColor="textSecondary">
          season to date
        </ThemedText>
      </View>

      <View style={styles.hero}>
        <View style={styles.heroText}>
          <ThemedText style={styles.heroValue}>{best ? best.points : stats.picks}</ThemedText>
          <ThemedText style={styles.heroUnit} themeColor="textSecondary">
            {best ? `points in GW ${best.gameweek}` : 'picks made'}
          </ThemedText>
          <ThemedText style={styles.heroLine}>
            {best
              ? 'Your best week so far. The bar is set.'
              : stats.picks === 0
                ? 'Your highlight reel is waiting for its first entry.'
                : 'The first big week is still to come.'}
          </ThemedText>
        </View>

        <View style={[styles.medallion, { backgroundColor: theme.tintMuted }]}>
          <Trophy color={theme.tint} size={24} strokeWidth={1.75} />
        </View>
      </View>

      <View style={[styles.rule, { backgroundColor: theme.hairline }]} />

      <View style={styles.supportRow}>
        <SupportTile
          hint={stats.picks === 0 ? 'Your first call starts here.' : 'Every matchday, a call.'}
          icon={Target}
          label="Picks made"
          value={stats.picks}
        />
        <SupportTile
          hint={
            stats.correctScore === 0 ? 'None yet. Keep aiming.' : 'The scoreline, called right.'
          }
          icon={Star}
          label="Exact scores"
          value={stats.correctScore}
        />
      </View>
    </View>
  );
}

type SupportTileProps = {
  hint: string;
  icon: LucideIcon;
  label: string;
  value: number;
};

function SupportTile({ hint, icon: Icon, label, value }: SupportTileProps) {
  const theme = useTheme();

  return (
    <View
      accessibilityLabel={`${label}: ${value}. ${hint}`}
      accessible
      style={[styles.tile, { backgroundColor: theme.chip, borderColor: theme.hairline }]}
    >
      <View style={styles.tileTop}>
        <Icon color={theme.tint} size={16} strokeWidth={1.75} />
        <ThemedText style={styles.tileValue}>{value}</ThemedText>
      </View>
      <ThemedText style={styles.tileLabel}>{label}</ThemedText>
      <ThemedText style={styles.tileHint} themeColor="textSecondary">
        {hint}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: 14,
    borderWidth: 1,
    padding: Spacing.three,
    gap: 14,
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
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  heroValue: {
    fontFamily: Fonts.display,
    fontSize: 44,
    lineHeight: 48,
    fontVariant: ['tabular-nums'],
  },
  heroUnit: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  heroLine: {
    marginTop: 4,
    fontFamily: Fonts.serif,
    fontStyle: 'italic',
    fontSize: 15,
    lineHeight: 22,
  },
  medallion: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rule: {
    height: StyleSheet.hairlineWidth,
  },
  supportRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  tile: {
    flex: 1,
    minWidth: 0,
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    gap: 2,
  },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  tileValue: {
    fontFamily: Fonts.display,
    fontSize: 22,
    lineHeight: 26,
    fontVariant: ['tabular-nums'],
  },
  tileLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  tileHint: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '500',
  },
});
