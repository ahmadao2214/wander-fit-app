import '../tamagui-web.css'

import { useEffect } from 'react'
import { useColorScheme } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { useFonts } from 'expo-font'
import { DarkTheme, DefaultTheme, ThemeProvider, SplashScreen, Stack } from 'expo-router'
import { Provider } from 'components/Provider'

// Import Google Fonts
import {
  BebasNeue_400Regular,
} from '@expo-google-fonts/bebas-neue'
import {
  BarlowCondensed_600SemiBold,
  BarlowCondensed_700Bold,
  BarlowCondensed_800ExtraBold,
} from '@expo-google-fonts/barlow-condensed'
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans'

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router'

export const unstable_settings = {
  // Ensure that reloading on any route goes through the index route for proper auth flow
  initialRouteName: 'index',
}

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync()

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    // Display font - Bebas Neue for headers
    BebasNeue: BebasNeue_400Regular,

    // Redesign display font - Barlow Condensed (tamagui.config.ts `display`)
    BarlowCondensedSemiBold: BarlowCondensed_600SemiBold,
    BarlowCondensedBold: BarlowCondensed_700Bold,
    BarlowCondensedExtraBold: BarlowCondensed_800ExtraBold,

    // Body font - Plus Jakarta Sans for all UI text
    PlusJakartaSans: PlusJakartaSans_400Regular,
    PlusJakartaSansMedium: PlusJakartaSans_500Medium,
    PlusJakartaSansSemiBold: PlusJakartaSans_600SemiBold,
    PlusJakartaSansBold: PlusJakartaSans_700Bold,
    
    // Keep Inter as fallback for Tamagui internals
    Inter: require('@tamagui/font-inter/otf/Inter-Medium.otf'),
    InterBold: require('@tamagui/font-inter/otf/Inter-Bold.otf'),
  })

  useEffect(() => {
    if (fontsLoaded || fontError) {
      // Hide the splash screen after the fonts have loaded (or an error was returned) and the UI is ready.
      SplashScreen.hideAsync()
    }
  }, [fontsLoaded, fontError])

  if (!fontsLoaded && !fontError) {
    return null
  }

  return (
    <Providers>
      <RootLayoutNav />
    </Providers>
  )
}

const Providers = ({ children }: { children: React.ReactNode }) => {
  return <Provider>{children}</Provider>
}

function RootLayoutNav() {
  const colorScheme = useColorScheme()
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <Stack>
        {/* First Run: intake, reveal and save, before any account */}
        <Stack.Screen
          name="(first-run)"
          options={{
            headerShown: false,
          }}
        />

        {/* Auth routes (sign in, sign up) */}
        <Stack.Screen
          name="(auth)"
          options={{
            headerShown: false,
          }}
        />
        
        {/* Reassessment flow (phase completion check-in) */}
        <Stack.Screen
          name="(reassessment)"
          options={{
            headerShown: false,
          }}
        />

        {/* Main athlete dashboard */}
        <Stack.Screen
          name="(athlete)"
          options={{
            headerShown: false,
          }}
        />

        {/* After the First Run saves: Start Day 1 or Not now */}
        <Stack.Screen
          name="ready"
          options={{
            headerShown: false,
            gestureEnabled: false,
          }}
        />

        {/* Index/landing page */}
        <Stack.Screen
          name="index"
          options={{
            headerShown: false,
          }}
        />
      </Stack>
    </ThemeProvider>
  )
}
