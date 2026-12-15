import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { AuthColors } from '@/components/auth/auth-theme';

export default function AuthLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: AuthColors.background },
          headerShown: false,
        }}
      />
    </>
  );
}
