import 'react-native-gesture-handler';
import { CourierPrime_400Regular, CourierPrime_700Bold } from '@expo-google-fonts/courier-prime';
import { Oswald_500Medium, Oswald_700Bold, useFonts } from '@expo-google-fonts/oswald';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthScreen } from '../src/components/auth/AuthScreen';
import { ErrorBoundary } from '../src/components/ErrorBoundary';
import { GrainOverlay } from '../src/components/ui/GrainOverlay';
import { MusicController } from '../src/components/ui/MusicController';
import { RewardOverlay } from '../src/components/ui/RewardOverlay';
import { SimulatedAdOverlay } from '../src/components/ui/SimulatedAdOverlay';
import { CloudSync } from '../src/services/CloudSync';
import { AuthProvider, useAuth } from '../src/services/auth';
import { initTelemetry } from '../src/services/telemetry';
import { colors } from '../src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
initTelemetry();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Oswald_500Medium,
    Oswald_700Bold,
    CourierPrime_400Regular,
    CourierPrime_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <ErrorBoundary>
          <AuthProvider>
            <Gate />
          </AuthProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/**
 * The navigator must ALWAYS mount (Expo Router requirement), so the game Stack
 * renders unconditionally and the sign-in / loading screens sit on top as
 * full-screen overlays.
 */
function Gate() {
  const { configured, loading, session } = useAuth();
  const [skipped, setSkipped] = useState(false);
  const showAuth = configured && !loading && !session && !skipped;

  // After a sign-out, clear the offline "skip" so the sign-in screen returns
  // (instead of stranding the user in a signed-out, no-prompt state).
  const wasSignedIn = useRef(false);
  useEffect(() => {
    if (session) wasSignedIn.current = true;
    else if (wasSignedIn.current) { wasSignedIn.current = false; setSkipped(false); }
  }, [session]);

  return (
    <>
      <CloudSync />
      <MusicController />
      <GameStack />
      <GrainOverlay />
      <RewardOverlay />
      <SimulatedAdOverlay />
      {loading && (
        <View style={[StyleSheet.absoluteFill, styles.splash]}>
          <ActivityIndicator color={colors.accent} size="large" />
        </View>
      )}
      {showAuth && (
        <View style={StyleSheet.absoluteFill}>
          <AuthScreen />
        </View>
      )}
    </>
  );
}

function GameStack() {
  return (
    <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.bg },
            headerTintColor: colors.text,
            headerShadowVisible: false,
            contentStyle: { backgroundColor: colors.bg },
            animation: 'slide_from_right',
            animationDuration: 240,
          }}
        >
          <Stack.Screen name="(game)/index" options={{ headerShown: false, animation: 'none' }} />
          <Stack.Screen name="(game)/case/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/devices" options={{ headerShown: false, animation: 'fade' }} />
          <Stack.Screen name="(game)/device/phone" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/device/bank" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/device/cctv" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/device/locker" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/evidence" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/coins" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/achievements" options={{ headerShown: false, animation: 'none' }} />
          <Stack.Screen name="(game)/profile" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/settings" options={{ headerShown: false, animation: 'none' }} />
          <Stack.Screen name="(game)/signin" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/interrogation" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/dossiers" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/accusation" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/result" options={{ headerShown: false, animation: 'fade', animationDuration: 400 }} />
    </Stack>
  );
}

const styles = StyleSheet.create({
  splash: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
});
