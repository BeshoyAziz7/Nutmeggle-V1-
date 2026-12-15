import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { MaxContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const LINE_OPACITY = 0.06;
const LINE_WIDTH = 1.5;
const SPOT_RADIUS = 2.5;

const PITCH_WIDTH_M = 68;
const PENALTY_BOX_WIDTH_M = 40.32;
const PENALTY_BOX_DEPTH_M = 16.5;
const GOAL_AREA_WIDTH_M = 18.32;
const GOAL_AREA_DEPTH_M = 5.5;
const PENALTY_SPOT_DEPTH_M = 11;
const CENTRE_CIRCLE_RADIUS_M = 9.15;

type PitchGeometry = {
  left: number;
  right: number;
  top: number;
  bottom: number;
  centreX: number;
  centreY: number;
  penaltyBoxLeft: number;
  penaltyBoxRight: number;
  penaltyBoxDepth: number;
  goalAreaLeft: number;
  goalAreaRight: number;
  goalAreaDepth: number;
  penaltySpotDepth: number;
  centreCircleRadius: number;
};

function pitchGeometry(width: number, height: number): PitchGeometry {
  const inset = LINE_WIDTH / 2;
  const left = inset;
  const right = width - inset;
  const top = inset;
  const bottom = height - inset;
  const metre = (right - left) / PITCH_WIDTH_M;
  const centreX = width / 2;
  const centreY = height / 2;

  return {
    left,
    right,
    top,
    bottom,
    centreX,
    centreY,
    penaltyBoxLeft: centreX - (PENALTY_BOX_WIDTH_M * metre) / 2,
    penaltyBoxRight: centreX + (PENALTY_BOX_WIDTH_M * metre) / 2,
    penaltyBoxDepth: PENALTY_BOX_DEPTH_M * metre,
    goalAreaLeft: centreX - (GOAL_AREA_WIDTH_M * metre) / 2,
    goalAreaRight: centreX + (GOAL_AREA_WIDTH_M * metre) / 2,
    goalAreaDepth: GOAL_AREA_DEPTH_M * metre,
    penaltySpotDepth: PENALTY_SPOT_DEPTH_M * metre,
    centreCircleRadius: CENTRE_CIRCLE_RADIUS_M * metre,
  };
}

function boxPath(goalLine: number, depth: number, left: number, right: number, direction: 1 | -1) {
  return `M${left} ${goalLine}V${goalLine + depth * direction}H${right}V${goalLine}`;
}

export function PitchBackdrop() {
  const theme = useTheme();
  const window = useWindowDimensions();
  const width = Math.min(window.width, MaxContentWidth);
  const height = window.height;
  const pitch = width > 0 && height > 0 ? pitchGeometry(width, height) : null;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={styles.stage}
    >
      {pitch ? (
        <Svg height={height} viewBox={`0 0 ${width} ${height}`} width={width}>
          <G fill="none" stroke={theme.text} strokeOpacity={LINE_OPACITY} strokeWidth={LINE_WIDTH}>
            <Rect
              height={pitch.bottom - pitch.top}
              width={pitch.right - pitch.left}
              x={pitch.left}
              y={pitch.top}
            />
            <Path d={`M${pitch.left} ${pitch.centreY}H${pitch.right}`} />
            <Circle cx={pitch.centreX} cy={pitch.centreY} r={pitch.centreCircleRadius} />

            <Path
              d={boxPath(
                pitch.top,
                pitch.penaltyBoxDepth,
                pitch.penaltyBoxLeft,
                pitch.penaltyBoxRight,
                1
              )}
            />
            <Path
              d={boxPath(
                pitch.top,
                pitch.goalAreaDepth,
                pitch.goalAreaLeft,
                pitch.goalAreaRight,
                1
              )}
            />
            <Path
              d={boxPath(
                pitch.bottom,
                pitch.penaltyBoxDepth,
                pitch.penaltyBoxLeft,
                pitch.penaltyBoxRight,
                -1
              )}
            />
            <Path
              d={boxPath(
                pitch.bottom,
                pitch.goalAreaDepth,
                pitch.goalAreaLeft,
                pitch.goalAreaRight,
                -1
              )}
            />
          </G>

          <Circle
            cx={pitch.centreX}
            cy={pitch.centreY}
            fill={theme.text}
            fillOpacity={LINE_OPACITY}
            r={SPOT_RADIUS}
          />
          <Circle
            cx={pitch.centreX}
            cy={pitch.top + pitch.penaltySpotDepth}
            fill={theme.text}
            fillOpacity={LINE_OPACITY}
            r={SPOT_RADIUS}
          />
          <Circle
            cx={pitch.centreX}
            cy={pitch.bottom - pitch.penaltySpotDepth}
            fill={theme.text}
            fillOpacity={LINE_OPACITY}
            r={SPOT_RADIUS}
          />
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    alignItems: 'center',
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    overflow: 'hidden',
    position: 'absolute',
    right: 0,
    top: 0,
  },
});
