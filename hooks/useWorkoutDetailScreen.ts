import { useCallback, useMemo, useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../convex/_generated/api'
import type { Id } from '../convex/_generated/dataModel'
import { isWarmupExercise, mainTemplateIndices, normalizeExerciseOrder } from '../lib/executionOrder'
import { PAUSED_SESSION_MESSAGE } from '../lib/sessionTiming'
import { phaseWord } from '../lib/sportScreen'
import { orderedMainExercises } from '../lib/workoutExecution'
import { warmupSummary } from '../lib/workoutMeta'
import {
  exerciseDetailData,
  workoutDetailData,
  workoutReviewData,
  type CompletedExercise,
  type LiftRow,
  type WorkoutNotice,
} from '../lib/workoutScreens'
import { useAuth } from './useAuth'
import type { SessionExercise } from './useWorkoutExecution'
import { warmupStepsOf } from './useWarmupSequence'

type Phase = 'GPP' | 'SPP' | 'SSP'

/** Where the Workout detail route can send the athlete. The route owns the router. */
export interface WorkoutDetailNavigation {
  toExecute: (sessionId: string) => void
  toCheckIn: () => void
}

const NO_EXERCISES: SessionExercise[] = []

/**
 * The adapter between a workout template and the Workout detail screens: the
 * detail itself, one lift opened from it, and the review of a completed
 * workout. Any workout in an unlocked phase can be started from here; a
 * locked one can be read but not started.
 */
export function useWorkoutDetailScreen(templateId: string | undefined, navigation: WorkoutDetailNavigation) {
  const { user } = useAuth()
  const [isStarting, setIsStarting] = useState(false)
  // The lift opened into Exercise detail, by its row id
  const [openLiftId, setOpenLiftId] = useState<string | null>(null)
  // Local reordered template indices before the session starts (reset when template changes)
  const [localOrder, setLocalOrder] = useState<{ templateId: string; order: number[] } | null>(null)

  const id = templateId as Id<'program_templates'> | undefined
  // The workout, scaled for this athlete
  const template = useQuery(api.programTemplates.getWorkoutWithScaling, id ? { templateId: id } : 'skip')
  // The athlete's session for this workout: its status and its exercise order
  const session = useQuery(api.gppWorkoutSessions.getSessionForTemplate, id ? { templateId: id } : 'skip')
  const lastCompletedSession = useQuery(
    api.gppWorkoutSessions.getLastCompletedSessionForTemplate,
    id ? { templateId: id } : 'skip',
  )
  const unlockedPhases = useQuery(api.userPrograms.getUnlockedPhases, user ? {} : 'skip')
  // A check-in that is due gates the next phase's workouts
  const reassessmentStatus = useQuery(api.userPrograms.getReassessmentStatus, user ? {} : 'skip')
  const todayWorkout = useQuery(api.scheduleOverrides.getTodayWorkout, user ? {} : 'skip')
  // A workout paused elsewhere has to be resumed or discarded first
  const currentSession = useQuery(api.gppWorkoutSessions.getCurrentSession, user ? {} : 'skip')

  const startSession = useMutation(api.gppWorkoutSessions.startSession)
  const setTodayFocus = useMutation(api.scheduleOverrides.setTodayFocus)

  const isCompleted = session?.status === 'completed'
  // Exit pauses a session, so this workout may be waiting to be resumed
  const isPaused = session?.status === 'in_progress'
  const pausedElsewhere = !!currentSession && !!template && currentSession.templateId !== template._id
  const isPhaseUnlocked =
    (unlockedPhases?.phases as readonly Phase[] | undefined)?.includes(template?.phase as Phase) ?? false
  const canStart = isPhaseUnlocked && !isCompleted

  const templateExercises = (template?.exercises as SessionExercise[] | undefined) ?? NO_EXERCISES

  // The main exercises' template indices, in the athlete's saved or dragged order
  const savedOrder = session?.exerciseOrder as number[] | undefined
  const activeLocalOrder = localOrder && template && localOrder.templateId === String(template._id) ? localOrder.order : undefined
  const order = useMemo(() => {
    const raw = activeLocalOrder ?? savedOrder
    return raw ? normalizeExerciseOrder(raw, templateExercises) : mainTemplateIndices(templateExercises)
  }, [activeLocalOrder, savedOrder, templateExercises])
  const exercises = useMemo(() => orderedMainExercises(templateExercises, order), [templateExercises, order])

  const onReorderLifts = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (!template || !canStart || isPaused) return
      if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= order.length || toIndex >= order.length) return
      const next = [...order]
      const [moved] = next.splice(fromIndex, 1)
      next.splice(toIndex, 0, moved)
      setLocalOrder({ templateId: String(template._id), order: next })
    },
    [template, canStart, isPaused, order],
  )

  const warmup = useMemo(() => {
    const { steps, minutes } = warmupStepsOf(templateExercises)
    if (steps.length === 0) return null
    return warmupSummary({
      durationMin: minutes,
      phaseCount: new Set(steps.map((step) => step.warmupPhase).filter(Boolean)).size,
      exerciseCount: steps.length,
    })
  }, [templateExercises])

  /**
   * Start, resume or redo the workout. `firstPosition` starts a fresh session
   * on that lift, with the rest in their order after it.
   */
  const start = useCallback(
    async (firstPosition?: number) => {
      if (isStarting || !template) return
      if (pausedElsewhere) {
        alert(PAUSED_SESSION_MESSAGE)
        return
      }

      setIsStarting(true)
      try {
        // Keep Today in step with the workout the athlete is actually doing.
        // Not for a redo: a completed workout can't be Today's focus.
        if (!isCompleted && todayWorkout && todayWorkout._id !== template._id) {
          await setTodayFocus({ templateId: template._id })
        }

        const startOrder =
          firstPosition !== undefined && order[firstPosition] !== undefined
            ? [order[firstPosition], ...order.filter((_, position) => position !== firstPosition)]
            : order
        const isTemplateOrder = startOrder.every((index, position) => index === mainTemplateIndices(templateExercises)[position])

        const result = await startSession({
          templateId: template._id,
          // Template indices; left out when the order is the template's own
          exerciseOrder: isTemplateOrder ? undefined : startOrder,
        })
        navigation.toExecute(result.sessionId)
      } catch (error) {
        console.error('Failed to start workout:', error)
        alert(
          String(error).includes(PAUSED_SESSION_MESSAGE)
            ? PAUSED_SESSION_MESSAGE
            : 'Failed to start workout. Please try again.',
        )
      } finally {
        setIsStarting(false)
      }
    },
    [isStarting, template, pausedElsewhere, isCompleted, todayWorkout, setTodayFocus, order, templateExercises, startSession, navigation],
  )

  const notice: WorkoutNotice | null = !template || isPhaseUnlocked
    ? null
    : reassessmentStatus?.reassessmentPending
      ? {
          text: `Complete your reassessment to unlock ${phaseWord(template.phase)} workouts`,
          actionLabel: 'Take Assessment',
        }
      : { text: `Preview mode — complete ${phaseWord(template.phase === 'SPP' ? 'GPP' : 'SPP')} to unlock` }

  const detail = template
    ? workoutDetailData({
        name: template.name,
        phaseWord: phaseWord(template.phase),
        week: template.week,
        minutes: template.estimatedDurationMinutes,
        exercises,
        warmupSummary: warmup,
        notice,
        primaryLabel: canStart ? (isPaused ? 'Resume Workout' : 'Start Workout') : null,
      })
    : null

  const openPosition = openLiftId && detail ? detail.lifts.findIndex((lift) => lift.id === openLiftId) : -1
  const openExercise = openPosition >= 0 ? exercises[openPosition] : undefined

  // The review lists what was logged for the main exercises; the warm-up
  // records are saved in template order alongside them and left out here
  const reviewed = useMemo((): CompletedExercise[] => {
    const logged = (lastCompletedSession?.exercises ?? []) as unknown as CompletedExercise[]
    if (logged.length !== templateExercises.length) return logged
    return logged.filter((_, index) => !isWarmupExercise(templateExercises[index]))
  }, [lastCompletedSession, templateExercises])

  const status: 'signed-out' | 'loading' | 'missing' | 'exercise' | 'review' | 'detail' = !user
    ? 'signed-out'
    : template === undefined || unlockedPhases === undefined || (isCompleted && lastCompletedSession === undefined)
      ? 'loading'
      : !template
        ? 'missing'
        : openExercise
          ? 'exercise'
          : isCompleted && lastCompletedSession
            ? 'review'
            : 'detail'

  return {
    status,
    /** Props for `WorkoutDetailScreen`. */
    detail: detail
      ? {
          data: detail,
          reorderable: canStart && !isPaused && exercises.length > 1,
          onReorder: onReorderLifts,
          starting: isStarting,
          onOpenLift: (lift: LiftRow) => setOpenLiftId(lift.id),
          onStartWorkout: () => void start(),
          onNoticeAction: navigation.toCheckIn,
        }
      : null,
    /** Props for `ExerciseDetailScreen`, for the lift opened from the detail. */
    exercise:
      template && openExercise
        ? {
            data: exerciseDetailData({
              workoutName: template.name,
              exercise: openExercise,
              primaryLabel: !canStart
                ? null
                : isPaused
                  ? 'Resume Workout'
                  : `Start ${openExercise.exercise?.name || 'Exercise'}`,
            }),
            starting: isStarting,
            onBack: () => setOpenLiftId(null),
            // A fresh start begins on this lift; a paused workout resumes where it was left
            onStartLift: () => void start(isPaused ? undefined : openPosition),
          }
        : null,
    /** Props for `WorkoutReviewScreen`, for a completed workout. */
    review:
      template && lastCompletedSession
        ? {
            data: workoutReviewData({
              name: template.name,
              completedAt: lastCompletedSession.completedAt,
              totalDurationSeconds: lastCompletedSession.totalDurationSeconds,
              exercises: reviewed,
              preview: exercises,
            }),
            // Redo, where the phase still allows it
            onDoAgain: isPhaseUnlocked ? () => void start() : undefined,
          }
        : null,
  }
}
