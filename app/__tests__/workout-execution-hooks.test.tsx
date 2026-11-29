import { act, renderHook } from '@testing-library/react-native'
import { useExerciseQueue } from '../../hooks/useExerciseQueue'
import { usePauseResume } from '../../hooks/usePauseResume'
import { useRestTimer } from '../../hooks/useRestTimer'
import { useSessionClock } from '../../hooks/useSessionClock'
import { AUTOSAVE_DELAY_MS, useSetLog } from '../../hooks/useSetLog'
import { useWarmupSequence } from '../../hooks/useWarmupSequence'
import { startExecution, type ExerciseCompletion } from '../../lib/workoutExecution'

// The hooks lifted out of the Execute route. They need React to run, so they
// are tested here, next to the screen that uses them (AGENTS.md).

const warmupStep = (id: string, warmupPhase?: string) => ({
  exerciseId: id,
  sets: 1,
  reps: '10',
  restSeconds: 0,
  orderIndex: 0,
  section: 'warmup',
  warmupPhase,
  exercise: { name: id },
})
const lift = (id: string, sets: number) => ({
  exerciseId: id,
  sets,
  reps: '10',
  restSeconds: 60,
  orderIndex: 0,
  section: 'main',
  exercise: { name: id },
})

const template = [warmupStep('cat_cow', 'mobility'), lift('goblet_squat', 2), lift('romanian_deadlift', 1), lift('plank', 1)]
const NOW = new Date('2026-11-29T10:00:00Z').getTime()

beforeEach(() => {
  jest.useFakeTimers()
  jest.setSystemTime(NOW)
})
afterEach(() => {
  jest.useRealTimers()
})

describe('useSessionClock', () => {
  it('ticks once a second from the start of the session', () => {
    const { result } = renderHook(() => useSessionClock({ startedAt: NOW - 65_000 }))
    expect(result.current).toBe(65)
    act(() => jest.advanceTimersByTime(3000))
    expect(result.current).toBe(68)
  })

  it('leaves paused time out and stands still while paused', () => {
    const { result } = renderHook(() =>
      useSessionClock({ startedAt: NOW - 600_000, pausedAt: NOW - 120_000, pausedSeconds: 60 }),
    )
    // 600 s since the start, stopped 120 s ago, minus an earlier 60 s pause
    expect(result.current).toBe(420)
    act(() => jest.advanceTimersByTime(5000))
    expect(result.current).toBe(420)
  })

  it('reads zero until the session has loaded', () => {
    const { result } = renderHook(() => useSessionClock({}))
    expect(result.current).toBe(0)
  })
})

describe('useExerciseQueue', () => {
  function loaded(order: number[] = [1, 2, 3], position = 0) {
    const hook = renderHook(() => useExerciseQueue(template))
    act(() => hook.result.current.load(order, position, order.length))
    return hook
  }

  it('shows the main exercises in the athlete\'s order', () => {
    const { result } = loaded([3, 1, 2])
    expect(result.current.exercises.map((e) => e.exerciseId)).toEqual(['plank', 'goblet_squat', 'romanian_deadlift'])
    expect(result.current.current?.exerciseId).toBe('plank')
    expect(result.current.isLast).toBe(false)
  })

  it('steps on and back, and stops at both ends', () => {
    const { result } = loaded()
    let moved = true
    act(() => {
      moved = result.current.stepBack()
    })
    expect([moved, result.current.position]).toEqual([false, 0])

    act(() => void result.current.stepForward())
    act(() => void result.current.stepForward())
    expect([result.current.position, result.current.isLast]).toEqual([2, true])
    act(() => {
      moved = result.current.stepForward()
    })
    expect([moved, result.current.position]).toEqual([false, 2])
  })

  it('jumps to an exercise picked from the queue', () => {
    const { result } = loaded()
    act(() => result.current.goTo(2))
    expect(result.current.current?.exerciseId).toBe('plank')
  })

  it('reorders what is next and leaves the current exercise where it is', () => {
    const { result } = loaded()
    let moved = false
    act(() => {
      moved = result.current.reorder(2, 1)
    })
    expect(moved).toBe(true)
    expect(result.current.order).toEqual([1, 3, 2])

    act(() => {
      moved = result.current.reorder(0, 2)
    })
    expect(moved).toBe(false)
    expect(result.current.order).toEqual([1, 3, 2])
  })
})

