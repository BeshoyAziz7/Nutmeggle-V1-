import { useIsFocused } from 'expo-router';

import { GlowOrbs, type GlowOrb } from '@/components/ui/glow-orbs';

const ORBS: GlowOrb[] = [
  {
    size: 1.15,
    left: -0.4,
    top: -0.12,
    driftX: 70,
    driftY: 120,
    duration: 19000,
    peakOpacity: 0.55,
    accent: 0,
  },
  {
    size: 0.8,
    left: 0.52,
    top: -0.04,
    driftX: -60,
    driftY: 95,
    duration: 23000,
    peakOpacity: 0.45,
    accent: 1,
  },
  {
    size: 0.95,
    left: -0.25,
    top: 0.36,
    driftX: 85,
    driftY: -75,
    duration: 21000,
    peakOpacity: 0.4,
    accent: 2,
  },
  {
    size: 0.7,
    left: 0.5,
    top: 0.62,
    driftX: -55,
    driftY: -85,
    duration: 17000,
    peakOpacity: 0.42,
    accent: 0,
  },
];

export function ProfileBackground() {
  const isFocused = useIsFocused();
  return <GlowOrbs active={isFocused} idPrefix="profile" orbs={ORBS} />;
}
