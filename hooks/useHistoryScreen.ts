import { useMemo } from 'react'
import { useQuery } from 'convex/react'
import { api } from '../convex/_generated/api'
import type { HistoryWeek } from '../components/screens/record/HistoryScreen'
import { groupHistoryWeeks, historySummary } from '../lib/historyScreen'
import { localDayArgs } from '../lib/weeksOnPlan'
import { useAthleteTheme } from './useAthleteTheme'
import { useAuth } from './useAuth'
import { useCurrentDate } from './useCurrentDate'

export type HistoryScreenState =
  | { kind: 'loading' }
  | { kind: 'empty' }
  | { kind: 'sessions'; weeks: HistoryWeek[]; summary: string }

/**
 * History's adapter: the finished sessions grouped by week, and the progress
 * line with weeks on plan, from the queries the old route made.
 */
export function useHistoryScreen() {
  const { user, isLoading: authLoading } = useAuth()
  const { sport, scheme } = useAthleteTheme()
  // The athlete's local day, so weeks follow their calendar
  const today = useCurrentDate()

  const progressArgs = useMemo(() => (user ? localDayArgs(today) : 'skip'), [user, today])
  const sessions = useQuery(api.gppWorkoutSessions.getHistory, user ? {} : 'skip')
  const progress = useQuery(api.userPrograms.getProgressSummary, progressArgs)

  let state: HistoryScreenState
  if (authLoading || sessions === undefined || progress === undefined) {
    state = { kind: 'loading' }
  } else {
    const weeks = groupHistoryWeeks(sessions, today)
    const count = weeks.reduce((sum, week) => sum + week.sessions.length, 0)
    state = count === 0 ? { kind: 'empty' } : { kind: 'sessions', weeks, summary: historySummary(progress, count) }
  }

  return { sport, scheme, state }
}
