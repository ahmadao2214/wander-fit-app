import { useCallback, useMemo, useRef, useState } from 'react'
import { WARMUP_PHASES } from '../convex/warmupSequences'
import type { SectionedExercise } from '../lib/executionOrder'
import { warmupExercises, warmupMinutes } from '../lib/workoutExecution'

/** A template exercise as the warm-up reads it. */
export interface WarmupSource<TId extends string = string> extends SectionedExercise {
  exerciseId: TId
  sets: number
  reps: string
  restSeconds: number
  orderIndex: number
  warmupPhase?: string
  exercise?: { name?: string } | null
}

export interface WarmupStep<TId extends string = string> {
  exerciseId: TId
  name: string
  sets: number
  reps: string
  restSeconds: number
  warmupPhase?: string
  section: 'warmup'
  orderIndex: number
}

/** The warm-up steps of a template, with their names, and how long they take. */
export function warmupStepsOf<TId extends string>(
  templateExercises: readonly WarmupSource<TId>[],
): { steps: WarmupStep<TId>[]; minutes: number } {
  const steps = warmupExercises(templateExercises).map(
    (exercise): WarmupStep<TId> => ({
      exerciseId: exercise.exerciseId,
      name: exercise.exercise?.name ?? 'Exercise',
      sets: exercise.sets,
      reps: exercise.reps,
      restSeconds: exercise.restSeconds,
      warmupPhase: exercise.warmupPhase,
      section: 'warmup',
      orderIndex: exercise.orderIndex,
    }),
  )
  return { steps, minutes: warmupMinutes(steps, WARMUP_PHASES) }
}

/**
 * The warm-up sequence: the steps before the first lift, and whether the
 * athlete is still in them. A session that already has something logged
 * (a resume) opens past the warm-up.
 */
export function useWarmupSequence<TId extends string>(templateExercises: readonly WarmupSource<TId>[]) {
  const [pending, setPending] = useState(true)
  const loadedRef = useRef(false)

  const { steps, minutes } = useMemo(() => warmupStepsOf(templateExercises), [templateExercises])

  /** Called once the session has loaded. Only the first call counts. */
  const load = useCallback((hasProgress: boolean) => {
    if (loadedRef.current) return
    loadedRef.current = true
    if (hasProgress) setPending(false)
  }, [])

  const finish = useCallback(() => setPending(false), [])

  return {
    steps,
    /** Minutes, from the warm-up phase config. */
    minutes,
    /** The warm-up is on screen: there is one, and it hasn't been done or skipped. */
    active: pending && steps.length > 0,
    load,
    /** Done or skipped: on to the first lift. */
    finish,
  }
}
