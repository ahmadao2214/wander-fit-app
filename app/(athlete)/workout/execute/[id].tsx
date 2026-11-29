import { useEffect, useMemo } from 'react'
import { BackHandler } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { ExecuteScreen } from '../../../../components/screens/training/ExecuteScreen'
import { ExerciseDetailScreen } from '../../../../components/screens/training/ExerciseDetailScreen'
import { FinishStripScreen } from '../../../../components/screens/training/FinishStripScreen'
import { WarmupScreen } from '../../../../components/screens/training/WarmupScreen'
import { WorkoutStatusScreen } from '../../../../components/screens/training/WorkoutStatusScreen'
import { useExecuteScreen } from '../../../../hooks/useExecuteScreen'
import { useSportScheme } from '../../../../hooks/useSportScheme'
import { DEFAULT_SPORT } from '../../../../lib/sportTokens'

/**
 * Workout execution.
 *
 * An instrument screen: the lift, the set, the reps, the load, and one filled
 * button. It draws no court and no play. The queue drawer, the pause dialog
 * and the Set edit sheet open over it, and the finish summary follows the
 * last lift.
 *
 * The session logic lives in `useExecuteScreen` and the hooks under it; this
 * file reads the route, draws the screen, and navigates.
 */
export default function WorkoutExecutionScreen() {
  const router = useRouter()
  const scheme = useSportScheme()
  const { id: sessionId } = useLocalSearchParams<{ id: string }>()

  const navigation = useMemo(
    () => ({
      toToday: () => router.replace('/(athlete)'),
      toCheckIn: () => router.replace('/(reassessment)/celebration' as never),
    }),
    [router],
  )
  const screen = useExecuteScreen(sessionId, navigation)

  // Catch Android hardware Back so overlays dismiss cleanly and Execute never leaves without pausing.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', screen.handleHardwareBack)
    return () => sub.remove()
  }, [screen.handleHardwareBack])

  if (screen.status === 'loading') {
    return <WorkoutStatusScreen sport={DEFAULT_SPORT} scheme={scheme} loading message="Loading workout..." testID="execute-loading" />
  }

  if (screen.status === 'finished' && screen.finish) {
    return <FinishStripScreen sport={DEFAULT_SPORT} scheme={scheme} testID="finish" {...screen.finish} />
  }

  if (screen.status === 'warmup') {
    return (
      <WarmupScreen
        sport={DEFAULT_SPORT}
        scheme={scheme}
        steps={screen.warmup.steps}
        minutes={screen.warmup.minutes}
        onComplete={screen.warmup.finish}
        onBack={() => router.back()}
      />
    )
  }

  if (screen.status === 'info' && screen.info) {
    return <ExerciseDetailScreen sport={DEFAULT_SPORT} scheme={scheme} testID="execute-exercise-info" {...screen.info} />
  }

  if (!screen.execute) {
    return (
      <WorkoutStatusScreen
        sport={DEFAULT_SPORT}
        scheme={scheme}
        message="No exercises found in this workout"
        actionLabel="Go Back"
        onAction={() => router.back()}
        testID="execute-empty"
      />
    )
  }

  return <ExecuteScreen sport={DEFAULT_SPORT} scheme={scheme} testID="execute" {...screen.execute} />
}
