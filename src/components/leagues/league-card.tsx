import { ChevronRight, Shield, Users } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { League } from '@/lib/leagues';

type LeagueCardProps = {
  league: League;
  index?: number;
  onPress: () => void;
};

function memberLabel(count: number): string {
  return count === 1 ? '1 member' : `${count} members`;
}

export function LeagueCard({ league, index = 0, onPress }: LeagueCardProps) {
  const theme = useTheme();
  const role = league.isOwner ? 'you are the creator' : 'you are a member';

  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index, 10) * 40).duration(320)}>
      <Pressable
        accessibilityLabel={`${league.name}, ${memberLabel(league.memberCount)}, ${role}`}
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected },
          pressed && styles.pressed,
        ]}
      >
        <View style={[styles.crest, { backgroundColor: theme.tintMuted }]}>
          <Users color={theme.tint} size={22} strokeWidth={2.25} />
        </View>

        <View style={styles.body}>
          <View style={styles.nameRow}>
            <ThemedText numberOfLines={1} style={styles.name} type="smallBold">
              {league.name}
            </ThemedText>
            {league.isOwner ? (
              <View style={[styles.chip, { backgroundColor: theme.tint }]}>
                <Shield color={theme.onTint} size={10} strokeWidth={2.75} />
                <ThemedText style={[styles.chipText, { color: theme.onTint }]} type="caption">
                  Owner
                </ThemedText>
              </View>
            ) : null}
          </View>
          <ThemedText themeColor="textSecondary" type="caption">
            {memberLabel(league.memberCount)}
          </ThemedText>
        </View>

        <View style={[styles.chevron, { backgroundColor: theme.backgroundSelected }]}>
          <ChevronRight color={theme.textSecondary} size={18} strokeWidth={2.5} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 68,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 18,
    borderWidth: 1,
  },
  pressed: {
    opacity: 0.85,
  },
  crest: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.half,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  name: {
    flexShrink: 1,
    fontSize: 16,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: 999,
  },
  chipText: {
    fontWeight: '500',
  },
  chevron: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
