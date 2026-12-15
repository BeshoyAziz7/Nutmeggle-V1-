import type { ReactNode } from 'react';
import Animated from 'react-native-reanimated';

import { useCollapseDip } from '@/hooks/use-collapse-dip';

export function CollapseScale({ open, children }: { open: boolean; children: ReactNode }) {
  const style = useCollapseDip(open);

  return <Animated.View style={style}>{children}</Animated.View>;
}
