import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#0B1020',
    background: '#F1F3F4',
    backgroundElement: '#D9EAF4',
    backgroundSelected: '#9CC6E0',
    textSecondary: '#2C4053',
    hairline: 'rgba(11, 16, 32, 0.10)',
    chip: 'rgba(11, 16, 32, 0.05)',
    chartBar: 'rgba(11, 16, 32, 0.22)',
    tint: '#E4002B',
    onTint: '#FFFFFF',
    tintMuted: 'rgba(228, 0, 43, 0.1)',
    success: '#0A5A2E',
    successMuted: 'rgba(10, 90, 46, 0.14)',
    warning: '#6E4300',
    warningMuted: 'rgba(110, 67, 0, 0.14)',
    gold: '#7A5A00',
    goldMuted: 'rgba(122, 90, 0, 0.14)',
    danger: '#8F001A',
    dangerMuted: 'rgba(143, 0, 26, 0.12)',
    dangerSurface: '#F3DDE1',
  },
  dark: {
    text: '#F4F6F8',
    background: '#1C1D20',
    backgroundElement: '#26282C',
    backgroundSelected: '#5A6068',
    textSecondary: '#A6ADB5',
    hairline: 'rgba(244, 246, 248, 0.12)',
    chip: 'rgba(244, 246, 248, 0.06)',
    chartBar: 'rgba(244, 246, 248, 0.26)',
    tint: '#FF5F00',
    onTint: '#1C1D20',
    tintMuted: 'rgba(255, 95, 0, 0.16)',
    success: '#4ADE80',
    successMuted: 'rgba(74, 222, 128, 0.18)',
    warning: '#FBBF24',
    warningMuted: 'rgba(251, 191, 36, 0.18)',
    gold: '#F5C451',
    goldMuted: 'rgba(245, 196, 81, 0.16)',
    danger: '#F87171',
    dangerMuted: 'rgba(248, 113, 113, 0.18)',
    dangerSurface: '#3D2B2E',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
    display: 'BarlowCondensed-SemiBold',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
    display: 'BarlowCondensed-SemiBold',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
    display: 'BarlowCondensed-SemiBold',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
