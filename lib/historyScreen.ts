/**
 * Maps the History tab's Convex data (`gppWorkoutSessions.getHistory` and
 * `userPrograms.getProgressSummary`) onto the props of `HistoryScreen`.
 * Pure, so the node Jest project can test it.
 */
import type { HistorySession, HistoryWeek } from '../components/screens/record/HistoryScreen'
import { phaseWord } from './sportScreen'
import { progressCaption } from './today'
import { toLocalDayNumber, weekOf } from './weeksOnPlan'

/** The fields of a `getHistory` row that History reads. */
export interface HistorySessionRow {
  _id: string
  startedAt: number
  status: 'in_progress' | 'completed' | 'abandoned'
  totalDurationSeconds?: number
  templateName?: string
  /** The template's phase code, added by `loadHistory`. */
  phase?: string
  templateSnapshot?: { name?: string; phase?: string } | null
}

export interface ProgressSummary {
  daysCompleted: number
  weeksOnPlan: number
}

/** `Wed, Nov 25`, in the athlete's local time. */
export function sessionDateLabel(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

/** Whole minutes, at least 1. No duration, or a zero one, is left off the row. */
export function sessionMinutes(seconds: number | undefined): number | null {
  if (!seconds || seconds <= 0) return null
  return Math.max(1, Math.floor(seconds / 60))
}

/**
 * One row per finished session, newest first. A session still in progress
 * belongs on Today, not in the log.
 */
export function toHistorySessions(rows: readonly HistorySessionRow[]): HistorySession[] {
  return finishedNewestFirst(rows).map((row) => {
    const phaseCode = row.templateSnapshot?.phase ?? row.phase
    return {
      id: row._id,
      name: row.templateSnapshot?.name || row.templateName || 'Workout',
      dateLabel: sessionDateLabel(row.startedAt),
      minutes: sessionMinutes(row.totalDurationSeconds),
      phase: phaseCode ? phaseWord(phaseCode) : null,
      status: row.status === 'completed' ? 'done' : 'not-finished',
    }
  })
}

function finishedNewestFirst(rows: readonly HistorySessionRow[]): HistorySessionRow[] {
  return rows.filter((row) => row.status !== 'in_progress').sort((a, b) => b.startedAt - a.startedAt)
}

/** `Week of Nov 9`: the Monday that starts an older week. */
function weekOfLabel(weekNumber: number): string {
  // Day 4 (1970-01-05) was the first Monday; weekOf counts from there.
  const mondayDay = weekNumber * 7 + 4
  const monday = new Date(mondayDay * 24 * 60 * 60 * 1000)
  const label = monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
  return `Week of ${label}`
}

/**
 * Groups sessions into Monday-to-Sunday weeks in the athlete's local time,
 * the same weeks that weeks on plan counts (`lib/weeksOnPlan.ts`).
 * Labels: `This week`, `Last week`, then `Week of Nov 9`.
 */
export function groupHistoryWeeks(
  rows: readonly HistorySessionRow[],
  now: Date,
): HistoryWeek[] {
  const offset = now.getTimezoneOffset()
  const thisWeek = weekOf(toLocalDayNumber(now.getTime(), offset))
  const weeks: { week: number; sessions: HistorySession[] }[] = []

  for (const row of finishedNewestFirst(rows)) {
    const [session] = toHistorySessions([row])
    const week = weekOf(toLocalDayNumber(row.startedAt, new Date(row.startedAt).getTimezoneOffset()))
    const last = weeks[weeks.length - 1]
    if (last && last.week === week) last.sessions.push(session)
    else weeks.push({ week, sessions: [session] })
  }

  return weeks.map(({ week, sessions }) => ({
    label:
      week >= thisWeek ? 'This week' : week === thisWeek - 1 ? 'Last week' : weekOfLabel(week),
    sessions,
  }))
}

/**
 * The line under the History title. Progress and weeks on plan live here
 * and nowhere else (design audit F06). Before the first finished workout it
 * counts the rows instead.
 */
export function historySummary(
  progress: ProgressSummary | null | undefined,
  sessionCount: number,
): string {
  const line = progress
    ? progressCaption({ workoutsCompleted: progress.daysCompleted, weeksOnPlan: progress.weeksOnPlan })
    : null
  return line ?? `${sessionCount} ${sessionCount === 1 ? 'workout' : 'workouts'} logged`
}
