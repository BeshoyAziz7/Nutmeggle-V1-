import { CalendarOff, Check, Clock, Star, X, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { PICK_STATUS_LABEL, type PickStatus } from '@/components/picks/picks-utils';
import { ThemedText } from '@/components/themed-text';
import { Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type FormStripProps = {
  form: PickStatus[];
};

const LOOKS: Record<PickStatus, { color: ThemeColor; Icon: LucideIcon }> = {
  correctScore: { color: 'success', Icon: Star },
  correctWinner: { color: 'tint', Icon: Check },
  pending: { color: 'textSecondary', Icon: Clock },
  wrong: { color: 'danger', Icon: X },
  cancelled: { color: 'textSecondary', Icon: CalendarOff },
};

export function FormStrip({ form }: FormStripProps) {
  if (form.length === 0) {
    return (
      <ThemedText style={styles.empty} themeColor="textSecondary">
        No scored picks yet
      </ThemedText>
    );
  }

  return (
    <View style={styles.row}>
      {form.map((status, index) => (
        <ResultChip key={`${status}-${index}`} position={form.length - index} status={status} />
      ))}
    </View>
  );
}

type ResultChipProps = {
  status: PickStatus;
  position: number;
};

function ResultChip({ status, position }: ResultChipProps) {
  const theme = useTheme();
  const { color, Icon } = LOOKS[status];

  return (
    <View
      accessibilityLabel={`Pick ${position} back: ${PICK_STATUS_LABEL[status]}${
        position === 1 ? ', most recent' : ''
      }`}
      accessible
      style={[styles.chip, { backgroundColor: theme.chip, borderColor: theme.hairline }]}
    >
      <Icon color={theme[color]} size={16} strokeWidth={1.75} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
});
