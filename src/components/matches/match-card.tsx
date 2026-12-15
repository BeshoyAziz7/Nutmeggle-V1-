import { Lock, Pencil, Plus } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';

import { ClubHeaderWash } from '@/components/matches/club-header-wash';
import { LiveDot } from '@/components/matches/gameweek-status';
import { LiveScorePill } from '@/components/matches/live-score-pill';
import {
  canEditPrediction,
  deriveCardState,
  formatKickoffDay,
  formatKickoffTime,
  formatPrediction,
  formatScore,
  teamColor,
  winnerFromScore,
} from '@/components/matches/match-utils';
import { PickEditor } from '@/components/matches/pick-editor';
import { PointsBadge } from '@/components/matches/points-badge';
import { TeamBadge } from '@/components/matches/team-badge';
import type { CardState, Fixture, Score } from '@/components/matches/types';
import { ThemedText } from '@/components/themed-text';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { clubColor } from '@/lib/club-colours';
import { useThemePreference } from '@/providers/theme-provider';

const MAX_STAGGER = 8;

function describeMatchState(
  state: CardState,
  prediction: Score | null,
  points: number | null
): string {
  switch (state) {
    case 'scheduled':
    case 'picked':
      return prediction ? formatPrediction(prediction) : 'no pick yet';
    case 'locked':
    case 'gameweek-locked':
      return prediction ? `${formatPrediction(prediction)}, picks closed` : 'picks closed, no pick';
    case 'live':
      return prediction ? `${formatPrediction(prediction)}, live` : 'live, no pick';
    case 'finished':
      if (!prediction) {
        return points !== null ? `no pick, ${points} points` : 'no pick';
      }
      return points !== null
        ? `${formatPrediction(prediction)}, ${points} points`
        : formatPrediction(prediction);
    case 'postponed':
      return 'postponed, picking closed';
    case 'cancelled':
      return 'cancelled, picking closed';
  }
}

type MatchCardProps = {
  fixture: Fixture;
  now: number;
  currentGameweek: number;
  index: number;
  animateEntrance?: boolean;
  isExpanded: boolean;
  onToggle: (fixtureId: string) => void;
  onEditPick: (fixtureId: string) => void;
  onConfirmPick: (fixtureId: string, score: Score) => Promise<void>;
  onPickSaved: (fixtureId: string) => void;
  onOpenDetails?: (fixtureId: string) => void;
};

