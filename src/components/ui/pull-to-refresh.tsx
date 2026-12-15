import * as Haptics from 'expo-haptics';
import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type Component, type ReactElement } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, GestureStateManager, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  Extrapolation,
  interpolate,
  interpolateColor,
  runOnJS,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedStyle,
  useReducedMotion,
  useScrollOffset,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const TRIGGER_DISTANCE = 76;
const MAX_PULL = 136;
const REST_DISTANCE = 64;
const OVERPULL_RESISTANCE = 0.4;
const ACTIVATION_DISTANCE = 6;
const MAX_ACTIVATION_DRIFT = 32;
const MAX_ACTIVATION_DRIFT_RATIO = 0.75;
const TOP_OFFSET = 1;
const MIN_VISIBLE_MS = 700;

const PILL_HEIGHT = 46;
const RING_SIZE = 32;
const RING_RADIUS = 14;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const SPIN_DURATION_MS = 780;
const BALL_SPIN_DURATION_MS = 1150;

const PULL_SPRING = { damping: 20, stiffness: 220, mass: 0.85 };
const SETTLE_SPRING = { damping: 25, stiffness: 260, mass: 0.9 };

type Phase = 'pull' | 'release' | 'refresh';

const PHASE_LABEL: Record<Phase, string> = {
  pull: 'Pull to refresh',
  release: 'Release to refresh',
  refresh: 'Refreshing',
};

export type PullToRefreshScrollProps = {
  ref: (instance: unknown | null) => void;
  bounces: false;
  overScrollMode: 'never';
};

type PullToRefreshProps = {
  refreshing: boolean;
  onRefresh: () => void;
  children: (scrollProps: PullToRefreshScrollProps) => ReactElement;
  style?: StyleProp<ViewStyle>;
  indicatorOffset?: number;
  topGap?: number;
};

