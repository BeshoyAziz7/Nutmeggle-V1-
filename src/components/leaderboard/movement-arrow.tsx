import { ArrowDown, ArrowUp } from 'lucide-react-native';
import { View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

type MovementArrowProps = {
  movement: number | null;
  size?: number;
};

export function MovementArrow({ movement, size = 11 }: MovementArrowProps) {
  const theme = useTheme();

  if (movement === null || movement === 0) {
    return null;
  }

  const up = movement > 0;
  const Icon = up ? ArrowUp : ArrowDown;

  return (
    <View
      accessibilityElementsHidden
      accessible={false}
      aria-hidden
      importantForAccessibility="no-hide-descendants"
    >
      <Icon color={up ? theme.success : theme.danger} size={size} strokeWidth={3} />
    </View>
  );
}
