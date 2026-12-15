import { CalendarOff, Flag, Pencil, Timer, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

import { ClubHeaderWash } from '@/components/matches/club-header-wash';
import {
  canEditPrediction,
  deriveCardState,
  formatKickoffDay,
  formatKickoffTime,
  formatScore,
  teamColor,
} from '@/components/matches/match-utils';
import { PickEditor } from '@/components/matches/pick-editor';
import { PointsBadge } from '@/components/matches/points-badge';
import { TeamBadge } from '@/components/matches/team-badge';
import type { Fixture, Score } from '@/components/matches/types';
import { PICK_STATUS_LABEL, pickStatus } from '@/components/picks/picks-utils';
import { ThemedText } from '@/components/themed-text';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { clubColor } from '@/lib/club-colours';
import { useThemePreference } from '@/providers/theme-provider';

type PickRowProps = {
  fixture: Fixture;
  now: number;
  currentGameweek: number;
  isEditing: boolean;
  onToggleEdit: (fixtureId: string) => void;
  onDelete: (fixtureId: string) => Promise<void>;
  onConfirmPick: (fixtureId: string, score: Score) => Promise<void>;
  onPickSaved: (fixtureId: string) => void;
  onOpenDetails?: (fixtureId: string) => void;
};

export function PickRow({
  fixture,
  now,
  currentGameweek,
  isEditing,
  onToggleEdit,
  onDelete,
  onConfirmPick,
  onPickSaved,
  onOpenDetails,
}: PickRowProps) {
  const theme = useTheme();
  const { scheme } = useThemePreference();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const prediction = fixture.prediction;
  if (!prediction) {
    return null;
  }

  const state = deriveCardState(fixture, now, currentGameweek);
  const editable = canEditPrediction(state);
  const openDetails = onOpenDetails ? () => onOpenDetails(fixture.id) : undefined;
  const showDelete = editable && !isEditing && !confirmingDelete;

  const homeName = fixture.homeTeam;
  const awayName = fixture.awayTeam;
  const homeLabel = fixture.homeShort?.trim() || homeName;
  const awayLabel = fixture.awayShort?.trim() || awayName;

  const homeColor =
    fixture.homeColor ?? clubColor(fixture.homeTeam, fixture.homeShort) ?? teamColor(homeLabel);
  const awayColor =
    fixture.awayColor ?? clubColor(fixture.awayTeam, fixture.awayShort) ?? teamColor(awayLabel);
  const headerWashOpacity = scheme === 'dark' ? 0.2 : 0.13;

  const kickoffDay = formatKickoffDay(fixture.kickoffAt, now);
  const kickoffTime = formatKickoffTime(fixture.kickoffAt);
  const showKickoff = fixture.status === 'scheduled';

  let detail: string;
  if (fixture.status === 'finished') {
    detail = fixture.actualScore ? `Final ${formatScore(fixture.actualScore)}` : 'Full time';
  } else if (fixture.status === 'live') {
    detail = fixture.actualScore ? `${formatScore(fixture.actualScore)} \u00b7 Live` : 'Live';
  } else if (fixture.status === 'postponed') {
    detail = 'Postponed';
  } else if (fixture.status === 'cancelled') {
    detail = 'Cancelled';
  } else {
    detail = `${formatKickoffDay(fixture.kickoffAt, now)} \u00b7 ${formatKickoffTime(
      fixture.kickoffAt
    )}`;
  }

  const status = pickStatus(fixture);
  const outcome =
    fixture.points === null
      ? PICK_STATUS_LABEL[status]
      : `${fixture.points} pt${fixture.points === 1 ? '' : 's'} \u00b7 ${
          PICK_STATUS_LABEL[status]
        }`;
  const summary = `${homeName} versus ${awayName}. Your pick ${formatScore(prediction)}. ${detail}. ${outcome}.`;

  const accent =
    fixture.points === 2
      ? theme.success
      : fixture.points === 1
        ? theme.warning
        : fixture.points === 0 || state === 'live'
          ? theme.danger
          : theme.tint;

  const DetailIcon =
    fixture.status === 'finished'
      ? Flag
      : fixture.status === 'postponed' || fixture.status === 'cancelled'
        ? CalendarOff
        : Timer;

  const confirmDelete = async () => {
    if (deleting) {
      return;
    }
    setDeleting(true);
    setDeleteError(null);
    try {
      await onDelete(fixture.id);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Could not delete your pick.');
      setDeleting(false);
    }
  };

  return (
    <Animated.View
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
      <Pressable
        accessibilityLabel={
          editable
            ? `${isEditing ? 'Close the prediction editor for' : 'Change your prediction for'} ${
                summary
              }`
            : undefined
        }
        accessibilityRole={editable ? 'button' : undefined}
        accessibilityState={editable ? { expanded: isEditing } : undefined}
        accessible={editable}
        accessibilityActions={
          editable && onOpenDetails
            ? [{ name: 'openDetails', label: 'Show match details' }]
            : undefined
        }
        onAccessibilityAction={(event) => {
          if (event.nativeEvent.actionName === 'openDetails') {
            onOpenDetails?.(fixture.id);
          }
        }}
        onPress={() => {
          if (confirmingDelete) {
            setConfirmingDelete(false);
            setDeleteError(null);
            return;
          }
          if (editable) {
            onToggleEdit(fixture.id);
          }
        }}
        style={({ pressed }) => [styles.content, editable && pressed && styles.contentPressed]}
      >
        <View style={styles.header}>
          <ClubHeaderWash
            awayColor={awayColor}
            backgroundColor={theme.backgroundElement}
            homeColor={homeColor}
            opacity={headerWashOpacity}
          />
          <View style={[styles.top, showDelete && styles.topWithDelete]}>
            <View style={styles.side}>
              <TeamBadge
                crest={fixture.homeCrest}
                name={homeName}
                onPress={openDetails}
                short={fixture.homeShort}
                size={30}
              />
              <ThemedText numberOfLines={1} style={styles.teamName} type="smallBold">
                {homeLabel}
              </ThemedText>
            </View>

            <View style={styles.center}>
              <View style={[styles.pickPill, { backgroundColor: theme.backgroundSelected }]}>
                <ThemedText style={styles.pickScore}>{formatScore(prediction)}</ThemedText>
              </View>
              <View style={styles.pickCaption}>
                {editable && !isEditing ? (
                  <Pencil color={theme.tint} size={11} strokeWidth={2.5} />
                ) : null}
                <ThemedText themeColor="textSecondary" type="caption">
                  {editable && !isEditing ? 'Tap to edit' : 'Your pick'}
                </ThemedText>
              </View>
            </View>

            <View style={[styles.side, styles.sideAway]}>
              <ThemedText
                numberOfLines={1}
                style={[styles.teamName, styles.teamNameAway]}
                type="smallBold"
              >
                {awayLabel}
              </ThemedText>
              <TeamBadge
                crest={fixture.awayCrest}
                name={awayName}
                onPress={openDetails}
                short={fixture.awayShort}
                size={30}
              />
            </View>
          </View>
        </View>

        {!isEditing ? (
          <View style={styles.bottom}>
            <View style={styles.detailRow}>
              <DetailIcon color={theme.textSecondary} size={12} strokeWidth={2.5} />
              {showKickoff ? (
                <View
                  accessibilityLabel={
                    editable ? undefined : `Kickoff ${kickoffDay} at ${kickoffTime}`
                  }
                  accessible={!editable}
                  style={styles.kickoffDetail}
                >
                  <ThemedText
                    numberOfLines={1}
                    style={styles.kickoffDay}
                    themeColor="textSecondary"
                  >
                    {kickoffDay}
                  </ThemedText>
                  <View
                    style={[styles.kickoffRule, { backgroundColor: theme.backgroundSelected }]}
                  />
                  <ThemedText style={styles.kickoffTime}>{kickoffTime}</ThemedText>
                </View>
              ) : (
                <ThemedText
                  numberOfLines={1}
                  style={styles.detail}
                  themeColor="textSecondary"
                  type="caption"
                >
                  {detail}
                </ThemedText>
              )}
            </View>
            <PointsBadge points={fixture.points} status={status} />
          </View>
        ) : null}
      </Pressable>

      {isEditing ? (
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

      {showDelete ? (
        <Pressable
          accessibilityLabel={`Delete your pick for ${homeName} versus ${awayName}`}
          accessibilityRole="button"
          onPress={() => setConfirmingDelete(true)}
          style={({ pressed }) => [styles.deleteButton, pressed && styles.deleteButtonPressed]}
        >
          <View style={[styles.deleteDisc, { backgroundColor: theme.backgroundSelected }]}>
            <X color={theme.textSecondary} size={16} strokeWidth={2.5} />
          </View>
        </Pressable>
      ) : null}

      {confirmingDelete && editable ? (
        <View style={[styles.confirmBar, { borderTopColor: theme.backgroundSelected }]}>
          <ThemedText type="small">Delete this pick?</ThemedText>
          <View style={styles.confirmActions}>
            <Pressable
              accessibilityLabel="Cancel deleting your pick"
              accessibilityRole="button"
              onPress={() => {
                setConfirmingDelete(false);
                setDeleteError(null);
              }}
              style={[
                styles.confirmButton,
                styles.confirmCancel,
                { borderColor: theme.backgroundSelected },
              ]}
            >
              <ThemedText type="smallBold">Cancel</ThemedText>
            </Pressable>
            <Pressable
              accessibilityLabel="Delete your pick"
              accessibilityRole="button"
              accessibilityState={{ busy: deleting, disabled: deleting }}
              disabled={deleting}
              onPress={confirmDelete}
              style={[
                styles.confirmButton,
                { backgroundColor: theme.danger, opacity: deleting ? 0.5 : 1 },
              ]}
            >
              <ThemedText style={styles.confirmDeleteText} type="smallBold">
                {deleting ? 'Deleting\u2026' : 'Delete'}
              </ThemedText>
            </Pressable>
          </View>
        </View>
      ) : null}

      {deleteError ? (
        <ThemedText accessibilityLiveRegion="polite" style={{ color: theme.danger }} type="caption">
          {deleteError}
        </ThemedText>
      ) : null}
    </Animated.View>
  );
}

const CARD_RADIUS = 18;
const ACCENT_WIDTH = 4;

const styles = StyleSheet.create({
  card: {
    borderRadius: CARD_RADIUS,
    borderWidth: 1,
    borderLeftWidth: ACCENT_WIDTH,
    paddingVertical: Spacing.three,
    paddingRight: Spacing.three,
    paddingLeft: Spacing.three - (ACCENT_WIDTH - 1),
    gap: Spacing.three,
  },
  header: {
    position: 'relative',
    marginTop: -Spacing.three,
    marginRight: -Spacing.three,
    marginLeft: -(Spacing.three - (ACCENT_WIDTH - 1)),
    paddingTop: Spacing.three,
    paddingRight: Spacing.three,
    paddingLeft: Spacing.three - (ACCENT_WIDTH - 1),
    borderTopLeftRadius: CARD_RADIUS - ACCENT_WIDTH,
    borderTopRightRadius: CARD_RADIUS - 1,
    overflow: 'hidden',
  },
  content: {
    gap: Spacing.three,
  },
  contentPressed: {
    opacity: 0.82,
  },
  top: {
    zIndex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  topWithDelete: {
    paddingRight: 40,
  },
  side: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  sideAway: {
    justifyContent: 'flex-end',
  },
  teamName: {
    flexShrink: 1,
  },
  teamNameAway: {
    textAlign: 'right',
  },
  center: {
    minWidth: 64,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.half,
  },
  pickCaption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  pickPill: {
    minWidth: 54,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: 10,
    alignItems: 'center',
  },
  pickScore: {
    fontFamily: Fonts.display,
    fontWeight: 'normal',
    fontSize: 18,
    lineHeight: 22,
  },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    minHeight: 24,
  },
  detailRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  kickoffDetail: {
    flexShrink: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  kickoffDay: {
    flexShrink: 1,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  kickoffRule: {
    width: 10,
    height: 1,
  },
  kickoffTime: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  detail: {
    flexShrink: 1,
  },
  body: {
    borderTopWidth: 1,
    paddingTop: Spacing.three,
    gap: Spacing.three,
  },
  deleteButton: {
    position: 'absolute',
    top: Spacing.half,
    right: Spacing.half,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButtonPressed: {
    opacity: 0.7,
  },
  deleteDisc: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBar: {
    borderTopWidth: 1,
    paddingTop: Spacing.three,
    gap: Spacing.three,
  },
  confirmActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.two,
  },
  confirmButton: {
    minHeight: 44,
    minWidth: 88,
    paddingHorizontal: Spacing.three,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmCancel: {
    borderWidth: 1,
  },
  confirmDeleteText: {
    color: '#FFFFFF',
  },
});
