import { ThemedText, type ThemedTextProps } from '@/components/themed-text';

export type ScrambleTextProps = Omit<ThemedTextProps, 'children'> & {
  text: string;
  speed?: number;
  autoStart?: boolean;
  onComplete?: () => void;
};

export function ScrambleText({
  text,
  speed: _speed,
  autoStart: _autoStart,
  onComplete: _onComplete,
  ...textProps
}: ScrambleTextProps) {
  return (
    <ThemedText accessibilityLabel={text} {...textProps}>
      {text}
    </ThemedText>
  );
}
