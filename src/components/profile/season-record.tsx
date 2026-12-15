import { Star } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AccuracyRing } from '@/components/profile/accuracy-ring';
import { FormStrip } from '@/components/profile/form-strip';
import type { ProfileStats } from '@/components/profile/profile-stats';
import { ThemedText } from '@/components/themed-text';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SeasonRecordProps = {
  stats: ProfileStats;
};

export function SeasonRecord({ stats }: SeasonRecordProps) {
  const theme = useTheme();
  const accuracyPercent = Math.round(stats.accuracy * 100);
  const title = seasonTitle(stats, accuracyPercent);
  const verdict = seasonVerdict(stats, accuracyPercent);
  const formCaption = captionForForm(stats.form);

  return (
    <View
      style={[styles.ticket, { backgroundColor: theme.background, borderColor: theme.hairline }]}
    >
      <View style={styles.hero}>
        <View
          accessibilityLabel={`Season title: ${title}`}
          accessible
          style={[styles.titlePill, { backgroundColor: theme.tintMuted }]}
        >
          <View style={[styles.titleDot, { backgroundColor: theme.tint }]} />
          <ThemedText style={styles.titleText}>{title}</ThemedText>
        </View>

        <View style={styles.heroTop}>
          <View style={styles.pointsBlock}>
            <ThemedText style={styles.points}>{stats.points}</ThemedText>
            <ThemedText style={styles.pointsUnit} themeColor="textSecondary">
              pts banked
            </ThemedText>
          </View>

          <View style={styles.ring}>
            <AccuracyRing accuracy={stats.accuracy} size={76} strokeWidth={6} />
          </View>
        </View>

        <View style={[styles.verdict, { borderLeftColor: theme.tint }]}>
          <ThemedText style={styles.verdictText}>{verdict}</ThemedText>
        </View>
      </View>

      <View style={styles.perforation}>
        <View style={[styles.dashes, { borderColor: theme.hairline }]} />
        <View style={[styles.seal, { backgroundColor: theme.chip, borderColor: theme.hairline }]}>
          <Star color={theme.tint} size={11} strokeWidth={2} />
        </View>
        <View style={[styles.dashes, { borderColor: theme.hairline }]} />
      </View>

      <View style={styles.ledger}>
        <LedgerRow label="Picks played" value={String(stats.picks)} />
        <LedgerRow
          label="Calls that landed"
          value={stats.scored === 0 ? 'None yet' : `${stats.hits} of ${stats.scored}`}
        />
        <LedgerRow label="Correct picks in a row" value={String(stats.currentStreak)} />
        <LedgerRow label="Longest correct run" value={String(stats.bestStreak)} />
        {stats.pending > 0 ? (
          <LedgerRow label="Waiting on results" value={String(stats.pending)} />
        ) : null}
      </View>

      <View style={styles.formBlock}>
        <View style={styles.formHeader}>
          <ThemedText style={styles.formTitle}>The form book</ThemedText>
          <ThemedText style={styles.formMeta} themeColor="textSecondary">
            newest first
          </ThemedText>
        </View>
        <FormStrip form={stats.form} />
        {formCaption ? (
          <ThemedText style={styles.formCaption} themeColor="textSecondary">
            {formCaption}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

type LedgerRowProps = {
  label: string;
  value: string;
};

function LedgerRow({ label, value }: LedgerRowProps) {
  const theme = useTheme();

  return (
    <View accessibilityLabel={`${label}: ${value}`} accessible style={styles.ledgerRow}>
      <ThemedText style={styles.ledgerLabel} themeColor="textSecondary">
        {label}
      </ThemedText>
      <View style={[styles.leader, { borderColor: theme.hairline }]} />
      <ThemedText style={styles.ledgerValue}>{value}</ThemedText>
    </View>
  );
}

function seasonTitle(stats: ProfileStats, accuracyPercent: number): string {
  if (stats.picks === 0) {
    return 'The newcomer';
  }
  if (stats.points >= 150) {
    return 'The centurion';
  }
  if (accuracyPercent >= 70 && stats.scored >= 8) {
    return 'The marksman';
  }
  if (stats.bestStreak >= 5) {
    return 'The streak hunter';
  }
  if (stats.correctScore >= 5) {
    return 'The score reader';
  }
  if (stats.picks >= 20) {
    return 'The regular';
  }
  return 'The contender';
}

function seasonVerdict(stats: ProfileStats, accuracyPercent: number): string {
  if (stats.picks === 0) {
    return 'A blank page. Your first pick writes the opening line.';
  }
  if (stats.scored === 0) {
    return 'Your picks are in. Now the waiting game begins.';
  }
  if (stats.currentStreak >= 3) {
    return `You are on a run of ${stats.currentStreak}. Keep the flame alive.`;
  }
  if (accuracyPercent >= 60 && stats.correctScore >= 3) {
    return 'You call the scoreline, not just the winner.';
  }
  if (accuracyPercent >= 60) {
    return 'More right than wrong. The edge is real.';
  }
  if (accuracyPercent < 30) {
    return 'A lesson in fine margins. The next call can turn it.';
  }
  if (stats.bestStreak >= 3) {
    return 'You have found a rhythm. Now make it a habit.';
  }
  return 'A season built on steady calls, one week at a time.';
}

function captionForForm(form: ProfileStats['form']): string | null {
  if (form.length === 0) {
    return null;
  }
  const landed = form.filter(
    (status) => status === 'correctScore' || status === 'correctWinner'
  ).length;
  if (form.length === 1) {
    return landed === 1 ? 'One pick, one hit.' : 'One pick, one miss.';
  }
  return `${landed} of the last ${form.length} landed.`;
}

const styles = StyleSheet.create({
  ticket: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    padding: Spacing.three,
    gap: Spacing.three,
  },
  hero: {
    gap: 10,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  ring: {
    marginLeft: 'auto',
  },
  pointsBlock: {
    alignItems: 'flex-start',
    gap: 2,
  },
  titlePill: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  titleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  titleText: {
    flexShrink: 1,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  points: {
    fontFamily: Fonts.display,
    fontSize: 46,
    lineHeight: 50,
    fontVariant: ['tabular-nums'],
  },
  pointsUnit: {
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '500',
  },
  verdict: {
    borderLeftWidth: 2,
    paddingLeft: 10,
  },
  verdictText: {
    fontFamily: Fonts.serif,
    fontStyle: 'italic',
    fontSize: 15,
    lineHeight: 22,
  },
  perforation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  dashes: {
    flex: 1,
    borderTopWidth: 1,
    borderStyle: 'dashed',
  },
  seal: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ledger: {
    gap: 7,
  },
  ledgerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  ledgerLabel: {
    flexShrink: 1,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '500',
  },
  leader: {
    flex: 1,
    minWidth: 8,
    borderBottomWidth: 1,
    borderStyle: 'dotted',
    opacity: 0.7,
  },
  ledgerValue: {
    fontFamily: Fonts.mono,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  formBlock: {
    gap: Spacing.two,
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  formTitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  formMeta: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  formCaption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
});
