import * as Haptics from 'expo-haptics';
import { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Fonts, Spacing } from '@/constants/theme';
import { useCountUp } from '@/hooks/use-count-up';
import { useTheme } from '@/hooks/use-theme';
import { RESULTS_REVEAL_OVERLAY, setOverlayOpen } from '@/lib/overlay';
import type { ResultsRevealSummary } from '@/lib/results-reveal';

const COUNT_MS = 900;
const COUNT_STEPS = 20;
const STAMP_DELAY_MS = 420;

const CONFETTI_COLORS = ['#F5C451', '#FF5F00', '#4ADE80', '#9CC6E0'];

type ConfettiPieceSpec = {
  left: number;
  size: number;
  color: string;
  delay: number;
  duration: number;
  sway: number;
  tilt: number;
};

const CONFETTI: ConfettiPieceSpec[] = Array.from({ length: 16 }, (_, index) => ({
  left: ((index * 37 + 11) % 100) / 100,
  size: 5 + (index % 3) * 2,
  color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
  delay: (index % 5) * 55,
  duration: 900 + (index % 4) * 180,
  sway: 12 + (index % 3) * 8,
  tilt: (index % 2 === 0 ? 1 : -1) * (20 + (index % 4) * 15),
}));

type ResultsRevealProps = {
  summary: ResultsRevealSummary | null;
  onClose: () => void;
};

export function ResultsReveal({ summary, onClose }: ResultsRevealProps) {
  useEffect(() => {
    setOverlayOpen(RESULTS_REVEAL_OVERLAY, summary !== null);
    return () => setOverlayOpen(RESULTS_REVEAL_OVERLAY, false);
  }, [summary]);

  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible={summary !== null}
    >
      {summary ? <RevealPanel onClose={onClose} summary={summary} /> : null}
    </Modal>
  );
}

function RevealPanel({ summary, onClose }: { summary: ResultsRevealSummary; onClose: () => void }) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { height } = useWindowDimensions();
  const points = useCountUp(summary.points, COUNT_MS, COUNT_STEPS);
  const announced = useRef(false);

  const enter = useSharedValue(0);
  const stamp = useSharedValue(0);

  useEffect(() => {
    enter.value = reduceMotion ? 1 : withSpring(1, { stiffness: 240, damping: 22 });
    stamp.value =
      summary.exact > 0
        ? reduceMotion
          ? 1
          : withDelay(STAMP_DELAY_MS, withSpring(1, { stiffness: 220, damping: 16 }))
        : 0;
  }, [enter, reduceMotion, stamp, summary.exact]);

  useEffect(() => {
    if (announced.current) {
      return;
    }
    announced.current = true;

    if (Platform.OS !== 'web') {
      void (
        summary.points > 0
          ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
          : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
      ).catch(() => undefined);
    }

    const timer = setTimeout(() => {
      AccessibilityInfo.announceForAccessibility(
        `Gameweek ${summary.gameweek} results. ${summary.points} points. ${factsLine(summary)}${exactLine(summary)}`
      );
    }, 350);

    return () => clearTimeout(timer);
  }, [summary]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: enter.value,
    transform: [{ scale: 0.94 + enter.value * 0.06 }],
  }));

  const stampStyle = useAnimatedStyle(() => ({
    opacity: stamp.value,
    transform: [{ rotate: '-8deg' }, { scale: 1.6 - stamp.value * 0.6 }],
  }));

  const headline =
    summary.exact > 0
      ? 'A golden week.'
      : summary.points > 0
        ? 'The calls landed.'
        : 'Fine margins.';
  const exact = exactLine(summary);

  return (
    <View style={styles.overlay}>
      <Pressable
        accessibilityLabel="Close results"
        accessibilityRole="button"
        onPress={onClose}
        style={StyleSheet.absoluteFill}
      >
        <View style={styles.backdrop} />
      </Pressable>

      {!reduceMotion ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
        >
          {CONFETTI.map((piece, index) => (
            <ConfettiPiece fall={height} index={index} key={index} piece={piece} />
          ))}
        </View>
      ) : null}

      <Animated.View
        accessibilityLabel={`Gameweek ${summary.gameweek} results, ${summary.points} points. ${factsLine(summary)}${exact}`}
        accessibilityViewIsModal
        style={[
          styles.card,
          {
            backgroundColor: theme.backgroundElement,
            borderColor: theme.backgroundSelected,
          },
          cardStyle,
        ]}
      >
        <ThemedText style={styles.kicker} themeColor="textSecondary" type="caption">
          {`Full time \u00b7 Gameweek ${summary.gameweek}`}
        </ThemedText>

        <View style={styles.pointsRow}>
          <View style={styles.pointsBlock}>
            <ThemedText style={styles.points}>{points}</ThemedText>
            <ThemedText style={styles.pointsUnit} themeColor="textSecondary" type="smallBold">
              pts
            </ThemedText>
          </View>

          {summary.exact > 0 ? (
            <Animated.View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={[
                styles.stamp,
                { backgroundColor: theme.goldMuted, borderColor: theme.gold },
                stampStyle,
              ]}
            >
              <ThemedText style={[styles.stampText, { color: theme.gold }]}>
                {summary.exact > 1 ? `EXACT \u00d7${summary.exact}` : 'EXACT'}
              </ThemedText>
            </Animated.View>
          ) : null}
        </View>

        <View style={styles.copy}>
          <ThemedText style={styles.headline}>{headline}</ThemedText>
          <ThemedText style={styles.facts} themeColor="textSecondary" type="small">
            {factsLine(summary)}
            {exact}
          </ThemedText>
        </View>

        <Pressable
          accessibilityLabel="Continue"
          accessibilityRole="button"
          onPress={onClose}
          style={[styles.button, { backgroundColor: theme.tint }]}
        >
          <ThemedText style={[styles.buttonText, { color: theme.onTint }]} type="smallBold">
            Continue
          </ThemedText>
        </Pressable>
      </Animated.View>
    </View>
  );
}