export function PullToRefresh({
  refreshing,
  onRefresh,
  children,
  style,
  indicatorOffset = 0,
  topGap = 0,
}: PullToRefreshProps) {
  const halfTopGap = topGap / 2;
  const reduceMotion = useReducedMotion();
  const startedAt = useRef(0);
  const active = useRef(false);
  const onRefreshRef = useRef(onRefresh);

  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  const scrollRef = useAnimatedRef<Component>();
  const scrollOffset = useScrollOffset(scrollRef);
  const pull = useSharedValue(0);
  const progress = useSharedValue(0);
  const spinning = useSharedValue(false);
  const rotation = useSharedValue(0);
  const ballRotation = useSharedValue(0);

  const startedAtTop = useSharedValue(false);
  const anchorX = useSharedValue(0);
  const anchorY = useSharedValue(0);
  const anchorSet = useSharedValue(false);
  const panAnchorX = useSharedValue(0);
  const panAnchorY = useSharedValue(0);
  const travelAtActivationX = useSharedValue(0);
  const travelAtActivationY = useSharedValue(0);
  const lastDx = useSharedValue(0);
  const lastDy = useSharedValue(0);
  const activated = useSharedValue(false);
  const pullFailed = useSharedValue(false);
  const sessionActive = useSharedValue(false);
  const sessionToken = useRef(0);

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pull.value }],
  }));

  const startSpin = useCallback(() => {
    if (reduceMotion) {
      return;
    }
    rotation.set(
      withRepeat(
        withTiming(rotation.get() + 360, {
          duration: SPIN_DURATION_MS,
          easing: Easing.linear,
        }),
        -1,
        false
      )
    );
    ballRotation.set(
      withRepeat(
        withTiming(ballRotation.get() + 360, {
          duration: BALL_SPIN_DURATION_MS,
          easing: Easing.linear,
        }),
        -1,
        false
      )
    );
  }, [ballRotation, reduceMotion, rotation]);

  const beginSession = useCallback(() => {
    startedAt.current = Date.now();
    active.current = true;
    sessionToken.current += 1;
    sessionActive.set(true);
    spinning.set(true);
    startSpin();
  }, [sessionActive, spinning, startSpin]);

  const finishSession = useCallback(() => {
    active.current = false;
    sessionActive.set(false);
    pull.set(withSpring(0, SETTLE_SPRING));
    progress.set(
      withTiming(0, { duration: 220 }, (finished) => {
        if (!finished) {
          return;
        }
        spinning.set(false);
        cancelAnimation(rotation);
        cancelAnimation(ballRotation);
      })
    );
    const token = sessionToken.current;
    setTimeout(() => {
      if (sessionToken.current === token) {
        spinning.set(false);
        cancelAnimation(rotation);
        cancelAnimation(ballRotation);
      }
    }, 300);
  }, [ballRotation, progress, pull, rotation, sessionActive, spinning]);

  const beginRefresh = useCallback(() => {
    if (active.current) {
      return;
    }
    beginSession();
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
    }
    onRefreshRef.current();
  }, [beginSession]);

  useEffect(() => {
    if (refreshing) {
      if (!active.current) {
        beginSession();
        pull.set(withSpring(REST_DISTANCE, PULL_SPRING));
        progress.set(withTiming(1, { duration: 160 }));
      }
      return;
    }

    if (!active.current) {
      return;
    }

    const elapsed = Date.now() - startedAt.current;
    const remaining = Math.max(0, MIN_VISIBLE_MS - elapsed);
    if (remaining === 0) {
      finishSession();
      return;
    }

    const timer = setTimeout(finishSession, remaining);
    return () => clearTimeout(timer);
  }, [beginSession, finishSession, progress, pull, refreshing]);

  const isFocused = useIsFocused();
  const wasFocused = useRef(isFocused);
  useEffect(() => {
    const gainedFocus = isFocused && !wasFocused.current;
    wasFocused.current = isFocused;
    if (!gainedFocus || refreshing) {
      return;
    }
    active.current = false;
    sessionToken.current += 1;
    sessionActive.set(false);
    spinning.set(false);
    cancelAnimation(rotation);
    cancelAnimation(ballRotation);
    pull.set(withSpring(0, SETTLE_SPRING));
    progress.set(withTiming(0, { duration: 180 }));
    pullFailed.set(false);
    anchorSet.set(false);
    activated.set(false);
  }, [
    activated,
    anchorSet,
    ballRotation,
    isFocused,
    progress,
    pull,
    pullFailed,
    refreshing,
    rotation,
    sessionActive,
    spinning,
  ]);

  const panGesture = usePanGesture({
    manualActivation: true,
    maxPointers: 1,
    onTouchesDown: (event) => {
      pullFailed.set(false);
      activated.set(false);
      anchorSet.set(false);
      lastDx.set(0);
      lastDy.set(0);
      startedAtTop.set(scrollOffset.value <= TOP_OFFSET);
      if (!sessionActive.value) {
        spinning.set(false);
        cancelAnimation(rotation);
        cancelAnimation(ballRotation);
        if (pull.value > 0.5) {
          pull.set(withSpring(0, SETTLE_SPRING));
        }
        if (progress.value > 0) {
          progress.set(withTiming(0, { duration: 180 }));
        }
      }
    },
    onTouchesMove: (event) => {
      if (sessionActive.value || event.numberOfTouches > 1) {
        return;
      }
      const touch = event.allTouches[0];
      if (!touch) {
        return;
      }
      if (activated.value) {
        return;
      }

      if (!startedAtTop.value) {
        return;
      }

      if (scrollOffset.value > TOP_OFFSET) {
        anchorSet.set(false);
        return;
      }
      if (!anchorSet.value) {
        anchorX.set(touch.absoluteX);
        anchorY.set(touch.absoluteY);
        anchorSet.set(true);
        return;
      }

      const dx = touch.absoluteX - anchorX.value;
      const dy = touch.absoluteY - anchorY.value;

      if (scrollOffset.value > TOP_OFFSET || dy <= 0 || dy < ACTIVATION_DISTANCE) {
        return;
      }
      if (
        pullFailed.value ||
        Math.abs(dx) > Math.abs(dy) * MAX_ACTIVATION_DRIFT_RATIO ||
        Math.abs(dx) >= MAX_ACTIVATION_DRIFT
      ) {
        return;
      }

      lastDx.set(dx);
      lastDy.set(dy);
      GestureStateManager.activate(event.handlerTag);
    },
    onActivate: (event) => {
      activated.set(true);
      panAnchorX.set(event.absoluteX);
      panAnchorY.set(event.absoluteY);
      travelAtActivationX.set(lastDx.value);
      travelAtActivationY.set(lastDy.value);
      const distance = Math.max(0, lastDy.value - ACTIVATION_DISTANCE);
      pull.set(distance);
      progress.set(Math.min(distance / TRIGGER_DISTANCE, 1));
    },
    onUpdate: (event) => {
      const travelX = event.absoluteX - panAnchorX.value + travelAtActivationX.value;
      const travelY = event.absoluteY - panAnchorY.value + travelAtActivationY.value;
      if (
        !sessionActive.value &&
        !pullFailed.value &&
        (scrollOffset.value > TOP_OFFSET ||
          (Math.abs(travelX) > ACTIVATION_DISTANCE && Math.abs(travelX) > Math.abs(travelY)))
      ) {
        pullFailed.set(true);
        GestureStateManager.deactivate(event.handlerTag);
        return;
      }
      if (pullFailed.value) {
        return;
      }
      const raw = Math.max(0, travelY - ACTIVATION_DISTANCE);
      const resisted =
        raw <= TRIGGER_DISTANCE
          ? raw
          : TRIGGER_DISTANCE + (raw - TRIGGER_DISTANCE) * OVERPULL_RESISTANCE;
      pull.set(Math.min(resisted, MAX_PULL));
      progress.set(Math.min(raw / TRIGGER_DISTANCE, 1));
    },
    onDeactivate: (event) => {
      if (sessionActive.value) {
        pull.set(withSpring(REST_DISTANCE, PULL_SPRING));
        progress.set(withTiming(1, { duration: 140 }));
        return;
      }

      if (pullFailed.value) {
        pull.set(withSpring(0, SETTLE_SPRING));
        progress.set(withTiming(0, { duration: 180 }));
        return;
      }

      const distance =
        event.absoluteY - panAnchorY.value + travelAtActivationY.value - ACTIVATION_DISTANCE;
      if (!event.canceled && distance >= TRIGGER_DISTANCE) {
        sessionActive.set(true);
        pull.set(withSpring(REST_DISTANCE, PULL_SPRING));
        progress.set(withTiming(1, { duration: 140 }));
        runOnJS(beginRefresh)();
        return;
      }

      pull.set(withSpring(0, SETTLE_SPRING));
      progress.set(withTiming(0, { duration: 180 }));
    },
    onFinalize: () => {
      activated.set(false);
      pullFailed.set(false);
      if (!sessionActive.value && (pull.value > 0.5 || progress.value > 0)) {
        pull.set(withSpring(0, SETTLE_SPRING));
        progress.set(withTiming(0, { duration: 180 }));
      }
    },
  });

  return (
    <View style={[styles.container, style, halfTopGap > 0 && { marginTop: -halfTopGap }]}>
      <GestureDetector gesture={panGesture}>
        <View style={styles.container}>
          <Animated.View
            style={[styles.container, contentStyle, halfTopGap > 0 && { paddingTop: halfTopGap }]}
          >
            {children({
              ref: scrollRef as unknown as (instance: unknown | null) => void,
              bounces: false,
              overScrollMode: 'never',
            })}
          </Animated.View>
        </View>
      </GestureDetector>

      <RefreshIndicator
        ballRotation={ballRotation}
        progress={progress}
        pull={pull}
        rotation={rotation}
        spinning={spinning}
        top={indicatorOffset}
      />
    </View>
  );
}

