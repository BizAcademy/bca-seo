import {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
  Outfit_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/outfit';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AuthProvider, useAuth } from '@/lib/auth';
import { colors, fonts } from '@/theme';

void SplashScreen.preventAutoHideAsync();

function RootStack() {
  const { ready, user } = useAuth();
  const signedIn = !!user;
  const [fontsLoaded, fontError] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
    Outfit_800ExtraBold,
  });
  // Si la police ne se charge pas, l'application s'ouvre quand même (police système).
  const loaded = ready && (fontsLoaded || !!fontError);

  useEffect(() => {
    if (loaded) void SplashScreen.hideAsync();
  }, [loaded]);

  if (!loaded) return null;

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.white },
        headerTintColor: colors.blue,
        headerTitleStyle: { fontFamily: fonts.semibold, fontSize: 18, color: colors.ink },
        headerBackTitleStyle: { fontFamily: fonts.regular },
        headerShadowVisible: false,
        headerBackTitle: 'Retour',
        contentStyle: { backgroundColor: colors.page },
      }}>
      {/* Un visiteur qui ouvre une page réservée arrive sur la page d'accueil. */}
      <Stack.Protected guard={signedIn} redirectTo="/welcome">
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        {/* Ouverte aussi aux administrateurs : c'est ici qu'ils approuvent ou refusent une annonce. */}
        <Stack.Screen name="listing/[id]" options={{ title: 'Annonce' }} />
      </Stack.Protected>
      {/* Les administrateurs modèrent les annonces ; ils n'en rédigent pas. */}
      <Stack.Protected guard={signedIn && user?.role !== 'admin'} redirectTo="/admin">
        <Stack.Screen name="listing/edit" options={{ title: 'Mon annonce' }} />
      </Stack.Protected>
      {/* Sans compte : uniquement l'accueil, la connexion et l'inscription. */}
      <Stack.Protected guard={!signedIn} redirectTo="/">
        <Stack.Screen name="welcome" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="register" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <RootStack />
    </AuthProvider>
  );
}
