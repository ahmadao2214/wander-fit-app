import React from 'react'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { View, XStack, YStack } from 'tamagui'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import { Display, Supporting, SystemThemeProvider, useSystemRoles } from '../../system'

export interface SplashScreenProps {
  sport?: Sport | string
  scheme?: Scheme
  testID?: string
}

function SplashScreenInner({ testID }: { testID: string }) {
  const insets = useSafeAreaInsets()
  const roles = useSystemRoles()

  return (
    <YStack
      testID={testID}
      flex={1}
      bg={roles.instrumentBackground}
      pt={insets.top + 16}
      pb={insets.bottom + 16}
      px="$6"
      items="center"
      justify="center"
    >
      <YStack items="center" gap="$3" maxW={320} width="100%">
        {/* Static geometric mark — DESIGN.md: "A static mark. No play." */}
        <XStack
          testID={`${testID}-mark`}
          items="center"
          justify="center"
          gap="$2"
          accessible={false}
          importantForAccessibility="no"
          aria-hidden
        >
          <View width={10} height={10} rounded={5} bg={roles.marker} />
          <View width={36} height={3} rounded={2} bg={roles.marker} />
        </XStack>

        <Display testID={`${testID}-wordmark`} text="center">
          WanderFit
        </Display>

        <Supporting testID={`${testID}-tagline`} text="center">
          Training built around your season
        </Supporting>
      </YStack>
    </YStack>
  )
}

/**
 * Splash screen (Instrument class — DESIGN.md: "A static mark. No play.").
 * Ground is `instrumentBackground`. Contains no `<SportBoard>`, no SVG court,
 * and no spinning or looping animation.
 */
export function SplashScreen({
  sport = DEFAULT_SPORT,
  scheme = 'chalkboard',
  testID = 'splash-screen',
}: SplashScreenProps) {
  return (
    <SystemThemeProvider sport={sport} scheme={scheme}>
      <SplashScreenInner testID={testID} />
    </SystemThemeProvider>
  )
}
