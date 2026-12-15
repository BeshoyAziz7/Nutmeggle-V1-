import { Minus, Plus } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { MAX_SCORE, MIN_SCORE, clampScore } from '@/components/matches/match-utils';
import { ThemedText } from '@/components/themed-text';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const BUTTON_SIZE = 44;

type ScoreStepperProps = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
};

export function ScoreStepper({ label, value, onChange, disabled = false }: ScoreStepperProps) {
  const theme = useTheme();

  const decreaseDisabled = disabled || value <= MIN_SCORE;
  const increaseDisabled = disabled || value >= MAX_SCORE;

  const buttonStyle = (isDisabled: boolean) => [
    styles.button,
    {
      backgroundColor: theme.backgroundElement,
      borderColor: theme.backgroundSelected,
      opacity: isDisabled ? 0.4 : 1,
    },
  ];

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityLabel={`Decrease ${label}`}
        accessibilityRole="button"
        accessibilityState={{ disabled: decreaseDisabled }}
        disabled={decreaseDisabled}
        hitSlop={4}
        onPress={() => onChange(clampScore(value - 1))}
        style={buttonStyle(decreaseDisabled)}
      >
        <Minus color={theme.text} size={20} strokeWidth={2.5} />
      </Pressable>

      <ThemedText accessibilityLabel={`${label}: ${value}`} style={styles.value}>
        {value}
      </ThemedText>

      <Pressable
        accessibilityLabel={`Increase ${label}`}
        accessibilityRole="button"
        accessibilityState={{ disabled: increaseDisabled }}
        disabled={increaseDisabled}
        hitSlop={4}
        onPress={() => onChange(clampScore(value + 1))}
        style={buttonStyle(increaseDisabled)}
      >
        <Plus color={theme.text} size={20} strokeWidth={2.5} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  button: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    fontFamily: Fonts.display,
    fontWeight: 'normal',
    minWidth: 28,
    textAlign: 'center',
    fontSize: 22,
    lineHeight: 28,
  },
});
