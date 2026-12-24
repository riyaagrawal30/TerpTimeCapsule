// Root layout: decides whether to show the app or the sign-in screen. Owner: Theeksha.
// The login gate only applies on phones with login set up (.env.local). Without it, the app
// opens straight to the tabs with practice data, so teammates can keep building.
// This gate is only about which screen shows. The real protection is on the server.
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { useSession } from '@/lib/api';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const session = useSession();
  const canSeeApp = session.status === 'signedIn' || session.status === 'notSetUp';

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={canSeeApp}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="settings" options={{ headerShown: true, title: 'Settings', headerBackTitle: 'Back' }} />
        </Stack.Protected>
        <Stack.Protected guard={!canSeeApp}>
          <Stack.Screen name="(auth)/sign-in" />
        </Stack.Protected>
      </Stack>
      {/* Keeps the splash screen up until we know whether someone is signed in. */}
      {session.status !== 'loading' && <AnimatedSplashOverlay />}
    </ThemeProvider>
  );
}