describe('useSetLog', () => {
  function setup(overrides: { order?: number[]; ended?: boolean } = {}) {
    const save = jest.fn().mockResolvedValue(undefined)
    const endedRef = { current: overrides.ended ?? false }
    const start = startExecution(template, [], undefined)
    const hook = renderHook(
      ({ ready }: { ready: boolean }) =>
        useSetLog({ templateExercises: template, order: overrides.order ?? start.order, ready, endedRef, save }),
      { initialProps: { ready: false } },
    )
    act(() => hook.result.current.load(start.completions, start.warmup))
    hook.rerender({ ready: true })
    return { ...hook, save, endedRef }
  }

  it('logs a set against its slot and completes the exercise on its last set', () => {
    const { result } = setup()
    act(() => result.current.logSet(0, 0, { completed: true, skipped: false, repsCompleted: 10 }))
    expect(result.current.completions[0].sets[0].repsCompleted).toBe(10)
    expect(result.current.completions[0].completed).toBe(false)
    act(() => result.current.logSet(0, 1, { completed: true, skipped: false, repsCompleted: 10 }))
    expect(result.current.completions[0].completed).toBe(true)
  })

  it('saves two seconds after the last change, warm-up included, in template order', async () => {
    const { result, save } = setup({ order: [3, 1, 2] })
    act(() => result.current.logSet(2, 0, { completed: true, skipped: false }))
    act(() => jest.advanceTimersByTime(AUTOSAVE_DELAY_MS - 1))
    expect(save).not.toHaveBeenCalled()
    await act(async () => {
      jest.advanceTimersByTime(1)
    })
    const saved = save.mock.calls.at(-1)?.[0]
    expect(saved.exerciseOrder).toEqual([3, 1, 2])
    expect(saved.exercises.map((e: ExerciseCompletion) => e.exerciseId)).toEqual([
      'cat_cow',
      'goblet_squat',
      'romanian_deadlift',
      'plank',
    ])
    expect(saved.exercises[3].sets[0].completed).toBe(true)
  })

  it('waits for the changes to stop before it saves', async () => {
    const { result, save } = setup()
    save.mockClear()
    act(() => result.current.logSet(0, 0, { completed: true, skipped: false }))
    act(() => jest.advanceTimersByTime(1500))
    act(() => result.current.logSet(0, 1, { completed: true, skipped: false }))
    act(() => jest.advanceTimersByTime(1500))
    expect(save).not.toHaveBeenCalled()
    await act(async () => {
      jest.advanceTimersByTime(500)
    })
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('saves nothing once the session has ended', async () => {
    const { result, save, endedRef } = setup()
    act(() => result.current.logSet(0, 0, { completed: true, skipped: false }))
    endedRef.current = true
    await act(async () => {
      jest.advanceTimersByTime(AUTOSAVE_DELAY_MS * 2)
    })
    expect(save).not.toHaveBeenCalled()
  })

  it('drops a waiting save when it is cancelled', async () => {
    const { result, save } = setup()
    act(() => result.current.logSet(0, 0, { completed: true, skipped: false }))
    act(() => result.current.cancelPendingSave())
    await act(async () => {
      jest.advanceTimersByTime(AUTOSAVE_DELAY_MS * 2)
    })
    expect(save).not.toHaveBeenCalled()
  })

  it('stays quiet when the save says the session is already completed', async () => {
    const { result, save } = setup()
    const error = jest.spyOn(console, 'error').mockImplementation(() => {})
    try {
      save.mockRejectedValueOnce(new Error('Cannot update a completed or abandoned session'))
      act(() => result.current.logSet(0, 0, { completed: true, skipped: false }))
      await act(async () => {
        jest.advanceTimersByTime(AUTOSAVE_DELAY_MS)
      })
      expect(save).toHaveBeenCalledTimes(1)
      expect(error).not.toHaveBeenCalled()
    } finally {
      error.mockRestore()
    }
  })
})

describe('useWarmupSequence', () => {
  it('holds the athlete in the warm-up until it is finished', () => {
    const { result } = renderHook(() => useWarmupSequence(template))
    expect(result.current.steps.map((s) => s.name)).toEqual(['cat_cow'])
    expect(result.current.minutes).toBeGreaterThan(0)
    act(() => result.current.load(false))
    expect(result.current.active).toBe(true)
    act(() => result.current.finish())
    expect(result.current.active).toBe(false)
  })

  it('opens past the warm-up when the session already has progress', () => {
    const { result } = renderHook(() => useWarmupSequence(template))
    act(() => result.current.load(true))
    expect(result.current.active).toBe(false)
  })

  it('counts only the first load, so a later save cannot bring the warm-up back or skip it', () => {
    const { result } = renderHook(() => useWarmupSequence(template))
    act(() => result.current.load(false))
    act(() => result.current.load(true))
    expect(result.current.active).toBe(true)
  })

  it('has no warm-up to show for a template without one', () => {
    const { result } = renderHook(() => useWarmupSequence([lift('goblet_squat', 2)]))
    expect([result.current.active, result.current.steps, result.current.minutes]).toEqual([false, [], 0])
  })
})

describe('usePauseResume', () => {
  function setup(session: { _id: string; pausedAt?: number } | undefined) {
    const pauseSession = jest.fn().mockResolvedValue({ success: true })
    const resumeSession = jest.fn().mockResolvedValue({ success: true })
    const cancelPendingSave = jest.fn()
    const endedRef = { current: false }
    const hook = renderHook(
      (props: { session: { _id: string; pausedAt?: number } | undefined }) =>
        usePauseResume({ session: props.session, endedRef, cancelPendingSave, pauseSession, resumeSession }),
      { initialProps: { session } },
    )
    return { ...hook, pauseSession, resumeSession, cancelPendingSave, endedRef }
  }

  it('ends the pause when a paused session opens', () => {
    const { resumeSession } = setup({ _id: 'session_1', pausedAt: NOW - 60_000 })
    expect(resumeSession).toHaveBeenCalledWith({ sessionId: 'session_1' })
  })

  it('resumes once, however often the session reloads', () => {
    const { resumeSession, rerender } = setup({ _id: 'session_1', pausedAt: NOW - 60_000 })
    rerender({ session: { _id: 'session_1', pausedAt: NOW - 30_000 } })
    expect(resumeSession).toHaveBeenCalledTimes(1)
  })

  it('leaves a running session alone', () => {
    const { resumeSession } = setup({ _id: 'session_1' })
    expect(resumeSession).not.toHaveBeenCalled()
  })

  it('pauses on exit: stops saves, drops the waiting one, and sends the progress', async () => {
    const { result, pauseSession, cancelPendingSave, endedRef } = setup({ _id: 'session_1' })
    let paused = false
    await act(async () => {
      paused = await result.current.pause({ sessionId: 'session_1', exercises: [] })
    })
    expect(paused).toBe(true)
    expect(endedRef.current).toBe(true)
    expect(cancelPendingSave).toHaveBeenCalledTimes(1)
    expect(pauseSession).toHaveBeenCalledWith({ sessionId: 'session_1', exercises: [] })
  })

  it('does not undo its own pause when the paused session comes back', async () => {
    const { result, resumeSession, rerender } = setup({ _id: 'session_1' })
    await act(async () => {
      await result.current.pause({ sessionId: 'session_1', exercises: [] })
    })
    rerender({ session: { _id: 'session_1', pausedAt: NOW } })
    expect(resumeSession).not.toHaveBeenCalled()
  })

  it('reports a failed pause instead of throwing', async () => {
    const { result, pauseSession } = setup({ _id: 'session_1' })
    const error = jest.spyOn(console, 'error').mockImplementation(() => {})
    try {
      pauseSession.mockRejectedValueOnce(new Error('offline'))
      let paused = true
      await act(async () => {
        paused = await result.current.pause({ sessionId: 'session_1', exercises: [] })
      })
      expect(paused).toBe(false)
    } finally {
      error.mockRestore()
    }
  })
})

describe('useRestTimer', () => {
  it('is not resting until a rest starts', () => {
    const { result } = renderHook(() => useRestTimer())
    expect(result.current.reading).toBeNull()
  })

  it('counts up to the prescribed rest and stays there', () => {
    const { result } = renderHook(() => useRestTimer())
    act(() => result.current.start(120))
    expect(result.current.reading).toMatchObject({ elapsedSeconds: 0, totalSeconds: 120, done: false })
    act(() => jest.advanceTimersByTime(74_000))
    expect(result.current.reading).toMatchObject({ elapsedSeconds: 74, done: false })
    act(() => jest.advanceTimersByTime(60_000))
    expect(result.current.reading).toMatchObject({ elapsedSeconds: 120, fraction: 1, done: true })
  })

  it('starts over when the next set is logged', () => {
    const { result } = renderHook(() => useRestTimer())
    act(() => result.current.start(120))
    act(() => jest.advanceTimersByTime(30_000))
    act(() => result.current.start(90))
    expect(result.current.reading).toMatchObject({ elapsedSeconds: 0, totalSeconds: 90 })
  })

  it('ends when it is skipped', () => {
    const { result } = renderHook(() => useRestTimer())
    act(() => result.current.start(120))
    act(() => result.current.skip())
    expect(result.current.reading).toBeNull()
  })
})
