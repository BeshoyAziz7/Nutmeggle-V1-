import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { SectionHeader, type SectionTone } from '@/components/ui/section-header';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type DetailCardProps = {
  icon: LucideIcon;
  title: string;
  caption?: string;
  tone?: SectionTone;
  children: ReactNode;
};

export function DetailCard({ icon, title, caption, tone, children }: DetailCardProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected },
      ]}
    >
      <SectionHeader caption={caption} icon={icon} title={title} tone={tone} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: Spacing.three,
    gap: Spacing.three,
  },
});
