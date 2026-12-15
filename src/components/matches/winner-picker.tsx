import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { TeamBadge } from '@/components/matches/team-badge';
import type { Winner } from '@/components/matches/types';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const CREST_SIZE = 64;
const DRAW_HEIGHT = 44;

type WinnerPickerProps = {
  homeName: string;
  awayName: string;
  homeShort?: string | null;
  awayShort?: string | null;
  homeCrest?: string | null;
  awayCrest?: string | null;
  winner: Winner | null;
  onSelect: (winner: Winner) => void;
};

export function WinnerPicker({
  homeName,
  awayName,
  homeShort,
  awayShort,
  homeCrest,
  awayCrest,
  winner,
  onSelect,
}: WinnerPickerProps) {
  const theme = useTheme();

  return (
    <View style={styles.row}>
      <TeamOption
        label={`Home win: ${homeName}`}
        name={homeShort?.trim() || homeName}
        onPress={() => onSelect('home')}
        selected={winner === 'home'}
      >
        <TeamBadge
          crest={homeCrest}
          highlighted={winner === 'home'}
          name={homeName}
          short={homeShort}
          size={CREST_SIZE}
        />
      </TeamOption>

      <Pressable
        accessibilityLabel="Draw"
        accessibilityRole="button"
        accessibilityState={{ selected: winner === 'draw' }}
        onPress={() => onSelect('draw')}
        style={[
          styles.draw,
          winner === 'draw'
            ? { backgroundColor: theme.tint, borderColor: theme.tint }
            : { backgroundColor: theme.backgroundSelected, borderColor: theme.backgroundSelected },
        ]}
      >
        <ThemedText
          style={[styles.drawText, { color: winner === 'draw' ? theme.onTint : theme.text }]}
          type="smallBold"
        >
          Draw
        </ThemedText>
      </Pressable>

      <TeamOption
        label={`Away win: ${awayName}`}
        name={awayShort?.trim() || awayName}
        onPress={() => onSelect('away')}
        selected={winner === 'away'}
      >
        <TeamBadge
          crest={awayCrest}
          highlighted={winner === 'away'}
          name={awayName}
          short={awayShort}
          size={CREST_SIZE}
        />
      </TeamOption>
    </View>
  );
}

type TeamOptionProps = ViewProps & {
  label: string;
  name: string;
  selected: boolean;
  onPress: () => void;
};

function TeamOption({ children, label, name, selected, onPress }: TeamOptionProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={styles.option}
    >
      {children}
      <ThemedText
        numberOfLines={1}
        style={[styles.optionName, { color: selected ? theme.tint : theme.textSecondary }]}
        type="caption"
      >
        {name}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  option: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: Spacing.two,
  },
  optionName: {
    maxWidth: '100%',
  },
  draw: {
    minWidth: 60,
    height: DRAW_HEIGHT,
    marginTop: (CREST_SIZE - DRAW_HEIGHT) / 2,
    paddingHorizontal: Spacing.three,
    borderRadius: DRAW_HEIGHT / 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawText: {
    textAlign: 'center',
  },
});
