import { View, type ViewProps } from 'react-native';

import { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useThemePreference } from '@/providers/theme-provider';

export type ThemedViewProps = ViewProps & {
  lightColor?: string;
  darkColor?: string;
  type?: ThemeColor;
};

export function ThemedView({ style, lightColor, darkColor, type, ...otherProps }: ThemedViewProps) {
  const theme = useTheme();
  const { scheme } = useThemePreference();

  const backgroundColor = type
    ? theme[type]
    : ((scheme === 'light' ? lightColor : darkColor) ?? theme.background);

  return <View style={[{ backgroundColor }, style]} {...otherProps} />;
}
