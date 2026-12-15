import { StyleSheet, View } from 'react-native';

import { PickProgress } from '@/components/matches/pick-progress';
import { SeasonRoadmap } from '@/components/matches/season-roadmap';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type GameweekProgressProps = {
  gameweek: number;
  currentGameweek: number;
  minGameweek: number;
  maxGameweek: number;
  onChangeGameweek: (gameweek: number) => void;
  progress: { picked: number; total: number } | null;
};

export function GameweekProgress({
  gameweek,
  currentGameweek,
  minGameweek,
  maxGameweek,
  onChangeGameweek,
  progress,
}: GameweekProgressProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected },
      ]}
    >
      <SeasonRoadmap
        currentGameweek={currentGameweek}
        gameweek={gameweek}
        maxGameweek={maxGameweek}
        minGameweek={minGameweek}
        onChangeGameweek={onChangeGameweek}
      />

      {progress ? (
        <>
          <View style={[styles.divider, { backgroundColor: theme.backgroundSelected }]} />
          <PickProgress picked={progress.picked} total={progress.total} showLabel={false} />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: Spacing.three,
    gap: Spacing.three,
    overflow: 'hidden',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
});
