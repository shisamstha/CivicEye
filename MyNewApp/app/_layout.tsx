/**
 * CivicEye — Root Layout
 * File: app/_layout.tsx
 *
 * CHANGE: Guard now routes SOS department staff (police/fire/ambulance/disaster)
 * to sos_dashboard instead of staff_dashboard.
 */

import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth, SOS_DEPARTMENTS } from '../context/AuthContext';

function Guard() {
  const { isLoggedIn, isLoading, isStaff, isSosDept } = useAuth();
  const router   = useRouter();
  const segments = useSegments() as string[];

  useEffect(() => {
    if (isLoading) return;

    const inAuth    = segments[0] === '(auth)';
    const inTabs    = segments[0] === '(tabs)';
    const inWelcome = segments.length === 0 || segments[0] === 'index';

    if (!isLoggedIn) {
      if (inTabs || (!inWelcome && !inAuth)) {
        setTimeout(() => router.replace('/' as any), 100);
      }
    } else if (isLoggedIn && (inWelcome || inAuth)) {
      // Decide landing screen based on role
      if (!isStaff) {
        router.replace('/(tabs)/dashboard' as any);
      } else if (isSosDept) {
        // Police / Fire / Ambulance / Disaster → SOS dashboard
        router.replace('/(tabs)/sos_dashboard' as any);
      } else {
        // Regular department staff
        router.replace('/(tabs)/staff_dashboard' as any);
      }
    }
  }, [isLoggedIn, isLoading, isStaff, isSosDept, segments]);

  return null;
}

function SplashScreen() {
  return (
    <View style={styles.splash}>
      <View style={styles.splashDot} />
      <ActivityIndicator size="large" color="#26B5C8" />
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

function RootNavigator() {
  const { isLoading } = useAuth();
  if (isLoading) return <SplashScreen />;
  return (
    <>
      <Guard />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index"  options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}

const styles = StyleSheet.create({
  splash:    { flex: 1, backgroundColor: '#0D2B45', alignItems: 'center', justifyContent: 'center', gap: 20 },
  splashDot: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#1B8A9A', opacity: 0.9 },
});