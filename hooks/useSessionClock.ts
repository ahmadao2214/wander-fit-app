import { useEffect, useState } from 'react'
import { activeSeconds } from '../lib/sessionTiming'

/**
 * Seconds of workout time, ticking once a second. Time spent paused doesn't
 * count, and the clock stands still while the session is paused.
 */
export function useSessionClock(clock: {
  startedAt?: number
  pausedAt?: number
  pausedSeconds?: number
}): number {
  const { startedAt, pausedAt, pausedSeconds } = clock
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    if (!startedAt) return
    const tick = () => setElapsed(activeSeconds({ startedAt, pausedAt, pausedSeconds }, Date.now()))
    tick()
    const interval = setInterval(tick, 1000)
    return () => clearInterval(interval)
  }, [startedAt, pausedAt, pausedSeconds])

  return elapsed
}
