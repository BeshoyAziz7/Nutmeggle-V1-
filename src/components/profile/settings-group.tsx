import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { LinearTransition, useReducedMotion } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SettingsGroupProps = {
  label?: string;
  children: ReactNode;
};

export function SettingsGroup({ label, children }: SettingsGroupProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();

  return (
    <Animated.View
      layout={reduceMotion ? undefined : LinearTransition.duration(220)}
      style={styles.group}
    >
      {label ? (
        <ThemedText style={styles.label} themeColor="textSecondary">
          {label}
        </ThemedText>
      ) : null}

      <Animated.View
        layout={reduceMotion ? undefined : LinearTransition.duration(220)}
        style={[
          styles.card,
          {
            backgroundColor: theme.backgroundElement,
            borderColor: theme.backgroundSelected,
          },
        ]}
      >
        {children}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: Spacing.two,
  },
  label: {
    paddingLeft: Spacing.one,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
});
