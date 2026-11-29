import { useCallback, useMemo, useRef, useState } from 'react'
import { Platform, Vibration } from 'react-native'
import { shouldRestAfter } from '../lib/restTimer'
import { phaseWord } from '../lib/sportScreen'
import { nextSetIndex } from '../lib/workout'
import type { SetData } from '../lib/workoutExecution'
import {
  WARMUP_QUEUE_ID,
  editedSet,
  executeData,
  executeQueueData,
  exerciseDetailData,
  finishData,
  quickLog,
  setEditData,
  skippedSet,
  unloggedSet,
  type FinishData,
} from '../lib/workoutScreens'
import { useRestTimer } from './useRestTimer'
import { useWorkoutExecution, type SessionExercise } from './useWorkoutExecution'

/** Where the Execute route can send the athlete. The route owns the router. */
export interface ExecuteNavigation {
  toToday: () => void
  toCheckIn: () => void
}

function tap() {
  if (Platform.OS !== 'web') Vibration.vibrate(10)
}

/**
 * The adapter between a workout session and the Execute screens: it turns
 * `useWorkoutExecution` into the props `ExecuteScreen` and `FinishStripScreen`
 * take, and holds what is open on top of the logger.
 */
export function useExecuteScreen(sessionId: string | undefined, navigation: ExecuteNavigation) {
  const execution = useWorkoutExecution(sessionId)
  const { session, template, queue, warmup, completionAt, updateSet, elapsedSecondsNow, cancelPendingSave } = execution
  const rest = useRestTimer()
  const { start: startRest, skip: endRest } = rest

  const [overlay, setOverlay] = useState<'queue' | 'pause' | 'info' | null>(null)
  const [editingSet, setEditingSet] = useState<number | null>(null)
  // The sheet keeps its last set while it closes
  const lastEditedSetRef = useRef(0)
  const [moving, setMoving] = useState(false)
  const [pausing, setPausing] = useState(false)
  // The finish summary, frozen at the moment the athlete finished
  const [summary, setSummary] = useState<FinishData | null>(null)
  const [completing, setCompleting] = useState(false)
  const completingRef = useRef(false)
  // Set once the block's time is up: `null` when the phase isn't known
  const [checkInPhase, setCheckInPhase] = useState<string | null | undefined>(undefined)

  const exercises = queue.exercises as SessionExercise[]
  const exercise = execution.currentExercise as SessionExercise | undefined
  const sets = useMemo<readonly SetData[]>(() => execution.currentCompletion?.sets ?? [], [execution.currentCompletion])
  const hasWarmup = warmup.steps.length > 0
  const phase = template?.phase ? phaseWord(template.phase) : null

  const closeOverlay = useCallback(() => setOverlay(null), [])

  /** Rest after a set, unless it was the exercise's last. */
  const restAfter = useCallback(
    (setsAfter: readonly SetData[]) => {
      const seconds = exercise?.scaledRestSeconds ?? exercise?.restSeconds
      if (seconds && shouldRestAfter(setsAfter, seconds)) startRest(seconds)
      else endRest()
    },
    [exercise, startRest, endRest],
  )

  const showSummary = useCallback(() => {
    if (!template) return
    cancelPendingSave()
    setSummary(
      finishData({
        workoutName: template.name,
        now: new Date(),
        elapsedSeconds: elapsedSecondsNow(),
        exercises,
        completions: exercises.map((_, position) => completionAt(position)),
      }),
    )
  }, [template, cancelPendingSave, elapsedSecondsNow, exercises, completionAt])

  /** Save and move on; past the last exercise, show the summary. */
  const { next } = execution
  const goNext = useCallback(async () => {
    if (moving) return
    setMoving(true)
    endRest()
    try {
      const moved = await next()
      if (!moved) showSummary()
    } catch (error) {
      console.error('Failed to save progress:', error)
    } finally {
      setMoving(false)
    }
  }, [moving, endRest, next, showSummary])

  /** The filled button: log the set in hand, or move on once every set is logged. */
  const onPrimary = useCallback(() => {
    if (!exercise) return
    const entry = quickLog(sets, exercise)
    if (!entry) {
      void goNext()
      return
    }
    tap()
    updateSet(entry.setIndex, entry.data)
    restAfter(sets.map((set, index) => (index === entry.setIndex ? entry.data : set)))
  }, [exercise, sets, goNext, updateSet, restAfter])

  const editSet = useCallback((setIndex: number) => {
    lastEditedSetRef.current = setIndex
    setEditingSet(setIndex)
  }, [])

  /** The load card: edit the set in hand, or the last one when all are logged. */
  const onEditLoad = useCallback(() => {
    const current = nextSetIndex(sets)
    editSet(current === -1 ? Math.max(0, sets.length - 1) : current)
  }, [sets, editSet])

  const saveEdit = useCallback(
    (edit: { reps: number; load: number; rpe: number | null }) => {
      const setIndex = lastEditedSetRef.current
      const previous = sets[setIndex]
      const data = editedSet(previous, edit)
      updateSet(setIndex, data)
      // Saving a set that wasn't logged yet logs it, so the rest starts
      if (!previous?.completed) {
        tap()
        restAfter(sets.map((set, index) => (index === setIndex ? data : set)))
      }
      setEditingSet(null)
    },
    [sets, updateSet, restAfter],
  )

  const unlogEdit = useCallback(() => {
    const setIndex = lastEditedSetRef.current
    updateSet(setIndex, unloggedSet(sets[setIndex]))
    setEditingSet(null)
  }, [sets, updateSet])

  const skipEdit = useCallback(() => {
    const setIndex = lastEditedSetRef.current
    const data = skippedSet(sets[setIndex])
    updateSet(setIndex, data)
    endRest()
    setEditingSet(null)
  }, [sets, updateSet, endRest])

  const queueData = useMemo(
    () =>
      executeQueueData({
        exercises,
        position: queue.position,
        completions: exercises.map((_, position) => completionAt(position)),
        hasWarmup,
      }),
    [exercises, queue.position, completionAt, hasWarmup],
  )

  const { goTo, reorder: reorderQueue } = queue
  const onJump = useCallback(
    (id: string) => {
      setOverlay(null)
      if (id === WARMUP_QUEUE_ID) return
      const position = queueData.entries.findIndex((entry) => entry.id === id) - (hasWarmup ? 1 : 0)
      if (position < 0 || position === queue.position) return
      endRest()
      goTo(position)
    },
    [queueData, hasWarmup, queue.position, endRest, goTo],
  )

  const onReorderUpcoming = useCallback(
    (fromUpcomingIndex: number, toUpcomingIndex: number) => {
      const base = queue.position + 1
      reorderQueue(base + fromUpcomingIndex, base + toUpcomingIndex)
    },
    [queue.position, reorderQueue],
  )

  /** Exit pauses: the logged sets are saved and Today offers Resume. */
  const { pauseAndExit } = execution
  const onPauseAndExit = useCallback(async () => {
    if (pausing) return
    setPausing(true)
    await pauseAndExit()
    navigation.toToday()
  }, [pausing, pauseAndExit, navigation])

  /** Done on the summary completes the session. */
  const { complete } = execution
  const onDone = useCallback(async () => {
    if (completing || completingRef.current) return
    completingRef.current = true
    setCompleting(true)
    const outcome = await complete()
    if (outcome.kind === 'reassessment') {
      setCheckInPhase(outcome.phase)
      setCompleting(false)
      completingRef.current = false
      return
    }
    navigation.toToday()
  }, [completing, complete, navigation])

  const status: 'loading' | 'warmup' | 'empty' | 'finished' | 'info' | 'execute' =
    !session || !template
      ? 'loading'
      : summary
        ? 'finished'
        : warmup.active
          ? 'warmup'
          : !exercise
            ? 'empty'
            : overlay === 'info'
              ? 'info'
              : 'execute'

  const upcomingCount = Math.max(0, exercises.length - queue.position - 1)
  const blockWord = phaseWord(checkInPhase)

  /** Android hardware Back: dismiss overlays/sheets first; on Execute open Pause instead of leaving unpaused. */
  const handleHardwareBack = useCallback((): boolean => {
    if (editingSet !== null) {
      setEditingSet(null)
      return true
    }
    if (overlay !== null) {
      setOverlay(null)
      return true
    }
    if (status === 'execute') {
      setOverlay('pause')
      return true
    }
    return false
  }, [editingSet, overlay, status])

  return {
    status,
    handleHardwareBack,
    /** The warm-up before the first lift. */
    warmup,
    /** Form cues & details for the active lift when tapped from Execute. */
    info:
      template && exercise
        ? {
            data: exerciseDetailData({
              workoutName: template.name,
              exercise,
              primaryLabel: null,
            }),
            onBack: closeOverlay,
          }
        : null,
    /** Props for `ExecuteScreen`. Null until there is an exercise to show. */
    execute: exercise
      ? {
          data: executeData({ exercises, position: queue.position, sets, phaseWord: phase, rest: rest.reading }),
          busy: moving,
          onExit: () => setOverlay('pause'),
          onOpenQueue: () => setOverlay('queue'),
          onOpenLiftInfo: () => setOverlay('info'),
          onEditLoad,
          onEditSet: (setNumber: number) => editSet(setNumber - 1),
          onSkipRest: endRest,
          onPrimary,
          onNext: () => void goNext(),
          queue:
            overlay === 'queue'
              ? {
                  data: queueData,
                  reorderable: upcomingCount > 1,
                  onReorderUpcoming,
                  onClose: closeOverlay,
                  onJump,
                }
              : null,
          pause: overlay === 'pause' ? { onKeepGoing: closeOverlay, onPauseAndExit, pausing } : null,
          setEdit: {
            open: editingSet !== null,
            data: setEditData({ exercise, sets, setIndex: editingSet ?? lastEditedSetRef.current }),
            onOpenChange: (open: boolean) => {
              if (!open) setEditingSet(null)
            },
            onSave: saveEdit,
            onUnlog: unlogEdit,
            onSkip: skipEdit,
          },
        }
      : null,
    /** Props for `FinishStripScreen`. Null until the athlete finishes. */
    finish: summary
      ? {
          data: summary,
          finishing: completing,
          onDone,
          // The block's time is up, which is not the same as every session
          // done; the check-in tells which it was
          prompt:
            checkInPhase !== undefined
              ? {
                  title: `Your ${blockWord} block is over`,
                  body: `A short check-in, then you choose: move on or repeat ${blockWord}.`,
                  primaryLabel: 'Start check-in',
                  onPrimary: navigation.toCheckIn,
                  secondaryLabel: "I'll do it later",
                  onSecondary: navigation.toToday,
                }
              : null,
        }
      : null,
  }
}
