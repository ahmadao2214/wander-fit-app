import React from 'react'
import {
  formatWorkoutClock,
  useSessionClock,
  workoutClockLabel,
  type SessionClockFields,
} from '../../../hooks/useSessionClock'
import { Supporting } from '../../system'

/**
 * The whole-workout clock in Execute's header: a quiet tabular readout of
 * active time ("12:04", "1:02:09" past an hour). It holds the once-a-second
 * tick itself, so only this text re-renders, not the screen around it.
 */
export function WorkoutClock({
  startedAt,
  pausedAt,
  pausedSeconds,
  testID,
}: SessionClockFields & { testID: string }) {
  const seconds = useSessionClock({ startedAt, pausedAt, pausedSeconds })
  if (!startedAt) return null
  return (
    <Supporting
      numeric
      accessibilityRole="timer"
      accessibilityLabel={workoutClockLabel(seconds)}
      testID={testID}
    >
      {formatWorkoutClock(seconds)}
    </Supporting>
  )
}
