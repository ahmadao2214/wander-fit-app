import { Spinner, YStack } from 'tamagui'
import { SignOutButton } from '../../components/SignOutButton'
import { Body, Supporting, SystemThemeProvider, useSystemRoles } from '../../components/system'
import { TodayPausedScreen, TodayScreen } from '../../components/screens/training'
import { useSportScheme } from '../../hooks/useSportScheme'
import { useTodayScreen } from '../../hooks/useTodayScreen'
import { DEFAULT_SPORT } from '../../lib/sportTokens'

/** Loading and signed-out states, on the instrument ground. */
function TodayStatus({ signedOut }: { signedOut: boolean }) {
  const roles = useSystemRoles()
  return (
    <YStack
      flex={1}
      bg={roles.instrumentBackground}
      items="center"
      justify="center"
      gap="$4"
      px="$4"
      testID="today-status"
    >
      {signedOut ? (
        <>
          <Body>Error loading user data</Body>
          <SignOutButton />
        </>
      ) : (
        <>
          <Spinner size="large" color={roles.words} />
          <Supporting>Loading your program...</Supporting>
        </>
      )}
    </YStack>
  )
}

/**
 * Today tab: the scoreboard (components/screens/training/TodayScreen), fed by
 * useTodayScreen. A session under way shows Today in progress instead (LIVE or
 * PAUSED, from the session).
 */
export default function TodayRoute() {
  const scheme = useSportScheme()
  const model = useTodayScreen()

  if (model.status === 'loading' || model.status === 'signed-out') {
    return (
      <SystemThemeProvider sport={DEFAULT_SPORT} scheme={scheme}>
        <TodayStatus signedOut={model.status === 'signed-out'} />
      </SystemThemeProvider>
    )
  }

  if (model.status === 'paused') {
    return (
      <TodayPausedScreen
        sport={model.sport}
        scheme={scheme}
        {...model.data}
        busy={model.busy}
        confirmingDiscard={model.confirmingDiscard}
        {...model.actions}
      />
    )
  }

  return (
    <TodayScreen
      sport={model.sport}
      scheme={scheme}
      {...model.data}
      starting={model.starting}
      startPending={model.startPending}
      locked={model.locked}
      warmupSheet={model.warmupSheet}
      {...model.actions}
    />
  )
}
