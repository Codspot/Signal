import 'react-native-gesture-handler';
import { CourierPrime_400Regular, CourierPrime_700Bold } from '@expo-google-fonts/courier-prime';
import { Oswald_500Medium, Oswald_700Bold, useFonts } from '@expo-google-fonts/oswald';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthScreen } from '../src/components/auth/AuthScreen';
import { GrainOverlay } from '../src/components/ui/GrainOverlay';
import { CloudSync } from '../src/services/CloudSync';
import { AuthProvider, useAuth } from '../src/services/auth';
import { colors } from '../src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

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
        <AuthProvider>
          <Gate />
        </AuthProvider>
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

  return (
    <>
      <CloudSync />
      <GameStack />
      <GrainOverlay />
      {loading && (
        <View style={[StyleSheet.absoluteFill, styles.splash]}>
          <ActivityIndicator color={colors.accent} size="large" />
        </View>
      )}
      {showAuth && (
        <View style={StyleSheet.absoluteFill}>
          <AuthScreen onSkip={() => setSkipped(true)} />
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
          <Stack.Screen
            name="(game)/case/[id]"
            options={{ title: '', headerTransparent: true }}
          />
          <Stack.Screen name="(game)/devices" options={{ headerShown: false, animation: 'fade' }} />
          <Stack.Screen name="(game)/device/phone" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/device/bank" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/device/cctv" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/evidence" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/timeline" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/coins" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/achievements" options={{ headerShown: false, animation: 'none' }} />
          <Stack.Screen name="(game)/profile" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/settings" options={{ headerShown: false, animation: 'none' }} />
          <Stack.Screen name="(game)/signin" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/interrogation" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/accusation" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/result" options={{ headerShown: false, animation: 'fade', animationDuration: 400 }} />
    </Stack>
  );
}

const styles = StyleSheet.create({
  splash: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
});
