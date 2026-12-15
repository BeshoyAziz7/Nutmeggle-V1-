import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Line, Path, Rect } from 'react-native-svg';

import { Fonts } from '@/constants/theme';

const STAGE_WIDTH = 320;
const STAGE_HEIGHT = 440;

const BALL_SIZE = 54;
const BALL_LEFT = 169;
const BALL_TOP = 273;
const FLIGHT_X = 72;
const FLIGHT_Y = -222;

const LEG_WIDTH = 260;
const LEG_HEIGHT = 160;
const LEG_LEFT = -92;
const LEG_TOP = 181;

const GOAL_WIDTH = 210;
const GOAL_HEIGHT = 150;

const STRIKE_MS = 450;
const FLIGHT_MS = 480;
const SCENE_MS = 1120;
const FADE_MS = 240;
const TOTAL_MS = SCENE_MS + FADE_MS + 40;

const NET_COLUMNS = Array.from({ length: 9 }, (_, index) => 50 + index * 17);
const NET_ROWS = Array.from({ length: 8 }, (_, index) => 30 + index * 16);

export function KickOffLoader({ onFinish }: { onFinish: () => void }) {
  const reduceMotion = useReducedMotion();

  const screen = useSharedValue(1);
  const legOpacity = useSharedValue(0);
  const legX = useSharedValue(-34);
  const legRotate = useSharedValue(8);
  const ballFlight = useSharedValue(0);
  const ballSpin = useSharedValue(0);
  const impact = useSharedValue(0);
  const net = useSharedValue(0);
  const goalBump = useSharedValue(0);
  const wordmark = useSharedValue(0);
  const glow = useSharedValue(0.4);
  const shakeX = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      legOpacity.value = 1;
      legX.value = 0;
      legRotate.value = 2;
      wordmark.value = withTiming(1, { duration: 200 });
      screen.value = withDelay(900, withTiming(0, { duration: FADE_MS }));
      return;
    }

    legOpacity.value = withDelay(
      60,
      withSequence(
        withTiming(1, { duration: 120 }),
        withDelay(760, withTiming(0, { duration: 200 }))
      )
    );
    legX.value = withDelay(
      60,
      withSequence(
        withTiming(0, { duration: 140, easing: Easing.out(Easing.cubic) }),
        withTiming(-12, { duration: 160, easing: Easing.inOut(Easing.quad) }),
        withTiming(30, { duration: 90, easing: Easing.in(Easing.cubic) }),
        withTiming(42, { duration: 240, easing: Easing.out(Easing.quad) })
      )
    );
    legRotate.value = withDelay(
      60,
      withSequence(
        withTiming(6, { duration: 140, easing: Easing.out(Easing.quad) }),
        withTiming(8, { duration: 160, easing: Easing.inOut(Easing.quad) }),
        withTiming(-2, { duration: 90, easing: Easing.in(Easing.cubic) }),
        withTiming(-12, { duration: 240, easing: Easing.out(Easing.quad) })
      )
    );

    ballFlight.value = withDelay(
      STRIKE_MS,
      withTiming(1, { duration: FLIGHT_MS, easing: Easing.inOut(Easing.cubic) })
    );
    ballSpin.value = withDelay(STRIKE_MS, withTiming(1, { duration: FLIGHT_MS }));
    impact.value = withDelay(
      STRIKE_MS,
      withSequence(withTiming(1, { duration: 0 }), withTiming(0, { duration: 320 }))
    );

    net.value = withDelay(
      STRIKE_MS + FLIGHT_MS,
      withSequence(withTiming(1, { duration: 80 }), withTiming(0, { duration: 260 }))
    );
    goalBump.value = withDelay(
      STRIKE_MS + FLIGHT_MS,
      withSequence(withTiming(1, { duration: 90 }), withTiming(0, { duration: 240 }))
    );

    shakeX.value = withDelay(
      STRIKE_MS,
      withSequence(
        withTiming(-4, { duration: 40 }),
        withTiming(4, { duration: 50 }),
        withTiming(0, { duration: 80 })
      )
    );

    wordmark.value = withDelay(280, withTiming(1, { duration: 320 }));
    glow.value = withRepeat(
      withTiming(1, { duration: 1_900, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );

    screen.value = withDelay(SCENE_MS, withTiming(0, { duration: FADE_MS }));
  }, [
    ballFlight,
    ballSpin,
    goalBump,
    glow,
    impact,
    legOpacity,
    legRotate,
    legX,
    net,
    reduceMotion,
    screen,
    shakeX,
    wordmark,
  ]);

  useEffect(() => {
    const timer = setTimeout(onFinish, reduceMotion ? 1_180 : TOTAL_MS);
    return () => clearTimeout(timer);
  }, [onFinish, reduceMotion]);

  const screenStyle = useAnimatedStyle(() => ({ opacity: screen.value }));

  const legStyle = useAnimatedStyle(() => ({
    opacity: legOpacity.value,
    transform: [{ translateX: legX.value }, { rotate: `${legRotate.value}deg` }],
  }));

  const ballStyle = useAnimatedStyle(() => {
    const flight = ballFlight.value;
    return {
      transform: [
        { translateX: interpolate(flight, [0, 1], [0, FLIGHT_X]) },
        { translateY: interpolate(flight, [0, 0.5, 1], [0, -168, FLIGHT_Y]) },
        { scale: interpolate(flight, [0, 1], [1, 0.52]) },
        { rotate: `${ballSpin.value * 520}deg` },
      ],
    };
  });

  const groundStyle = useAnimatedStyle(() => ({
    opacity: 1 - ballFlight.value,
  }));

  const impactStyle = useAnimatedStyle(() => ({
    opacity: impact.value * 0.85,
    transform: [{ scale: 0.35 + (1 - impact.value) * 1.1 }],
  }));

  const streakStyle = useAnimatedStyle(() => ({
    opacity: interpolate(ballFlight.value, [0, 0.12, 0.5, 1], [0, 0.55, 0.18, 0]),
  }));

  const netStyle = useAnimatedStyle(() => ({
    opacity: net.value * 0.55,
    transform: [{ scale: 0.55 + net.value * 0.7 }],
  }));

  const goalStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + goalBump.value * 0.025 }],
  }));

  const wordmarkStyle = useAnimatedStyle(() => ({
    opacity: wordmark.value * 0.7,
    transform: [{ translateY: (1 - wordmark.value) * 6 }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: (0.45 + glow.value * 0.35) * (1 - ballFlight.value),
  }));

  const stageStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  return (
    <Animated.View
      accessibilityLabel="Nutmeggle is loading"
      accessibilityRole="progressbar"
      style={[styles.overlay, screenStyle]}
    >
      <LinearGradient colors={['#0B1020', '#070A14']} style={styles.fill} />

      <Animated.View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.stage, stageStyle]}
      >
        <Animated.View style={[styles.ballGlow, glowStyle]} />
        <View style={styles.goalLight} />

        <Animated.View style={[styles.goal, goalStyle]}>
          <Svg height={GOAL_HEIGHT} viewBox="0 0 210 150" width={GOAL_WIDTH}>
            <Defs>
              <ClipPath id="kick-goal-net">
                <Path d="M44 148 L34 18 H196 L186 148 Z" />
              </ClipPath>
            </Defs>
            <G clipPath="url(#kick-goal-net)" stroke="#E8F0FF" strokeOpacity={0.14} strokeWidth={1}>
              {NET_COLUMNS.map((x) => (
                <Line key={`c${x}`} x1={x} x2={x} y1={14} y2={150} />
              ))}
              {NET_ROWS.map((y) => (
                <Line key={`r${y}`} x1={30} x2={200} y1={y} y2={y} />
              ))}
            </G>
            <Path
              d="M44 148 L34 18 H196 L186 148"
              fill="none"
              stroke="#E8F0FF"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity={0.42}
              strokeWidth={5}
            />
          </Svg>
        </Animated.View>

        <Animated.View style={[styles.ground, groundStyle]} />

        <Animated.View style={[styles.ball, ballStyle]}>
          <Svg height={BALL_SIZE} viewBox="0 0 54 54" width={BALL_SIZE}>
            <Defs>
              <ClipPath id="kick-ball">
                <Circle cx={27} cy={27} r={25.5} />
              </ClipPath>
            </Defs>
            <Circle cx={27} cy={27} fill="#F6F9FF" r={25.5} />
            <G clipPath="url(#kick-ball)">
              <Path d="M27 15 L37 22 L33 34 L21 34 L17 22 Z" fill="#111A2E" />
              <Path d="M6 0 L18 7 L13 19 L1 13 Z" fill="#111A2E" />
              <Path d="M49 5 L54 19 L41 21 L37 8 Z" fill="#111A2E" />
              <Path d="M0 33 L14 31 L16 44 L3 47 Z" fill="#111A2E" />
              <Path d="M35 42 L48 36 L53 49 L40 54 Z" fill="#111A2E" />
              <Path
                d="M27 15 L24 4 M37 22 L49 18 M33 34 L38 46 M21 34 L13 45 M17 22 L6 18"
                stroke="#C9D5EA"
                strokeWidth={1.6}
              />
            </G>
            <Circle cx={27} cy={27} fill="none" r={25.5} stroke="#DCE6F6" strokeWidth={1} />
            <Ellipse
              cx={18}
              cy={16}
              fill="#FFFFFF"
              opacity={0.65}
              rx={9}
              ry={5}
              transform="rotate(-30 18 16)"
            />
          </Svg>

          <Animated.View style={[styles.streaks, streakStyle]}>
            <View style={[styles.streak, { height: 26, left: -2, top: 38 }]} />
            <View style={[styles.streak, { height: 20, left: -13, top: 30 }]} />
            <View style={[styles.streak, { height: 16, left: 8, top: 52 }]} />
          </Animated.View>
        </Animated.View>

        <Animated.View style={[styles.impact, impactStyle]} />
        <Animated.View style={[styles.netHit, netStyle]} />

        <Animated.View style={[styles.leg, legStyle]}>
          <Svg height={LEG_HEIGHT} viewBox="0 0 260 160" width={LEG_WIDTH}>
            <Path d="M14 -4 L136 84" stroke="#1E5FE0" strokeLinecap="round" strokeWidth={46} />
            <Path
              d="M18 -10 L126 68"
              stroke="#5B9BFF"
              strokeLinecap="round"
              strokeOpacity={0.55}
              strokeWidth={13}
            />
            <Path
              d="M118 58 C142 50 168 64 180 82 C192 96 212 98 228 104 C248 111 252 126 236 133 L150 138 C128 139 118 124 120 102 Z"
              fill="#F4F8FF"
            />
            <Path d="M136 132 L240 127" stroke="#C9D6EA" strokeLinecap="round" strokeWidth={9} />
            <Rect fill="#C9D6EA" height={8} rx={2} width={8} x={146} y={134} />
            <Rect fill="#C9D6EA" height={8} rx={2} width={8} x={176} y={133} />
            <Rect fill="#C9D6EA" height={8} rx={2} width={8} x={206} y={130} />
            <Path
              d="M152 93 C172 97 198 103 220 113"
              fill="none"
              stroke="#2D7BF7"
              strokeLinecap="round"
              strokeWidth={8}
            />
            <Path d="M121 68 L121 98" stroke="#22C55E" strokeLinecap="round" strokeWidth={9} />
            <Path
              d="M150 78 L162 84 M158 70 L170 76 M166 62 L178 68"
              stroke="#C9D6EA"
              strokeLinecap="round"
              strokeWidth={3}
            />
          </Svg>
        </Animated.View>

        <Animated.Text allowFontScaling={false} style={[styles.wordmark, wordmarkStyle]}>
          NUTMEGGLE
        </Animated.Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    alignItems: 'center',
    backgroundColor: '#0B1020',
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
    zIndex: 100,
  },
  fill: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  stage: {
    alignSelf: 'center',
    height: STAGE_HEIGHT,
    width: STAGE_WIDTH,
  },
  ballGlow: {
    backgroundColor: 'rgba(64, 132, 255, 0.1)',
    borderRadius: 80,
    height: 160,
    left: 116,
    position: 'absolute',
    top: 220,
    width: 160,
  },
  goalLight: {
    backgroundColor: 'rgba(84, 141, 255, 0.07)',
    borderRadius: 130,
    height: 200,
    left: 74,
    position: 'absolute',
    top: -30,
    width: 250,
  },
  goal: {
    height: GOAL_HEIGHT,
    position: 'absolute',
    right: -6,
    top: 6,
    transformOrigin: 'center',
    width: GOAL_WIDTH,
  },
  ground: {
    backgroundColor: 'rgba(92, 154, 255, 0.22)',
    borderRadius: 50,
    height: 34,
    left: 138,
    position: 'absolute',
    top: 314,
    width: 116,
  },
  ball: {
    height: BALL_SIZE,
    left: BALL_LEFT,
    position: 'absolute',
    top: BALL_TOP,
    width: BALL_SIZE,
  },
  streaks: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  streak: {
    backgroundColor: '#F6F9FF',
    borderRadius: 2,
    position: 'absolute',
    transform: [{ rotate: '16deg' }],
    width: 4,
  },
  impact: {
    borderColor: '#FFFFFF',
    borderRadius: 56,
    borderWidth: 2,
    height: 112,
    left: 132,
    position: 'absolute',
    top: 240,
    width: 112,
  },
  netHit: {
    backgroundColor: 'rgba(226, 240, 255, 0.6)',
    borderRadius: 34,
    height: 68,
    left: 234,
    position: 'absolute',
    top: 44,
    width: 68,
  },
  leg: {
    height: LEG_HEIGHT,
    left: LEG_LEFT,
    position: 'absolute',
    top: LEG_TOP,
    transformOrigin: 'left top',
    width: LEG_WIDTH,
  },
  wordmark: {
    bottom: 6,
    color: '#F4F6F8',
    fontFamily: Fonts.display,
    fontSize: 18,
    left: 0,
    letterSpacing: 7,
    position: 'absolute',
    right: 0,
    textAlign: 'center',
  },
});
