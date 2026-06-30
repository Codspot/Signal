import 'react-native-gesture-handler';
import { CourierPrime_400Regular, CourierPrime_700Bold } from '@expo-google-fonts/courier-prime';
import { Oswald_500Medium, Oswald_700Bold, useFonts } from '@expo-google-fonts/oswald';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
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
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.bg },
            headerTintColor: colors.text,
            headerShadowVisible: false,
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          <Stack.Screen name="(game)/index" options={{ headerShown: false }} />
          <Stack.Screen
            name="(game)/case/[id]"
            options={{ title: '', headerTransparent: true }}
          />
          <Stack.Screen name="(game)/devices" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/device/phone" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/device/bank" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/device/cctv" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/evidence" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/timeline" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/coins" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/achievements" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/interrogation" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/accusation" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/result" options={{ headerShown: false }} />
          <Stack.Screen name="(game)/ad-studio" options={{ headerShown: false }} />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
