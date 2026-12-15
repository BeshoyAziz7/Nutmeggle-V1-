import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';

const CARD_RADIUS = 18;
const ACCENT_WIDTH = 4;

type ClubHeaderWashProps = {
  homeColor: string;
  awayColor: string;
  backgroundColor: string;
  opacity: number;
};

export function ClubHeaderWash({
  homeColor,
  awayColor,
  backgroundColor,
  opacity,
}: ClubHeaderWashProps) {
  return (
    <>
      <LinearGradient
        accessibilityElementsHidden
        colors={[homeColor, homeColor, awayColor, awayColor]}
        end={{ x: 1, y: 0 }}
        importantForAccessibility="no-hide-descendants"
        locations={[0, 0.36, 0.64, 1]}
        pointerEvents="none"
        start={{ x: 0, y: 0 }}
        style={[styles.wash, { opacity }]}
      />
      <LinearGradient
        accessibilityElementsHidden
        colors={[`${backgroundColor}00`, backgroundColor]}
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={styles.fade}
      />
    </>
  );
}

const styles = StyleSheet.create({
  wash: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderTopLeftRadius: CARD_RADIUS - ACCENT_WIDTH,
    borderTopRightRadius: CARD_RADIUS - 1,
  },
  fade: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    height: 22,
  },
});
