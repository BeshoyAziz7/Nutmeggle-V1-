import { Flag, Lock } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type GameweekPhase = 'open' | 'live' | 'locked' | 'results';

const PHASE_LABEL: Record<GameweekPhase, string> = {
  open: 'Picks open',
  live: 'Live now',
  locked: 'Locked',
  results: 'Results',
};

const LIVE_PULSE_MS = 900;

export function LiveDot({ color }: { color: string }) {
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      return;
    }
    pulse.value = withRepeat(
      withTiming(0.25, { duration: LIVE_PULSE_MS, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, [pulse, reduceMotion]);

  const pulseStyle = useAnimatedStyle(() => ({ opacity: pulse.value }));

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={[styles.dot, { backgroundColor: color }, pulseStyle]}
    />
  );
}

export function GameweekStatusChip({ phase }: { phase: GameweekPhase }) {
  const theme = useTheme();
  const color =
    phase === 'live' ? theme.danger : phase === 'locked' ? theme.textSecondary : theme.tint;
  const label = PHASE_LABEL[phase];
  const PhaseIcon = phase === 'locked' ? Lock : phase === 'results' ? Flag : null;

  return (
    <View
      accessibilityLabel={`Gameweek status: ${label}`}
      accessible
      style={[
        styles.chip,
        { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected },
      ]}
    >
      {phase === 'live' ? (
        <LiveDot color={color} />
      ) : PhaseIcon ? (
        <PhaseIcon color={color} size={12} strokeWidth={2.5} />
      ) : (
        <View style={[styles.dot, { backgroundColor: color }]} />
      )}
      <ThemedText style={{ color }} type="caption">
        {label}
      </ThemedText>
    </View>
  );
}

export function AccentRule({ idPrefix: _idPrefix = 'accent-rule' }: { idPrefix?: string }) {
  const theme = useTheme();

  return <View style={[styles.rule, { backgroundColor: theme.backgroundSelected }]} />;
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: 999,
    borderWidth: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  rule: {
    height: 1,
    width: '100%',
  },
});
