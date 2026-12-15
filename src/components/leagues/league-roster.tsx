import { Users, X } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { teamColor } from '@/components/matches/match-utils';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { LeagueRosterEntry } from '@/lib/leagues';

type LeagueRosterProps = {
  entries: LeagueRosterEntry[];
  canManage: boolean;
  busyUserId: string | null;
  onRemove: (userId: string) => void;
};

function monogram(name: string): string {
  const cleaned = name.replace(/[^a-z0-9]/gi, '');
  return (cleaned.slice(0, 2) || '?').toUpperCase();
}

export function LeagueRoster({ entries, canManage, busyUserId, onRemove }: LeagueRosterProps) {
  const theme = useTheme();
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  return (
    <View
      style={[
        styles.table,
        { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected },
      ]}
    >
      <View style={[styles.headerRow, { backgroundColor: theme.backgroundSelected }]}>
        <View style={styles.headerLabelRow}>
          <View style={[styles.headerChip, { backgroundColor: theme.backgroundElement }]}>
            <Users color={theme.textSecondary} size={12} strokeWidth={2.5} />
          </View>
          <ThemedText type="caption">Members</ThemedText>
        </View>
        <View style={[styles.countPill, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="caption">{entries.length}</ThemedText>
        </View>
      </View>

      {entries.map((entry, index) => {
        const confirming = confirmingId === entry.userId;
        const busy = busyUserId === entry.userId;

        return (
          <View
            accessibilityLabel={`${entry.username}${entry.isOwner ? ', creator' : ''}${
              entry.isMe ? ', you' : ''
            }`}
            accessible={!confirming && !canManage}
            key={entry.userId}
            style={[
              styles.row,
              index > 0 && {
                borderTopColor: theme.backgroundSelected,
                borderTopWidth: StyleSheet.hairlineWidth,
              },
            ]}
          >
            <View style={[styles.disc, { backgroundColor: teamColor(entry.username) }]}>
              <Text style={styles.monogram}>{monogram(entry.username)}</Text>
            </View>

            <View style={styles.nameRow}>
              <ThemedText numberOfLines={1} style={styles.name} type="smallBold">
                {entry.username}
              </ThemedText>
              {entry.isOwner ? (
                <View style={[styles.chip, { backgroundColor: theme.tint }]}>
                  <ThemedText style={[styles.chipText, { color: theme.onTint }]} type="caption">
                    Owner
                  </ThemedText>
                </View>
              ) : null}
              {entry.isMe ? (
                <View style={[styles.chip, { backgroundColor: theme.backgroundSelected }]}>
                  <ThemedText
                    style={[styles.chipText, { color: theme.textSecondary }]}
                    type="caption"
                  >
                    You
                  </ThemedText>
                </View>
              ) : null}
            </View>

            {canManage && !entry.isMe ? (
              busy ? (
                <View style={styles.trailing}>
                  <ActivityIndicator color={theme.textSecondary} size="small" />
                </View>
              ) : confirming ? (
                <View style={styles.confirmRow}>
                  <Pressable
                    accessibilityLabel={`Remove ${entry.username} from the league`}
                    accessibilityRole="button"
                    onPress={() => {
                      setConfirmingId(null);
                      onRemove(entry.userId);
                    }}
                    style={styles.confirmButton}
                  >
                    <ThemedText style={{ color: theme.danger }} type="smallBold">
                      Remove
                    </ThemedText>
                  </Pressable>
                  <Pressable
                    accessibilityLabel="Cancel removing this member"
                    accessibilityRole="button"
                    onPress={() => setConfirmingId(null)}
                    style={styles.confirmButton}
                  >
                    <ThemedText themeColor="textSecondary" type="smallBold">
                      Cancel
                    </ThemedText>
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  accessibilityLabel={`Remove ${entry.username} from the league`}
                  accessibilityRole="button"
                  hitSlop={6}
                  onPress={() => setConfirmingId(entry.userId)}
                  style={[styles.removeButton, { backgroundColor: theme.dangerMuted }]}
                >
                  <X color={theme.danger} size={16} strokeWidth={2.75} />
                </Pressable>
              )
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  table: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  headerLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  headerChip: {
    width: 20,
    height: 20,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countPill: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 1,
    borderRadius: 999,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 52,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  disc: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogram: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
  nameRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  name: {
    flexShrink: 1,
  },
  chip: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: 999,
  },
  chipText: {
    fontWeight: '500',
  },
  trailing: {
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  confirmButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.two,
  },
});