export function MatchCard({
  fixture,
  now,
  currentGameweek,
  index,
  animateEntrance = true,
  isExpanded,
  onToggle,
  onEditPick,
  onConfirmPick,
  onPickSaved,
  onOpenDetails,
}: MatchCardProps) {
  const theme = useTheme();
  const { scheme } = useThemePreference();
  const openDetails = onOpenDetails ? () => onOpenDetails(fixture.id) : undefined;

  const state = deriveCardState(fixture, now, currentGameweek);
  const editable = canEditPrediction(state);
  const showPicker = isExpanded && editable;
  const showPickButton = state === 'scheduled' && !showPicker;

  const homeName = fixture.homeTeam;
  const awayName = fixture.awayTeam;
  const homeLabel = fixture.homeShort?.trim() || homeName;
  const awayLabel = fixture.awayShort?.trim() || awayName;

  const homeColor =
    fixture.homeColor ?? clubColor(fixture.homeTeam, fixture.homeShort) ?? teamColor(homeLabel);
  const awayColor =
    fixture.awayColor ?? clubColor(fixture.awayTeam, fixture.awayShort) ?? teamColor(awayLabel);
  const headerWashOpacity = scheme === 'dark' ? 0.2 : 0.13;

  const prediction = fixture.prediction;
  const pickedWinner = winnerFromScore(prediction);
  const homeHighlighted = pickedWinner === 'home' || pickedWinner === 'draw';
  const awayHighlighted = pickedWinner === 'away' || pickedWinner === 'draw';

  const played = state === 'finished' || state === 'live';

  let centerMain: string;
  let centerSub: string;
  if (played) {
    centerMain = fixture.actualScore ? formatScore(fixture.actualScore) : '\u2013';
    centerSub = state === 'live' ? 'Live' : 'Full time';
  } else {
    centerMain = formatKickoffTime(fixture.kickoffAt);
    centerSub = formatKickoffDay(fixture.kickoffAt, now);
  }

  const accent =
    state === 'scheduled' || state === 'picked'
      ? theme.tint
      : state === 'live'
        ? theme.danger
        : state === 'finished'
          ? fixture.points !== null && fixture.points > 0
            ? theme.success
            : theme.textSecondary
          : theme.backgroundSelected;

  const kickoffOrScore = played
    ? `${centerMain}, ${centerSub}`
    : `kickoff ${centerMain}, ${centerSub}`;
  const headerLabel = `${homeName} versus ${awayName}, ${kickoffOrScore}, ${describeMatchState(
    state,
    prediction,
    fixture.points
  )}${editable ? ', tap to make a prediction' : ''}`;

  return (
    <Animated.View
      entering={
        animateEntrance
          ? FadeInDown.delay(Math.min(index, MAX_STAGGER) * 40).duration(340)
          : undefined
      }
      layout={LinearTransition.duration(220)}
      style={[
        styles.card,
        {
          backgroundColor: theme.backgroundElement,
          borderTopColor: theme.backgroundSelected,
          borderRightColor: theme.backgroundSelected,
          borderBottomColor: theme.backgroundSelected,
          borderLeftColor: accent,
        },
      ]}
    >
      <View style={styles.header}>
        <ClubHeaderWash
          awayColor={awayColor}
          backgroundColor={theme.backgroundElement}
          homeColor={homeColor}
          opacity={headerWashOpacity}
        />
        <Pressable
          accessibilityLabel={headerLabel}
          accessibilityRole={editable ? 'button' : undefined}
          accessibilityState={editable ? { expanded: isExpanded } : undefined}
          accessible
          accessibilityActions={
            onOpenDetails ? [{ name: 'openDetails', label: 'Show match details' }] : undefined
          }
          onAccessibilityAction={(event) => {
            if (event.nativeEvent.actionName === 'openDetails') {
              onOpenDetails?.(fixture.id);
            }
          }}
          onPress={() => {
            if (editable) {
              onToggle(fixture.id);
            }
          }}
          style={styles.headerMain}
        >
          <View style={styles.teamSide}>
            <TeamBadge
              crest={fixture.homeCrest}
              highlighted={homeHighlighted}
              name={homeName}
              onPress={openDetails}
              short={fixture.homeShort}
              size={36}
            />
            <ThemedText numberOfLines={1} style={styles.teamName} type="smallBold">
              {homeLabel}
            </ThemedText>
          </View>

          <View style={styles.center}>
            {played ? (
              <>
                {state === 'live' ? (
                  <LiveScorePill score={centerMain} />
                ) : (
                  <View style={[styles.scorePill, { backgroundColor: theme.backgroundSelected }]}>
                    <ThemedText style={styles.scoreText}>{centerMain}</ThemedText>
                  </View>
                )}
                <ThemedText themeColor="textSecondary" type="caption">
                  {centerSub}
                </ThemedText>
              </>
            ) : (
              <>
                <ThemedText numberOfLines={1} style={styles.kickoffDay} themeColor="textSecondary">
                  {centerSub}
                </ThemedText>
                <View style={styles.kickoffRow}>
                  <View
                    style={[styles.kickoffRule, { backgroundColor: theme.backgroundSelected }]}
                  />
                  <ThemedText style={styles.centerMain}>{centerMain}</ThemedText>
                  <View
                    style={[styles.kickoffRule, { backgroundColor: theme.backgroundSelected }]}
                  />
                </View>
              </>
            )}
          </View>

          <View style={[styles.teamSide, styles.teamSideAway]}>
            <ThemedText
              numberOfLines={1}
              style={[styles.teamName, styles.teamNameAway]}
              type="smallBold"
            >
              {awayLabel}
            </ThemedText>
            <TeamBadge
              crest={fixture.awayCrest}
              highlighted={awayHighlighted}
              name={awayName}
              onPress={openDetails}
              short={fixture.awayShort}
              size={36}
            />
          </View>
        </Pressable>

        {showPickButton ? (
          <PickButton
            fixtureId={fixture.id}
            label={`Make a prediction for ${homeName} versus ${awayName}`}
            onPress={() => onEditPick(fixture.id)}
          />
        ) : null}
      </View>

      {state !== 'scheduled' ? (
        <View style={[styles.footer, showPicker && styles.hidden]}>
          {state === 'picked' && prediction ? (
            <>
              <PickSummary prediction={prediction} />
              <Pressable
                accessibilityLabel={`Edit your prediction for ${homeName} versus ${awayName}`}
                accessibilityRole="button"
                onPress={() => onEditPick(fixture.id)}
                style={[styles.pill, styles.pillOutline, { borderColor: theme.backgroundSelected }]}
              >
                <Pencil color={theme.tint} size={12} strokeWidth={2.5} />
                <ThemedText style={[styles.pillText, { color: theme.tint }]} type="smallBold">
                  Edit
                </ThemedText>
              </Pressable>
            </>
          ) : null}

          {state === 'locked' ? (
            <>
              <PickSummary muted={!prediction} prediction={prediction} />
              <StatusBadge
                Icon={Lock}
                background={theme.backgroundSelected}
                color={theme.textSecondary}
                label="Locked"
              />
            </>
          ) : null}

          {state === 'gameweek-locked' ? (
            <>
              <PickSummary muted={!prediction} prediction={prediction} />
              <StatusBadge
                Icon={Lock}
                background={theme.backgroundSelected}
                color={theme.textSecondary}
                label="Locked"
              />
            </>
          ) : null}

          {state === 'live' ? (
            <>
              <PickSummary muted={!prediction} prediction={prediction} />
              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor: theme.dangerMuted,
                    borderColor: theme.danger,
                  },
                ]}
              >
                <LiveDot color={theme.danger} />
                <ThemedText style={[styles.badgeText, { color: theme.danger }]} type="caption">
                  Live
                </ThemedText>
              </View>
            </>
          ) : null}

          {state === 'finished' ? (
            <>
              <PickSummary muted={!prediction} prediction={prediction} />
              {fixture.points !== null ? <PointsBadge points={fixture.points} /> : null}
            </>
          ) : null}

          {state === 'postponed' || state === 'cancelled' ? (
            <>
              <PickSummary muted={!prediction} prediction={prediction} />
              <StatusBadge
                background={state === 'postponed' ? theme.warningMuted : theme.backgroundSelected}
                color={state === 'postponed' ? theme.warning : theme.textSecondary}
                label={state === 'postponed' ? 'Postponed' : 'Cancelled'}
              />
            </>
          ) : null}
        </View>
      ) : null}

      {showPicker ? (
        <Animated.View
          entering={FadeIn.duration(180)}
          exiting={FadeOut.duration(180)}
          style={[styles.body, { borderTopColor: theme.backgroundSelected }]}
        >
          <PickEditor
            fixture={fixture}
            onConfirmPick={onConfirmPick}
            onSaved={() => onPickSaved(fixture.id)}
          />
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

function PickSummary({ prediction, muted = false }: { prediction: Score | null; muted?: boolean }) {
  return (
    <View style={styles.pickSummary}>
      <ThemedText themeColor="textSecondary" type="caption">
        Your pick
      </ThemedText>
      <ThemedText themeColor={muted ? 'textSecondary' : 'text'} type="smallBold">
        {prediction ? formatPrediction(prediction) : 'No pick'}
      </ThemedText>
    </View>
  );
}

const PICK_BUTTON_SIZE = 36;

type PickButtonProps = {
  fixtureId: string;
  label: string;
  onPress: () => void;
};

function PickButton({ fixtureId: _fixtureId, label, onPress }: PickButtonProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.pickButton,
        { backgroundColor: theme.tint, borderColor: theme.tint },
        pressed && styles.pickButtonPressed,
      ]}
    >
      <Plus color={theme.onTint} size={18} strokeWidth={2.5} />
    </Pressable>
  );
}

