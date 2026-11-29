import React from 'react'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { View, XStack, YStack } from 'tamagui'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import { SportBoard } from '../../board/SportBoard'
import { Display, Supporting, SystemThemeProvider, useSystemRoles } from '../../system'

export const APP_NAME = 'AsraFit'

/** Three splash directions. `mark` is the one the book uses until a choice lands. */
export type SplashDirection = 'mark' | 'word' | 'play'

export interface SplashScreenProps {
  sport?: Sport | string
  scheme?: Scheme
  direction?: SplashDirection
  testID?: string
}

function SplashScreenInner({
  testID,
  direction,
  sport,
  scheme,
}: {
  testID: string
  direction: SplashDirection
  sport: Sport | string
  scheme: Scheme
}) {
  const insets = useSafeAreaInsets()
  const roles = useSystemRoles()
  const ground = direction === 'play' ? roles.boardSurface : roles.instrumentBackground

  return (
    <YStack
      testID={testID}
      flex={1}
      bg={ground}
      pt={insets.top + 16}
      pb={insets.bottom + 16}
      px="$6"
      items="center"
      justify={direction === 'play' ? 'flex-end' : 'center'}
    >
      {direction === 'play' ? (
        <YStack position="absolute" t={0} l={0} r={0} b={0} justify="center">
          <SportBoard
            sport={sport}
            scheme={scheme}
            variant="stage1"
            testID={`${testID}-play`}
            style={{ width: '100%', height: 520 }}
          />
        </YStack>
      ) : null}

      <YStack items="center" gap="$3" maxW={320} width="100%" pb={direction === 'play' ? '$6' : 0}>
        {direction === 'mark' ? (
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
        ) : null}

        <Display
          testID={`${testID}-wordmark`}
          text="center"
          {...(direction === 'word' ? { fontSize: 64, lineHeight: 68 } : null)}
        >
          {APP_NAME}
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
  direction = 'mark',
  testID = 'splash-screen',
}: SplashScreenProps) {
  return (
    <SystemThemeProvider sport={sport} scheme={scheme}>
      <SplashScreenInner testID={testID} direction={direction} sport={sport} scheme={scheme} />
    </SystemThemeProvider>
  )
}
