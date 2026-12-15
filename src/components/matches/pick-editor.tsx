import * as Haptics from 'expo-haptics';
import { Check } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

import {
  consistencyMessage,
  defaultScoreFor,
  formatScore,
  isScoreConsistent,
  winnerFromScore,
} from '@/components/matches/match-utils';
import { ScoreStepper } from '@/components/matches/score-stepper';
import { WinnerPicker } from '@/components/matches/winner-picker';
import type { Fixture, Score, Winner } from '@/components/matches/types';
import { ThemedText } from '@/components/themed-text';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const SAVED_HOLD_MS = 1_500;

const TICK_DELAY_MS = 120;

type PickEditorProps = {
  fixture: Fixture;
  onConfirmPick: (fixtureId: string, score: Score) => Promise<void>;
  onSaved: () => void;
};

export function PickEditor({ fixture, onConfirmPick, onSaved }: PickEditorProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const [winner, setWinner] = useState<Winner | null>(() => winnerFromScore(fixture.prediction));
  const [score, setScore] = useState<Score>(
    () => fixture.prediction ?? { homeScore: 0, awayScore: 0 }
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const alive = useRef(true);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const tick = useSharedValue(0);

  useEffect(() => {
    if (!saved) {
      tick.value = 0;
      return;
    }

    tick.value = reduceMotion
      ? 1
      : withDelay(TICK_DELAY_MS, withSpring(1, { stiffness: 260, damping: 20 }));
  }, [reduceMotion, saved, tick]);

  useEffect(
    () => () => {
      alive.current = false;
      if (savedTimer.current !== null) {
        clearTimeout(savedTimer.current);
      }
    },
    []
  );

  const valid = winner !== null && isScoreConsistent(winner, score);

  const selectWinner = (next: Winner) => {
    setWinner(next);
    setScore((previous) => (isScoreConsistent(next, previous) ? previous : defaultScoreFor(next)));
  };

  const confirm = async () => {
    if (!winner || !valid || saving || saved) {
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      await onConfirmPick(fixture.id, score);
    } catch (error) {
      if (alive.current) {
        setSaveError(error instanceof Error ? error.message : 'Could not save your pick.');
        setSaving(false);
      }
      return;
    }

    if (!alive.current) {
      return;
    }

    setSaving(false);
    setSaved(true);
    AccessibilityInfo.announceForAccessibility('Pick saved');

    if (Platform.OS !== 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined
      );
    }

    savedTimer.current = setTimeout(onSaved, SAVED_HOLD_MS);
  };

  const message = saveError ?? (winner && !valid ? consistencyMessage(winner) : null);

  const successTickStyle = useAnimatedStyle(() => ({
    opacity: tick.value,
    transform: [{ scale: 0.7 + tick.value * 0.3 }],
  }));

  return (
    <>
      <View
        accessibilityElementsHidden={saving || saved}
        importantForAccessibility={saving || saved ? 'no-hide-descendants' : 'auto'}
        pointerEvents={saving || saved ? 'none' : 'auto'}
        style={styles.picker}
      >
        <WinnerPicker
          awayCrest={fixture.awayCrest}
          awayName={fixture.awayTeam}
          awayShort={fixture.awayShort}
          homeCrest={fixture.homeCrest}
          homeName={fixture.homeTeam}
          homeShort={fixture.homeShort}
          onSelect={selectWinner}
          winner={winner}
        />

        <View style={styles.scoreRow}>
          {winner ? (
            <>
              <ScoreStepper
                label="home score"
                onChange={(value) => setScore((previous) => ({ ...previous, homeScore: value }))}
                value={score.homeScore}
              />
              <ThemedText style={styles.colon}>:</ThemedText>
              <ScoreStepper
                label="away score"
                onChange={(value) => setScore((previous) => ({ ...previous, awayScore: value }))}
                value={score.awayScore}
              />
            </>
          ) : (
            <ThemedText themeColor="textSecondary" type="small">
              Choose a result to set the score
            </ThemedText>
          )}
        </View>

        <View style={styles.messageSlot}>
          {message ? (
            <ThemedText
              accessibilityLiveRegion="polite"
              style={{ color: theme.danger }}
              type="caption"
            >
              {message}
            </ThemedText>
          ) : null}
        </View>
      </View>

      <Animated.View
        style={[
          styles.confirmButton,
          {
            opacity: saved || (valid && !saving) ? 1 : 0.4,
            backgroundColor: saved ? theme.success : theme.tint,
          },
        ]}
      >
        <Pressable
          accessibilityLabel={saved ? 'Pick saved' : `Confirm pick ${formatScore(score)}`}
          accessibilityRole="button"
          accessibilityState={{ busy: saving, disabled: !valid || saving || saved }}
          disabled={!valid || saving || saved}
          onPress={() => void confirm()}
          style={styles.confirmPress}
        >
          <Animated.View style={[styles.confirmContent, { opacity: saved ? 0 : 1 }]}>
            <Check color={theme.onTint} size={18} strokeWidth={3} />
            <ThemedText
              numberOfLines={1}
              style={[styles.confirmText, { color: theme.onTint }]}
              type="smallBold"
            >
              {saving ? 'Saving\u2026' : 'Confirm pick'}
            </ThemedText>
          </Animated.View>

          <Animated.View pointerEvents="none" style={[styles.successTick, successTickStyle]}>
            <Check color={theme.onTint} size={24} strokeWidth={3} />
          </Animated.View>
        </Pressable>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  picker: {
    gap: Spacing.three,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    minHeight: 44,
  },
  colon: {
    fontFamily: Fonts.display,
    fontWeight: 'normal',
    fontSize: 22,
    lineHeight: 28,
  },
  messageSlot: {
    minHeight: 16,
  },
  confirmButton: {
    alignSelf: 'stretch',
    minHeight: 48,
    borderRadius: 24,
  },
  confirmPress: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  confirmContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  successTick: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmText: {
    flexShrink: 0,
  },
});
