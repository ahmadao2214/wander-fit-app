import { useMemo } from 'react'
import { useQuery } from 'convex/react'
import { api } from '../convex/_generated/api'
import type { Id } from '../convex/_generated/dataModel'
import { mainTemplateIndices, normalizeExerciseOrder } from '../lib/executionOrder'
import { orderedMainExercises } from '../lib/workoutExecution'
import {
  workoutReviewData,
  type CompletedExercise,
  type WorkoutReviewData,
} from '../lib/workoutScreens'
import { useAuth } from './useAuth'
import type { SessionExercise } from './useWorkoutExecution'

const NO_EXERCISES: SessionExercise[] = []

/**
 * One finished session's review, by session id: what a History row opens.
 * The workout detail's review shows a template's latest completed session;
 * this one shows the session the athlete tapped, however old.
 *
 * The logged lifts come from the session's own log (the server leaves the
 * warm-up out), so a template regenerated or removed since can't hide or
 * add a lift. The Preview tab shows the workout as prescribed now, and is
 * empty when the template is gone.
 */
export function useSessionReviewScreen(sessionId: string | undefined): {
  status: 'signed-out' | 'loading' | 'missing' | 'review'
  data: WorkoutReviewData | null
} {
  const { user } = useAuth()
  const id = sessionId as Id<'gpp_workout_sessions'> | undefined

  const review = useQuery(
    api.gppWorkoutSessions.getCompletedSessionReview,
    user && id ? { sessionId: id } : 'skip'
  )
  const hasTemplate = !!review?.hasTemplate
  // The workout as prescribed, for the Preview tab
  const template = useQuery(
    api.programTemplates.getWorkoutWithScaling,
    review && hasTemplate ? { templateId: review.templateId } : 'skip'
  )

  const templateExercises = (template?.exercises as SessionExercise[] | undefined) ?? NO_EXERCISES
  const savedOrder = review?.exerciseOrder

  const data = useMemo(() => {
    if (!review) return null
    const order = savedOrder
      ? normalizeExerciseOrder(savedOrder, templateExercises)
      : mainTemplateIndices(templateExercises)
    return workoutReviewData({
      name: review.name,
      // Dated like its History row: the day it started
      startedAt: review.startedAt,
      completedAt: review.completedAt,
      totalDurationSeconds: review.totalDurationSeconds,
      exercises: review.exercises as unknown as CompletedExercise[],
      preview: templateExercises.length > 0 ? orderedMainExercises(templateExercises, order) : [],
    })
  }, [review, savedOrder, templateExercises])

  const status = !user
    ? 'signed-out'
    : review === undefined || (review !== null && hasTemplate && template === undefined)
      ? 'loading'
      : review === null
        ? 'missing'
        : 'review'

  return { status, data: status === 'review' ? data : null }
}
