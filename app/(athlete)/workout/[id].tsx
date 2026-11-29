import { useCallback, useMemo } from 'react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { ExerciseDetailScreen } from '../../../components/screens/training/ExerciseDetailScreen'
import { WorkoutDetailScreen } from '../../../components/screens/training/WorkoutDetailScreen'
import { WorkoutReviewScreen } from '../../../components/screens/training/WorkoutReviewScreen'
import { WorkoutStatusScreen } from '../../../components/screens/training/WorkoutStatusScreen'
import { useSportScheme } from '../../../hooks/useSportScheme'
import { useWorkoutDetailScreen } from '../../../hooks/useWorkoutDetailScreen'
import { DEFAULT_SPORT } from '../../../lib/sportTokens'

/**
 * Workout detail.
 *
 * An instrument screen: the session's lifts, and one filled button to start
 * or resume. A lift opens into Exercise detail; a completed workout opens as
 * its review. Any workout in an unlocked phase can be started; a locked one
 * can be read but not started.
 *
 * The data comes from `useWorkoutDetailScreen`; this file reads the route,
 * draws the screen, and navigates.
 */
export default function WorkoutDetailRoute() {
  const router = useRouter()
  const scheme = useSportScheme()
  const { id } = useLocalSearchParams<{ id: string }>()

  // Back goes where the athlete came from
  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back()
    } else if (router.canDismiss()) {
      router.dismiss()
    } else {
      router.replace('/(athlete)')
    }
  }, [router])

  const navigation = useMemo(
    () => ({
      toExecute: (sessionId: string) =>
        router.push({ pathname: '/(athlete)/workout/execute/[id]', params: { id: sessionId } }),
      toCheckIn: () => router.push('/(reassessment)/celebration' as never),
    }),
    [router],
  )
  const screen = useWorkoutDetailScreen(id, navigation)

  if (screen.status === 'signed-out') {
    return <WorkoutStatusScreen sport={DEFAULT_SPORT} scheme={scheme} message="Please log in to view workouts" />
  }

  if (screen.status === 'loading') {
    return <WorkoutStatusScreen sport={DEFAULT_SPORT} scheme={scheme} loading message="Loading workout..." testID="workout-loading" />
  }

  if (screen.status === 'exercise' && screen.exercise) {
    return <ExerciseDetailScreen sport={DEFAULT_SPORT} scheme={scheme} {...screen.exercise} />
  }

  if (screen.status === 'review' && screen.review) {
    return <WorkoutReviewScreen sport={DEFAULT_SPORT} scheme={scheme} onBack={handleBack} {...screen.review} />
  }

  if (!screen.detail) {
    return (
      <WorkoutStatusScreen
        sport={DEFAULT_SPORT}
        scheme={scheme}
        message="Workout not found"
        actionLabel="Go Back"
        onAction={handleBack}
        testID="workout-missing"
      />
    )
  }

  return <WorkoutDetailScreen sport={DEFAULT_SPORT} scheme={scheme} onBack={handleBack} {...screen.detail} />
}
