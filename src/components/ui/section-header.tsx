import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type SectionTone = 'tint' | 'success' | 'warning' | 'danger' | 'neutral';

const TONES: Record<SectionTone, { color: ThemeColor; background: ThemeColor }> = {
  tint: { color: 'tint', background: 'tintMuted' },
  success: { color: 'success', background: 'successMuted' },
  warning: { color: 'warning', background: 'warningMuted' },
  danger: { color: 'danger', background: 'dangerMuted' },
  neutral: { color: 'textSecondary', background: 'chip' },
};

export function useSectionTone(tone: SectionTone) {
  const theme = useTheme();
  const pair = TONES[tone];

  return { color: theme[pair.color], background: theme[pair.background] };
}

type SectionHeaderProps = {
  icon: LucideIcon;
  title: string;
  caption?: string;
  tone?: SectionTone;
  trailing?: ReactNode;
};

export function SectionHeader({
  icon: Icon,
  title,
  caption,
  tone = 'tint',
  trailing,
}: SectionHeaderProps) {
  const { color, background } = useSectionTone(tone);

  return (
    <View style={styles.row}>
      <View style={[styles.chip, { backgroundColor: background }]}>
        <Icon color={color} size={16} strokeWidth={1.75} />
      </View>

      <View style={styles.text}>
        <ThemedText style={styles.title}>{title}</ThemedText>
        {caption ? (
          <ThemedText themeColor="textSecondary" type="caption">
            {caption}
          </ThemedText>
        ) : null}
      </View>

      {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + Spacing.half,
  },
  chip: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  title: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '500',
  },
  trailing: {
    flexShrink: 0,
  },
});
