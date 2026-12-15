import { Swords } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { DetailCard } from '@/components/matches/detail/detail-card';
import { formatKickoffDay, formatKickoffTime } from '@/components/matches/match-utils';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Meeting, UpcomingMeeting } from '@/lib/match-detail';

type HeadToHeadProps = {
  homeTeam: string;
  awayTeam: string;
  homeShort?: string | null;
  awayShort?: string | null;
  meetings: Meeting[];
  nextMeeting: UpcomingMeeting | null;
  now: number;
};

export function HeadToHead({
  homeTeam,
  awayTeam,
  homeShort,
  awayShort,
  meetings,
  nextMeeting,
  now,
}: HeadToHeadProps) {
  const theme = useTheme();

  const labelFor = (team: string) => {
    if (team === homeTeam) {
      return homeShort?.trim() || team;
    }
    if (team === awayTeam) {
      return awayShort?.trim() || team;
    }
    return team;
  };

  const caption =
    meetings.length === 0
      ? 'First meeting'
      : meetings.length === 1
        ? '1 earlier meeting'
        : `${meetings.length} earlier meetings`;

  return (
    <DetailCard caption={caption} icon={Swords} title="Head-to-head" tone="neutral">
      {meetings.length === 0 ? (
        <ThemedText themeColor="textSecondary" type="caption">
          These clubs have not met earlier this season.
        </ThemedText>
      ) : (
        <View style={styles.list}>
          {meetings.map((meeting, index) => (
            <View key={meeting.fixtureId}>
              {index > 0 ? (
                <View style={[styles.divider, { backgroundColor: theme.hairline }]} />
              ) : null}

              <View
                accessibilityLabel={`${formatKickoffDay(meeting.kickoffAt, now)}, gameweek ${
                  meeting.gameweek
                }: ${meeting.homeTeam} ${meeting.homeScore}, ${meeting.awayTeam} ${
                  meeting.awayScore
                }`}
                accessible
                style={styles.meeting}
              >
                <ThemedText themeColor="textSecondary" type="caption">
                  {`${formatKickoffDay(meeting.kickoffAt, now)} · Gameweek ${meeting.gameweek}`}
                </ThemedText>

                <View style={styles.resultLine}>
                  <ThemedText numberOfLines={1} style={styles.side} type="smallBold">
                    {labelFor(meeting.homeTeam)}
                  </ThemedText>
                  <View style={[styles.scorePill, { backgroundColor: theme.backgroundSelected }]}>
                    <ThemedText type="caption">
                      {`${meeting.homeScore}\u2013${meeting.awayScore}`}
                    </ThemedText>
                  </View>
                  <ThemedText
                    numberOfLines={1}
                    style={[styles.side, styles.sideAway]}
                    type="smallBold"
                  >
                    {labelFor(meeting.awayTeam)}
                  </ThemedText>
                </View>
              </View>
            </View>
          ))}
        </View>
      )}

      {nextMeeting ? (
        <>
          <View style={[styles.divider, { backgroundColor: theme.hairline }]} />
          <View style={styles.next}>
            <ThemedText themeColor="textSecondary" type="caption">
              Next meeting
            </ThemedText>
            <ThemedText type="smallBold">
              {`${labelFor(nextMeeting.homeTeam)} v ${labelFor(nextMeeting.awayTeam)}`}
            </ThemedText>
            <ThemedText themeColor="textSecondary" type="caption">
              {`${formatKickoffDay(nextMeeting.kickoffAt, now)} · ${formatKickoffTime(
                nextMeeting.kickoffAt
              )}`}
            </ThemedText>
          </View>
        </>
      ) : null}
    </DetailCard>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: Spacing.two + Spacing.half,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginBottom: Spacing.two + Spacing.half,
  },
  meeting: {
    gap: Spacing.one,
  },
  resultLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  side: {
    flex: 1,
    minWidth: 0,
  },
  sideAway: {
    textAlign: 'right',
  },
  scorePill: {
    minWidth: 44,
    alignItems: 'center',
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: 8,
  },
  next: {
    gap: 1,
  },
});