function factsLine(summary: ResultsRevealSummary): string {
  if (summary.scored === 1) {
    return summary.hits === 1 ? 'Your pick landed.' : 'Your pick missed.';
  }
  return `${summary.hits} of ${summary.scored} picks landed.`;
}

function exactLine(summary: ResultsRevealSummary): string {
  if (summary.exact === 0) {
    return '';
  }
  return summary.exact === 1 ? ' One exact score.' : ` ${summary.exact} exact scores.`;
}

type ConfettiPieceProps = {
  piece: ConfettiPieceSpec;
  index: number;
  fall: number;
};

function ConfettiPiece({ piece, index, fall }: ConfettiPieceProps) {
  const progress = useSharedValue(0);
  const { width } = useWindowDimensions();

  useEffect(() => {
    progress.value = withDelay(
      piece.delay,
      withTiming(1, { duration: piece.duration, easing: Easing.in(Easing.quad) })
    );
  }, [piece.delay, piece.duration, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: progress.value > 0.85 ? Math.max(0, (1 - progress.value) / 0.15) : 1,
    transform: [
      { translateY: -24 + progress.value * (fall + 24) },
      { translateX: Math.sin(progress.value * Math.PI * 2 + index) * piece.sway },
      { rotate: `${progress.value * 540 + piece.tilt}deg` },
    ],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.confetti,
        {
          left: Math.max(0, width * piece.left - piece.size / 2),
          width: piece.size,
          height: piece.size * 1.6,
          backgroundColor: piece.color,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 10, 14, 0.72)',
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 20,
    borderWidth: 1,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  kicker: {
    letterSpacing: 0.4,
  },
  pointsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  pointsBlock: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.one,
  },
  points: {
    fontFamily: Fonts.display,
    fontSize: 64,
    lineHeight: 68,
    fontVariant: ['tabular-nums'],
  },
  pointsUnit: {
    paddingBottom: Spacing.three,
  },
  stamp: {
    borderWidth: 2,
    borderRadius: 10,
    paddingHorizontal: Spacing.two + Spacing.half,
    paddingVertical: Spacing.one,
  },
  stampText: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  copy: {
    gap: Spacing.one,
  },
  headline: {
    fontFamily: Fonts.display,
    fontSize: 20,
    lineHeight: 26,
  },
  facts: {
    lineHeight: 20,
  },
  button: {
    minHeight: 48,
    marginTop: Spacing.one,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  buttonText: {
    fontSize: 15,
  },
  confetti: {
    position: 'absolute',
    top: 0,
    borderRadius: 1,
  },
});
