import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  LinearTransition,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const CHEVRON_MS = 200;

const ICON_SIZE = 32;
const ICON_GAP = 12;
const ROW_PADDING = Spacing.three;

export const SETTINGS_ROW_INSET = ROW_PADDING + ICON_SIZE + ICON_GAP;

type SettingsRowProps = {
  icon: LucideIcon;
  label: string;
  value?: string;
  accessory?: ReactNode;
  children?: ReactNode;
  expanded?: boolean;
  onToggle?: () => void;
  divider?: boolean;
};

export function SettingsRow({
  icon: Icon,
  label,
  value,
  accessory,
  children,
  expanded = false,
  onToggle,
  divider = false,
}: SettingsRowProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const rotation = useSharedValue(expanded ? 1 : 0);

  useEffect(() => {
    rotation.value = reduceMotion
      ? expanded
        ? 1
        : 0
      : withTiming(expanded ? 1 : 0, { duration: CHEVRON_MS });
  }, [expanded, reduceMotion, rotation]);

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value * 90}deg` }],
  }));

  const interactive = typeof onToggle === 'function';
  const accessibilityLabel = value ? `${label}, ${value}` : label;

  const content = (
    <>
      <View style={[styles.iconChip, { backgroundColor: theme.backgroundSelected }]}>
        <Icon color={theme.text} size={16} strokeWidth={1.75} />
      </View>

      <ThemedText ellipsizeMode="tail" numberOfLines={1} style={styles.label}>
        {label}
      </ThemedText>

      {value ? (
        <ThemedText
          ellipsizeMode="tail"
          numberOfLines={1}
          style={styles.value}
          themeColor="textSecondary"
        >
          {value}
        </ThemedText>
      ) : null}

      {accessory ??
        (interactive ? (
          <Animated.View style={chevronStyle}>
            <ChevronRight color={theme.textSecondary} size={16} strokeWidth={1.75} />
          </Animated.View>
        ) : null)}
    </>
  );

  return (
    <Animated.View layout={reduceMotion ? undefined : LinearTransition.duration(220)}>
      {divider ? <View style={[styles.rowDivider, { backgroundColor: theme.hairline }]} /> : null}

      {interactive ? (
        <Pressable
          accessibilityLabel={accessibilityLabel}
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          onPress={onToggle}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          {content}
        </Pressable>
      ) : (
        <View
          accessible={accessory === undefined}
          accessibilityLabel={accessory === undefined ? accessibilityLabel : undefined}
          style={styles.row}
        >
          {content}
        </View>
      )}

      {interactive && expanded && children ? (
        <Animated.View
          entering={reduceMotion ? undefined : FadeIn.duration(200)}
          layout={reduceMotion ? undefined : LinearTransition.duration(220)}
        >
          <View style={[styles.contentDivider, { backgroundColor: theme.hairline }]} />
          <View style={styles.content}>{children}</View>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: ICON_GAP,
    paddingHorizontal: ROW_PADDING,
    paddingVertical: Spacing.one,
  },
  iconChip: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    flex: 1,
    minWidth: 0,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '500',
  },
  value: {
    flexShrink: 1,
    maxWidth: '50%',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    textAlign: 'right',
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: ROW_PADDING + ICON_SIZE + ICON_GAP,
  },
  contentDivider: {
    height: StyleSheet.hairlineWidth,
  },
  content: {
    padding: Spacing.three,
  },
  pressed: {
    opacity: 0.6,
  },
});