type RefreshIndicatorProps = {
  pull: SharedValue<number>;
  progress: SharedValue<number>;
  spinning: SharedValue<boolean>;
  rotation: SharedValue<number>;
  ballRotation: SharedValue<number>;
  top: number;
};

function RefreshIndicator({
  pull,
  progress,
  spinning,
  rotation,
  ballRotation,
  top,
}: RefreshIndicatorProps) {
  const theme = useTheme();
  const [phase, setPhase] = useState<Phase>('pull');

  useAnimatedReaction(
    () => (spinning.value ? 2 : progress.value >= 1 ? 1 : 0),
    (next, previous) => {
      if (next === previous) {
        return;
      }
      if (next === 1 && previous === 0 && Platform.OS !== 'web') {
        runOnJS(tickHaptic)();
      }
      runOnJS(setPhase)(next === 2 ? 'refresh' : next === 1 ? 'release' : 'pull');
    }
  );

  const pillStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const enter = interpolate(p, [0, 0.14, 1], [0, 1, 1], Extrapolation.CLAMP);
    return {
      opacity: enter,
      transform: [
        { translateY: pull.value / 2 - PILL_HEIGHT / 2 },
        { scale: 0.92 + 0.08 * Math.min(p, 1) },
      ],
    };
  });

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-90 + (spinning.value ? rotation.value : 0)}deg` }],
  }));

  const ballStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spinning.value ? ballRotation.value : progress.value * 200}deg` }],
  }));

  const arcAnimatedProps = useAnimatedProps(() => {
    const filled = spinning.value ? 0.3 : progress.value;
    return {
      strokeDashoffset: RING_CIRCUMFERENCE * (1 - filled),
      stroke: interpolateColor(
        spinning.value ? 1 : progress.value,
        [0, 1],
        [theme.tint, theme.success]
      ),
    };
  });

  const label = PHASE_LABEL[phase];
  const ready = phase !== 'pull';

  return (
    <Animated.View
      accessibilityLabel={phase === 'refresh' ? 'Refreshing' : undefined}
      accessibilityLiveRegion="polite"
      accessibilityRole="progressbar"
      accessibilityState={{ busy: phase === 'refresh' }}
      pointerEvents="none"
      style={[styles.indicator, { top }, pillStyle]}
    >
      <View
        style={[
          styles.pill,
          {
            backgroundColor: theme.backgroundElement,
            borderColor: theme.backgroundSelected,
            shadowColor: theme.text,
          },
        ]}
      >
        <View style={styles.ringWrap}>
          <Animated.View style={ringStyle}>
            <Svg height={RING_SIZE} viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`} width={RING_SIZE}>
              <Circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                fill="none"
                r={RING_RADIUS}
                stroke={theme.backgroundSelected}
                strokeWidth={2.5}
              />
              <AnimatedCircle
                animatedProps={arcAnimatedProps}
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                fill="none"
                r={RING_RADIUS}
                stroke={theme.tint}
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeLinecap="round"
                strokeWidth={2.5}
              />
            </Svg>
          </Animated.View>
          <Animated.View style={[styles.ball, ballStyle]}>
            <SoccerBall color={theme.text} fill={theme.background} />
          </Animated.View>
        </View>

        <View style={styles.labelWrap}>
          <ThemedText
            numberOfLines={1}
            style={[styles.label, ready && { color: theme.text }]}
            themeColor={ready ? undefined : 'textSecondary'}
          >
            {label}
          </ThemedText>
        </View>
      </View>
    </Animated.View>
  );
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function SoccerBall({ color, fill }: { color: string; fill: string }) {
  return (
    <Svg height="100%" viewBox="0 0 24 24" width="100%">
      <Circle cx={12} cy={12} fill={fill} r={10.6} stroke={color} strokeWidth={1.3} />
      <Path d="M12 7.8 L16 10.7 L14.5 15.4 L9.5 15.4 L8 10.7 Z" fill={color} />
      {BALL_SEAMS.map((d) => (
        <Path d={d} key={d} stroke={color} strokeLinecap="round" strokeWidth={1.2} />
      ))}
    </Svg>
  );
}

const BALL_SEAMS = [
  'M12 7.8 L12 2.2',
  'M16 10.7 L21.2 9',
  'M14.5 15.4 L17.9 19.3',
  'M9.5 15.4 L6.1 19.3',
  'M8 10.7 L2.8 9',
];

function tickHaptic() {
  if (Platform.OS === 'web') {
    return;
  }
  void Haptics.selectionAsync().catch(() => undefined);
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  indicator: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  pill: {
    height: PILL_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: PILL_HEIGHT / 2,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 6,
  },
  ringWrap: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ball: {
    position: 'absolute',
    width: 17,
    height: 17,
  },
  labelWrap: {
    width: 104,
  },
  label: {
    fontSize: 12,
    fontWeight: 500,
    lineHeight: 16,
  },
});
