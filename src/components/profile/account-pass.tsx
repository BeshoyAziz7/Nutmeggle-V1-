import { Fingerprint } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AvatarRing } from '@/components/profile/avatar-ring';
import { ThemedText } from '@/components/themed-text';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type AccountPassProps = {
  username: string;
  email: string;
  memberSince: string;
  points: number;
  picks: number;
  showSeason?: boolean;
};

export function AccountPass({
  username,
  email,
  memberSince,
  points,
  picks,
  showSeason = true,
}: AccountPassProps) {
  const theme = useTheme();
  const knownSince = memberSince !== '\u2014';

  return (
    <View style={[styles.pass, { backgroundColor: theme.background, borderColor: theme.hairline }]}>
      <View style={styles.top}>
        <AvatarRing name={username} size={56} />
        <View style={styles.identity}>
          <ThemedText style={styles.kicker} themeColor="textSecondary">
            Player pass
          </ThemedText>
          <ThemedText style={styles.username}>{username}</ThemedText>
          <ThemedText
            ellipsizeMode="middle"
            numberOfLines={1}
            style={styles.email}
            themeColor="textSecondary"
          >
            {email}
          </ThemedText>
        </View>
      </View>

      <View style={styles.perforation}>
        <View style={[styles.dashes, { borderColor: theme.hairline }]} />
        <View style={[styles.seal, { backgroundColor: theme.chip, borderColor: theme.hairline }]}>
          <Fingerprint color={theme.tint} size={11} strokeWidth={2} />
        </View>
        <View style={[styles.dashes, { borderColor: theme.hairline }]} />
      </View>

      <ThemedText style={styles.roster}>
        {knownSince ? `On the roster since ${memberSince}.` : 'On the roster. Welcome in.'}
      </ThemedText>

      {showSeason ? (
        <View style={styles.facts}>
          <Fact label="Points banked" value={String(points)} />
          <View style={[styles.factDivider, { backgroundColor: theme.hairline }]} />
          <Fact label="Picks played" value={String(picks)} />
        </View>
      ) : null}
    </View>
  );
}

type FactProps = {
  label: string;
  value: string;
};

function Fact({ label, value }: FactProps) {
  return (
    <View accessibilityLabel={`${label}: ${value}`} accessible style={styles.fact}>
      <ThemedText style={styles.factValue}>{value}</ThemedText>
      <ThemedText style={styles.factLabel} themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  pass: {
    borderRadius: 14,
    borderWidth: 1,
    padding: Spacing.three,
    gap: 12,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  identity: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  kicker: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '500',
  },
  username: {
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '600',
  },
  email: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  perforation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  dashes: {
    flex: 1,
    borderTopWidth: 1,
    borderStyle: 'dashed',
  },
  seal: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roster: {
    fontFamily: Fonts.serif,
    fontStyle: 'italic',
    fontSize: 15,
    lineHeight: 22,
  },
  facts: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 12,
  },
  fact: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  factValue: {
    fontFamily: Fonts.mono,
    fontSize: 22,
    lineHeight: 26,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  factLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  factDivider: {
    width: StyleSheet.hairlineWidth,
  },
});
