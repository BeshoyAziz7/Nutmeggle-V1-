import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { teamColor, teamInitials } from '@/components/matches/match-utils';
import { useTheme } from '@/hooks/use-theme';

type TeamBadgeProps = {
  name: string;
  short?: string | null;
  crest?: string | null;
  size?: number;
  highlighted?: boolean;
  onPress?: () => void;
};

export function TeamBadge({
  name,
  short,
  crest,
  size = 36,
  highlighted = false,
  onPress,
}: TeamBadgeProps) {
  const theme = useTheme();
  const [failed, setFailed] = useState(false);

  const label = short?.trim() || name;
  const crestUrl = crest?.trim() || null;
  const showImage = Boolean(crestUrl) && !failed;
  const innerSize = highlighted ? size - 8 : size;

  const badge = (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: highlighted ? 2 : 0,
          borderColor: theme.tint,
        },
      ]}
    >
      {showImage && crestUrl ? (
        <Image
          alt={name}
          cachePolicy="memory-disk"
          contentFit="contain"
          onError={() => setFailed(true)}
          source={crestUrl}
          style={{ width: innerSize, height: innerSize }}
          transition={150}
        />
      ) : (
        <View
          style={[
            styles.fallback,
            {
              width: innerSize,
              height: innerSize,
              borderRadius: innerSize / 2,
              backgroundColor: teamColor(label),
            },
          ]}
        >
          <Text style={[styles.initials, { fontSize: Math.round(innerSize * 0.36) }]}>
            {teamInitials(label)}
          </Text>
        </View>
      )}
    </View>
  );

  if (!onPress) {
    return badge;
  }

  return (
    <Pressable
      accessibilityElementsHidden
      hitSlop={4}
      importantForAccessibility="no-hide-descendants"
      onPress={(event) => {
        event.stopPropagation();
        onPress();
      }}
      style={({ pressed }) => (pressed ? styles.pressed : undefined)}
    >
      {badge}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: '500',
  },
  pressed: {
    opacity: 0.7,
  },
});
