import { router, usePathname, type Href } from 'expo-router';
import { CalendarDays, Target, Trophy, User, Users, type LucideIcon } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import {
  Animated as RNAnimated,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export const TOP_NAV_BAR_HEIGHT = 52;

const ICON_CROSSFADE_MS = 200;
const PRESS_SCALE = 0.97;

const ENTRANCE_SPRING = { stiffness: 300, damping: 26 };
const PRESS_SPRING = { stiffness: 350, damping: 30 };

type NavHref = Href | '/';

export type TabItem = {
  name: string;
  label: string;
  Icon: LucideIcon;
  href: NavHref;
};

export const TAB_ITEMS: TabItem[] = [
  { name: 'index', label: 'Matches', Icon: CalendarDays, href: '/' },
  { name: 'picks', label: 'My Picks', Icon: Target, href: '/picks' },
  {
    name: 'leaderboard',
    label: 'Leaderboard',
    Icon: Trophy,
    href: '/leaderboard',
  },
  { name: 'leagues', label: 'Leagues', Icon: Users, href: '/leagues' },
  { name: 'profile', label: 'Profile', Icon: User, href: '/profile' },
];

function getTabPath(item: TabItem) {
  const href = item.href as Href;
  return typeof href === 'string' ? href : href.pathname;
}

function getActiveTabName(pathname: string) {
  const active = TAB_ITEMS.find((item) => {
    const path = getTabPath(item);
    return path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`);
  });

  return active?.name;
}
export type TopNavBarProps = {
  style?: StyleProp<ViewStyle>;
  pagePosition?: RNAnimated.AnimatedInterpolation<number>;
};

export function TopNavBar({ style, pagePosition }: TopNavBarProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const insets = useSafeAreaInsets();
  const entrance = useSharedValue(0);
  const pathname = usePathname();
  const activeName = getActiveTabName(pathname);

  useEffect(() => {
    entrance.value = reduceMotion ? 1 : withSpring(1, ENTRANCE_SPRING);
  }, [entrance, reduceMotion]);

  const entranceStyle = useAnimatedStyle(() => ({
    opacity: entrance.value,
    transform: [{ scale: 0.9 + 0.1 * entrance.value }],
  }));

  return (
    <View pointerEvents="box-none" style={[styles.overlay, { top: insets.top + Spacing.two }]}>
      <Animated.View
        accessibilityLabel="Main navigation"
        accessibilityRole="tablist"
        style={[
          styles.bar,
          {
            backgroundColor: theme.backgroundElement,
            borderColor: theme.backgroundSelected,
          },
          entranceStyle,
          style,
        ]}
      >
        {TAB_ITEMS.map((item, index) => (
          <NavButton
            key={item.name}
            active={item.name === activeName}
            index={index}
            item={item}
            pagePosition={pagePosition}
            onPress={() => {
              if (pathname === getTabPath(item)) {
                return;
              }
              router.navigate(item.href as Href);
            }}
          />
        ))}
      </Animated.View>
    </View>
  );
}

type NavButtonProps = {
  active: boolean;
  index: number;
  item: TabItem;
  pagePosition?: RNAnimated.AnimatedInterpolation<number>;
  onPress: () => void;
};

function NavButton({ active, index, item, pagePosition, onPress }: NavButtonProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const pressScale = useSharedValue(1);

  const [fallbackProgress] = useState(() => new RNAnimated.Value(active ? 1 : 0));
  useEffect(() => {
    if (pagePosition) {
      return;
    }
    if (reduceMotion) {
      fallbackProgress.setValue(active ? 1 : 0);
      return;
    }
    const animation = RNAnimated.timing(fallbackProgress, {
      duration: ICON_CROSSFADE_MS,
      toValue: active ? 1 : 0,
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [active, fallbackProgress, pagePosition, reduceMotion]);

  const expand: RNAnimated.AnimatedInterpolation<number> = useMemo(() => {
    if (!pagePosition) {
      return fallbackProgress.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });
    }
    return pagePosition.interpolate({
      extrapolate: 'clamp',
      inputRange: [index - 1, index, index + 1],
      outputRange: [0, 1, 0],
    });
  }, [fallbackProgress, index, pagePosition]);

  const backgroundAnim = useMemo(
    () =>
      expand.interpolate({
        inputRange: [0, 1],
        outputRange: ['rgba(0, 0, 0, 0)', theme.tintMuted],
      }),
    [expand, theme.tintMuted]
  );
  const inactiveIconOpacity = useMemo(
    () => expand.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
    [expand]
  );

  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
  }));

  const Icon = item.Icon;

  return (
    <Animated.View style={pressStyle}>
      <Pressable
        accessibilityLabel={item.label}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        hitSlop={4}
        onPress={onPress}
        onPressIn={() => {
          if (reduceMotion) {
            return;
          }
          pressScale.set(withTiming(PRESS_SCALE, { duration: 80 }));
        }}
        onPressOut={() => {
          if (reduceMotion) {
            return;
          }
          pressScale.set(withSpring(1, PRESS_SPRING));
        }}
        style={styles.button}
      >
        <RNAnimated.View
          pointerEvents="none"
          style={[styles.buttonBg, { backgroundColor: backgroundAnim }]}
        />

        <View style={styles.iconWrap}>
          <RNAnimated.View
            pointerEvents="none"
            style={[styles.iconLayer, { opacity: inactiveIconOpacity }]}
          >
            <Icon color={theme.textSecondary} size={22} strokeWidth={2} />
          </RNAnimated.View>
          <RNAnimated.View pointerEvents="none" style={[styles.iconLayer, { opacity: expand }]}>
            <Icon color={theme.tint} size={22} strokeWidth={2} />
          </RNAnimated.View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 20,
    alignItems: 'center',
    paddingHorizontal: Spacing.one,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: TOP_NAV_BAR_HEIGHT,
    maxWidth: '100%',
    borderRadius: TOP_NAV_BAR_HEIGHT / 2,
    borderWidth: 1,
    padding: 5,
    gap: Spacing.half,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 8,
  },
  button: {
    height: 40,
    minWidth: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    paddingHorizontal: 8,
  },
  buttonBg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 20,
  },
  iconWrap: {
    width: 22,
    height: 22,
  },
  iconLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});

export default TopNavBar;