type StatusBadgeProps = {
  label: string;
  color: string;
  background: string;
  Icon?: typeof Lock;
};

function StatusBadge({ label, color, background, Icon }: StatusBadgeProps) {
  return (
    <View style={[styles.badge, { backgroundColor: background, borderColor: color }]}>
      {Icon ? <Icon color={color} size={12} strokeWidth={2.5} /> : null}
      <ThemedText style={[styles.badgeText, { color }]} type="caption">
        {label}
      </ThemedText>
    </View>
  );
}

const CARD_RADIUS = 18;
const ACCENT_WIDTH = 4;

const styles = StyleSheet.create({
  card: {
    borderRadius: CARD_RADIUS,
    borderWidth: 1,
    borderLeftWidth: ACCENT_WIDTH,
    paddingRight: Spacing.three,
    paddingBottom: Spacing.three,
    paddingLeft: Spacing.three - (ACCENT_WIDTH - 1),
    gap: Spacing.three,
  },
  header: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    marginRight: -Spacing.three,
    marginLeft: -(Spacing.three - (ACCENT_WIDTH - 1)),
    paddingTop: Spacing.three,
    paddingRight: Spacing.three,
    paddingLeft: Spacing.three - (ACCENT_WIDTH - 1),
    borderTopLeftRadius: CARD_RADIUS - ACCENT_WIDTH,
    borderTopRightRadius: CARD_RADIUS - 1,
    overflow: 'hidden',
  },
  headerMain: {
    zIndex: 1,
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  teamSide: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  teamSideAway: {
    justifyContent: 'flex-end',
  },
  teamName: {
    flexShrink: 1,
  },
  teamNameAway: {
    textAlign: 'right',
  },
  center: {
    minWidth: 72,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.half,
  },
  kickoffDay: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    textAlign: 'center',
  },
  kickoffRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  kickoffRule: {
    width: 12,
    height: 1,
  },
  centerMain: {
    fontFamily: Fonts.display,
    fontWeight: 'normal',
    fontSize: 16,
    lineHeight: 20,
    fontVariant: ['tabular-nums'],
  },
  scorePill: {
    minWidth: 56,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: 10,
    alignItems: 'center',
  },
  scoreText: {
    fontFamily: Fonts.display,
    fontWeight: 'normal',
    fontSize: 20,
    lineHeight: 24,
    fontVariant: ['tabular-nums'],
  },
  hidden: {
    display: 'none',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    minHeight: 44,
  },
  pickButton: {
    zIndex: 1,
    width: PICK_BUTTON_SIZE,
    height: PICK_BUTTON_SIZE,
    borderRadius: PICK_BUTTON_SIZE / 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickButtonPressed: {
    opacity: 0.85,
  },
  pickSummary: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  pill: {
    minHeight: 44,
    flexDirection: 'row',
    paddingHorizontal: Spacing.three,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
  },
  pillOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
  },
  pillText: {
    flexShrink: 0,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeText: {},
  body: {
    borderTopWidth: 1,
    paddingTop: Spacing.three,
    gap: Spacing.three,
  },
});
