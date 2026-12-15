import type { ComponentProps } from 'react';

import { ThemedText } from '@/components/themed-text';
import { useCountUp } from '@/hooks/use-count-up';

type CountUpTextProps = Omit<ComponentProps<typeof ThemedText>, 'children'> & {
  count: number;
  durationMs: number;
  steps: number;
  format?: (value: number) => string;
};

export function CountUpText({
  count,
  durationMs,
  steps,
  format = (value) => String(value),
  ...textProps
}: CountUpTextProps) {
  const shown = useCountUp(count, durationMs, steps);

  return <ThemedText {...textProps}>{format(shown)}</ThemedText>;
}
