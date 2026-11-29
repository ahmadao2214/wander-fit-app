import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../convex/_generated/api'
import type { Id } from '../convex/_generated/dataModel'
import { activeSeconds } from '../lib/sessionTiming'
import {
  completionSlotAt,
  previousSetsFor,
  sessionTotals,
  startExecution,
  type ExerciseCompletion,
  type SetData,
} from '../lib/workoutExecution'
import { useExerciseQueue } from './useExerciseQueue'
import { usePauseResume } from './usePauseResume'
import { useSetLog } from './useSetLog'
import { useWarmupSequence } from './useWarmupSequence'

type ExerciseId = Id<'exercises'>
type SessionId = Id<'gpp_workout_sessions'>

/** A template exercise as `gppWorkoutSessions.getById` returns it, scaled for this athlete. */
export interface SessionExercise {
  exerciseId: ExerciseId
  sets: number
  reps: string
  restSeconds: number
  orderIndex: number
  tempo?: string
  notes?: string
  section?: string
  warmupPhase?: string
  scaledSets?: number
  scaledReps?: string
  scaledRestSeconds?: number
  targetWeight?: number
  percentOf1RM?: number
  isBodyweight?: boolean
  exercise?: {
    name: string
    instructions?: string
    equipment?: string[]
    tags?: string[]
  } | null
}

/** How finishing a workout came out. */
export type CompleteOutcome =
  /** The block's time is up: offer the check-in. `phase` is the block that ended. */
  | { kind: 'reassessment'; phase: string | null }
  /** Saved, or failed to save; either way the athlete goes back to Today. */
  | { kind: 'finished' }

const NO_EXERCISES: SessionExercise[] = []

/**
 * Everything the Execute route needs for one session: the session and its
 * clock, the warm-up sequence, the exercise queue, the set log with its
 * autosave, and pause, resume and finish. The route only draws and navigates.
 */
