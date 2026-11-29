import { Platform } from 'react-native'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { Theme } from 'tamagui'
import { FlowErrorBoundary } from '../../components/FlowErrorBoundary'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { FIRST_RUN_SCHEME } from '../../lib/firstRunScreens'
import { DEFAULT_SPORT, sportTheme } from '../../lib/sportTokens'

/** Between questions: a slide on iOS, a crossfade on web, nothing with Reduce Motion. */
export function pageTurn(platform: string, reduced: boolean | null): 'slide_from_right' | 'fade' | 'none' {
  if (reduced !== false) return 'none'
  return platform === 'web' ? 'fade' : 'slide_from_right'
}

/**
 * The First Run: the opening screen, four questions with no account, the
 * reveal, then "Save your plan". Public. The root index keeps signed-in
 * athletes with a program out; the layout itself doesn't redirect, because the
 * program is saved from inside the reveal and the athlete then lands on the
 * Program tab.
 *
 * Always the chalkboard scheme, whatever the phone's theme. Each screen paints
 * its own ground; the stack's ground only shows between pages.
 */
export default function FirstRunLayout() {
  const reduced = useReducedMotion()
  const ground = sportTheme(DEFAULT_SPORT, FIRST_RUN_SCHEME).instrumentBackground.hex

  return (
    <Theme name="dark">
      <StatusBar style="light" />
      <FlowErrorBoundary
        fallbackRoute="/(first-run)"
        errorMessage="Something went wrong building your plan. Your answers are saved, so let's pick up again."
      >
        <Stack
          screenOptions={{
            headerShown: false,
            animation: pageTurn(Platform.OS, reduced),
            contentStyle: { backgroundColor: ground },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="sport" />
          <Stack.Screen name="season" />
          <Stack.Screen name="days" />
          <Stack.Screen name="about" />
          <Stack.Screen name="reveal" />
        </Stack>
      </FlowErrorBoundary>
    </Theme>
  )
}
