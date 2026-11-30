import { useEffect, useState } from 'react'
import { activeSeconds } from '../lib/sessionTiming'

/**
 * The session fields the workout clock reads. `startedAt` is when the session
 * began (the warm-up included), the same start `completeSession` measures the
 * saved duration from, so the clock and the finished workout agree.
 */
export interface SessionClockFields {
  startedAt?: number
  /** Set while the session is paused: the clock stands still at it. */
  pausedAt?: number
  /** Seconds spent paused in earlier pauses: left out of the clock. */
  pausedSeconds?: number
}

/** "12:04", then "1:02:09" past an hour. */
export function formatWorkoutClock(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds))
  const hours = Math.floor(whole / 3600)
  const minutes = Math.floor((whole % 3600) / 60)
  const secs = (whole % 60).toString().padStart(2, '0')
  if (hours === 0) return `${minutes}:${secs}`
  return `${hours}:${minutes.toString().padStart(2, '0')}:${secs}`
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

/**
 * What a screen reader says for the clock: "Workout time 12 minutes". Whole
 * minutes only, so the label doesn't change every second.
 */
export function workoutClockLabel(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds))
  const hours = Math.floor(whole / 3600)
  const minutes = Math.floor((whole % 3600) / 60)
  if (hours > 0) {
    return minutes > 0
      ? `Workout time ${plural(hours, 'hour')} ${plural(minutes, 'minute')}`
      : `Workout time ${plural(hours, 'hour')}`
  }
  if (minutes === 0) return 'Workout time under a minute'
  return `Workout time ${plural(minutes, 'minute')}`
}

/**
 * Seconds of workout time, ticking once a second. Time spent paused doesn't
 * count, and the clock stands still while the session is paused. Use it in a
 * small leaf component: every tick re-renders whatever calls it.
 */
export function useSessionClock({ startedAt, pausedAt, pausedSeconds }: SessionClockFields): number {
  const [elapsed, setElapsed] = useState(() =>
    startedAt ? activeSeconds({ startedAt, pausedAt, pausedSeconds }, Date.now()) : 0
  )

  useEffect(() => {
    if (!startedAt) {
      setElapsed(0)
      return
    }
    const tick = () => setElapsed(activeSeconds({ startedAt, pausedAt, pausedSeconds }, Date.now()))
    tick()
    // Paused: the reading is fixed at the pause, so there is nothing to tick
    if (pausedAt !== undefined) return
    const interval = setInterval(tick, 1000)
    return () => clearInterval(interval)
  }, [startedAt, pausedAt, pausedSeconds])

  return elapsed
}