export function useWorkoutExecution(sessionId: string | undefined) {
  const [isInitialized, setIsInitialized] = useState(false)
  // Set once the session is completed or paused, to stop saves and resumes
  const endedRef = useRef(false)

  const session = useQuery(
    api.gppWorkoutSessions.getById,
    sessionId ? { sessionId: sessionId as SessionId } : 'skip',
  )
  // The last completed session of this workout, for comparison hints
  const lastCompletedSession = useQuery(
    api.gppWorkoutSessions.getLastCompletedSessionForTemplate,
    session?.templateId ? { templateId: session.templateId } : 'skip',
  )

  const updateProgress = useMutation(api.gppWorkoutSessions.updateProgress)
  const completeSession = useMutation(api.gppWorkoutSessions.completeSession)
  const pauseSession = useMutation(api.gppWorkoutSessions.pauseSession)
  const resumeSession = useMutation(api.gppWorkoutSessions.resumeSession)
  const advanceToNextDay = useMutation(api.userPrograms.advanceToNextDay)

  const template = session?.template
  const sessionExercises = template?.exercises as SessionExercise[] | undefined
  const templateExercises = sessionExercises ?? NO_EXERCISES

  const elapsedSecondsNow = useCallback(
    () => (session?.startedAt ? activeSeconds(session, Date.now()) : 0),
    [session],
  )

  const warmup = useWarmupSequence(templateExercises)
  const queue = useExerciseQueue(templateExercises)

  const saveProgress = useCallback(
    async (progress: { exercises: ExerciseCompletion<ExerciseId>[]; exerciseOrder?: number[] }) => {
      if (!sessionId) return
      await updateProgress({ sessionId: sessionId as SessionId, ...progress })
    },
    [sessionId, updateProgress],
  )

  const setLog = useSetLog<ExerciseId>({
    templateExercises: sessionExercises,
    order: queue.order,
    ready: isInitialized,
    endedRef,
    save: saveProgress,
  })

  // Load the queue, the set log and the warm-up from the session, once
  const { load: loadQueue } = queue
  const { load: loadSetLog } = setLog
  const { load: loadWarmup } = warmup
  useEffect(() => {
    if (!session?.exercises || isInitialized) return
    const start = startExecution(
      session.template?.exercises as SessionExercise[] | undefined,
      session.exercises as ExerciseCompletion<ExerciseId>[],
      session.exerciseOrder as number[] | undefined,
    )
    loadSetLog(start.completions, start.warmup)
    loadQueue(start.order, start.position, start.completions.length)
    setIsInitialized(true)
    // Skip the warm-up when the session already has progress (a resume)
    loadWarmup(start.hasProgress)
  }, [session, isInitialized, loadQueue, loadSetLog, loadWarmup])

  const { pause } = usePauseResume({
    session,
    endedRef,
    cancelPendingSave: setLog.cancelPendingSave,
    pauseSession,
    resumeSession,
  })

  const exerciseOrder = queue.order.length > 0 ? queue.order : undefined

  /** The slot in the set log for a position in the athlete's order. */
  const completionAt = useCallback(
    (position: number): ExerciseCompletion<ExerciseId> | undefined => {
      const slot = completionSlotAt(queue.order, templateExercises, position)
      return slot === undefined ? undefined : setLog.completions[slot]
    },
    [queue.order, templateExercises, setLog.completions],
  )

  /** Write one set of the exercise in hand. */
  const { logSet } = setLog
  const updateSet = useCallback(
    (setIndex: number, data: SetData) => {
      logSet(completionSlotAt(queue.order, templateExercises, queue.position), setIndex, data)
    },
    [logSet, queue.order, queue.position, templateExercises],
  )

  /**
   * Save, then move to the next exercise. Resolves false at the last
   * exercise, where the athlete finishes the workout instead.
   */
  const { currentPayload, cancelPendingSave } = setLog
  const { stepForward } = queue
  const next = useCallback(async (): Promise<boolean> => {
    if (endedRef.current) return false
    // Cancel any debounced autosave so it cannot race with this explicit save or completion.
    cancelPendingSave()
    if (sessionId) {
      await updateProgress({
        sessionId: sessionId as SessionId,
        exercises: currentPayload(),
        exerciseOrder,
      })
    }
    return stepForward()
  }, [sessionId, updateProgress, currentPayload, cancelPendingSave, exerciseOrder, stepForward])

  /** Complete the session and advance the program. */
  const complete = useCallback(async (): Promise<CompleteOutcome> => {
    if (endedRef.current) return { kind: 'finished' }
    endedRef.current = true
    cancelPendingSave()
    try {
      await completeSession({
        sessionId: sessionId as SessionId,
        exercises: currentPayload(),
        exerciseOrder,
      })

      if (session?.userProgramId) {
        try {
          const result = await advanceToNextDay({ programId: session.userProgramId })
          if (result?.triggerReassessment) {
            return { kind: 'reassessment', phase: result.completedPhase ?? null }
          }
        } catch (advanceError) {
          // The workout is already completed; don't block on this
          console.error('Failed to advance program:', advanceError)
        }
      }
    } catch (error) {
      console.error('Failed to complete workout:', error)
    }
    return { kind: 'finished' }
  }, [cancelPendingSave, completeSession, sessionId, currentPayload, exerciseOrder, session?.userProgramId, advanceToNextDay])

  /** Exit: pause the session with what is logged. The caller navigates after. */
  const pauseAndExit = useCallback(
    () =>
      pause({
        sessionId: sessionId as SessionId,
        exercises: currentPayload(),
        exerciseOrder,
      }),
    [pause, sessionId, currentPayload, exerciseOrder],
  )

  const currentExercise = queue.current
  const previousSets = useMemo(
    () => previousSetsFor(lastCompletedSession?.exercises, currentExercise?.exerciseId),
    [lastCompletedSession, currentExercise],
  )

  return {
    /** `undefined` while loading, `null` when there is no such session. */
    session,
    template,
    lastCompletedSession,
    isInitialized,
    /** Compute active workout seconds on demand (for summary; no live Execute clock). */
    elapsedSecondsNow,
    cancelPendingSave,
    warmup,
    queue,
    /** One completion per main exercise, in template order. */
    completions: setLog.completions,
    completionAt,
    currentExercise,
    currentCompletion: completionAt(queue.position),
    previousSets,
    totals: sessionTotals(setLog.completions),
    updateSet,
    next,
    complete,
    pauseAndExit,
  }
}
