import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet } from 'react-native';

import { MatchDetail } from '@/components/matches/match-detail';
import { MatchesBackground } from '@/components/matches/matches-background';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { PillButton } from '@/components/ui/pill-button';
import { MaxContentWidth, Spacing } from '@/constants/theme';

export default function MatchDetailScreen() {
  const params = useLocalSearchParams<{ fixtureId?: string | string[] }>();
  const fixtureId = Array.isArray(params.fixtureId) ? params.fixtureId[0] : params.fixtureId;

  const exit = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }, []);

  return (
    <ThemedView style={styles.screen}>
      <MatchesBackground />

      {fixtureId ? (
        <MatchDetail fixtureId={fixtureId} onExit={exit} />
      ) : (
        <MatchDetailMissing onBack={exit} />
      )}
    </ThemedView>
  );
}

function MatchDetailMissing({ onBack }: { onBack: () => void }) {
  return (
    <ThemedView style={styles.missing}>
      <ThemedText type="smallBold">Match not found</ThemedText>
      <ThemedText style={styles.missingText} themeColor="textSecondary" type="caption">
        This link is missing its match id.
      </ThemedText>
      <PillButton label="Back to matches" onPress={onBack} />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
  },
  missing: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  missingText: {
    maxWidth: 320,
    textAlign: 'center',
  },
});
