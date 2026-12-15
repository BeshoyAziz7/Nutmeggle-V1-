import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { LeagueDetail } from '@/components/leagues/league-detail';
import { LeaguesBackground } from '@/components/leagues/leagues-background';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { PillButton } from '@/components/ui/pill-button';
import { MaxContentWidth, Spacing } from '@/constants/theme';

export default function LeagueDetailScreen() {
  const params = useLocalSearchParams<{ leagueId?: string | string[] }>();
  const leagueId = Array.isArray(params.leagueId) ? params.leagueId[0] : params.leagueId;

  const exit = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/leagues');
    }
  }, []);

  const handleChanged = useCallback(() => undefined, []);

  return (
    <ThemedView style={styles.screen}>
      <LeaguesBackground />

      {leagueId ? (
        <LeagueDetail leagueId={leagueId} onChanged={handleChanged} onExit={exit} />
      ) : (
        <View style={styles.missing}>
          <ThemedText type="smallBold">League not found</ThemedText>
          <ThemedText style={styles.missingText} themeColor="textSecondary" type="caption">
            This link is missing its league id.
          </ThemedText>
          <PillButton label="Back to leagues" onPress={exit} />
        </View>
      )}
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
