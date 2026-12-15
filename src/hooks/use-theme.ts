import { Colors } from '@/constants/theme';
import { useThemePreference } from '@/providers/theme-provider';

export function useTheme() {
  const { scheme } = useThemePreference();

  return Colors[scheme];
}
