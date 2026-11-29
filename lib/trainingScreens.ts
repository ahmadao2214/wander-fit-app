/**
 * The data contract for the redesigned Today and Program screens
 * (components/screens/training), and the pure mapping from the Convex
 * queries the routes make onto it.
 *
 * Every count here comes from data. Season length is not decided, so no
 * function writes a fixed number of weeks.
 */
import type { Phase } from '../types'
import { normalizeExerciseOrder } from './executionOrder'
import { PHASES } from './phase'
import { phaseStep, phaseWord, programWeek, todaySeason } from './sportScreen'
import { activeSeconds } from './sessionTiming'
import { countMainExercises, todayHeading } from './today'
import type { PhaseName, TodaySeason } from './todayScorebug'

// ─────────────────────────────────────────────────────────────────────────────
// CONTRACT
// ─────────────────────────────────────────────────────────────────────────────

/** The three scorebug cells: week, phase with its position, and time. */
export interface ScorebugData {
  readonly week: number
  readonly phase: PhaseName
  readonly phaseStep: number
  readonly phaseOf: number
  readonly season: TodaySeason
}

/** One lift on the Today card: its name and its prescription ("4 × 6 · 135 lb"). */
export interface LiftLine {
  readonly id: string
  readonly name: string
  /** As in the "+3 more" line. */
  readonly shortName: string
  readonly prescription: string
}

/** Thin segments for the weeks of the phase. Decorative; the words carry the count. */
export interface SegmentsData {
  readonly total: number
  readonly filled: number
  readonly current?: number
}

/** Today's workout card. */
export interface TodayWorkoutData {
  readonly name: string
  /** "Week 4 of 4": the week inside the phase. */
  readonly weekLabel: string
  readonly segments: SegmentsData
  readonly minutes: number | null
  readonly exerciseCount: number
  readonly lifts: readonly LiftLine[]
  /** Already logged today. The one button then opens the workout. */
  readonly done: boolean
}

/** The next session after today's, as on the Up next row. */
export interface UpNextData {
  /** "FRI" */
  readonly dayShort: string
  /** "Friday", for the screen reader. */
  readonly dayName: string
  readonly date: number
  readonly name: string
  /** "40 min · 5 exercises" */
  readonly meta: string
  readonly templateId?: string
}

/** A finished phase waiting on the check-in. */
export interface CheckInData {
  readonly phase: PhaseName
}

/** Everything Today shows. A null scorebug means there is no program yet. */
export interface TodayData {
  readonly dateLabel: string
  readonly scorebug: ScorebugData | null
  /** Null on a day with no session to do (a rest day). */
  readonly workout: TodayWorkoutData | null
  readonly upNext: UpNextData | null
  readonly checkIn?: CheckInData | null
}

export type PausedLiftStatus = 'done' | 'next' | 'later'

export interface PausedLift {
  readonly id: string
  readonly name: string
  /** "4 × 6" */
  readonly prescription: string
  /** The working load, shown on the Next line ("30 lb each side"). */
  readonly load?: string | null
  readonly status: PausedLiftStatus
}

/** Today with a paused session. */
export interface TodayPausedData {
  readonly dateLabel: string
  readonly scorebug: ScorebugData | null
  readonly workoutName: string
  readonly doneCount: number
  readonly total: number
  readonly elapsedMinutes: number
  readonly lifts: readonly PausedLift[]
}

export type ProgramWeekStatus = 'done' | 'current' | 'upcoming'

export interface ProgramWeekRow {
  /** The week of the whole plan, as the scorebug counts it. */
  readonly week: number
  readonly status: ProgramWeekStatus
  readonly sessions: number
}

/** The Program board: the scorebug and the current phase's weeks, in words. */
export interface ProgramData {
  readonly scorebug: ScorebugData
  /** "Build phase · Weeks 1–4" */
  readonly phaseLabel: string
  readonly weeks: readonly ProgramWeekRow[]
  /** A one-off line under the scorebug, such as the welcome visit's "Up next". */
  readonly notice?: string | null
}

export type ScheduleDay =
  | { kind: 'rest'; key: string; day: string; date: number }
  | {
      kind: 'session'
      key: string
      day: string
      date: number
      name: string
      meta: string
      status: 'done' | 'today' | 'scheduled'
      /** True when this workout can be moved onto another free day in the week. */
      canMove?: boolean
      templateId?: string
      /** The plan slot, which the move mutation names. */
      slot?: { phase: Phase; week: number; day: number }
    }
  | { kind: 'drop'; key: string; day: string; date: number; hint: string; dateISO?: string }

/** One calendar week of the schedule. */
export interface WeekScheduleData {
  /** "Nov 22 – 28, 2026" */
  readonly title: string
  /** "Week 4 of 4" */
  readonly supporting: string
  readonly days: readonly ScheduleDay[]
  /** True while a workout is picked up to move. */
  readonly moving?: boolean
}

export interface MonthSelectedDay {
  /** "Wed, Nov 25 · Today" */
  readonly label: string
  readonly name: string
  /** "45 min · 5 exercises" */
  readonly meta: string
  readonly templateId?: string
}

/** One calendar month of the schedule. */
export interface MonthScheduleData {
  /** "November 2026" */
  readonly label: string
  /** "Nov", for each date's spoken label. */
  readonly monthShort: string
  /** "Build phase" */
  readonly phaseLabel: string
  /** 0 is Sunday. */
  readonly firstWeekday: number
  readonly days: number
  /** Today's date in this month, or null when today is in another month. */
  readonly today: number | null
  readonly done: readonly number[]
  /** Upcoming sessions after today, by date, as a short label. */
  readonly upcoming: Readonly<Record<number, string>>
  /** Selected date of the month (1..31), if any. */
  readonly selectedDate?: number | null
  readonly selected: MonthSelectedDay | null
}

// ─────────────────────────────────────────────────────────────────────────────
// QUERY SHAPES (the parts the mapping reads)
// ─────────────────────────────────────────────────────────────────────────────

/** `api.userPrograms.getCurrentProgramState` */
export interface ProgramStateInput {
  phase: Phase | string
  week: number
  day: number
  weeksPerPhase?: number | null
  seasonStartsAt?: number | null
  sportName?: string | null
}

/** A prescription row of a template, as `getTodayWorkout` or `getWorkoutWithScaling` returns it. */
export interface PrescriptionInput {
  exerciseId: string
  sets: number
  reps: string
  scaledSets?: number
  scaledReps?: string
  targetWeight?: number
  orderIndex?: number
  section?: string
  notes?: string
  exercise?: { name?: string } | null
}

/** `api.scheduleOverrides.getTodayWorkout` */
export interface TodayWorkoutInput {
  _id: string
  name: string
  estimatedDurationMinutes?: number
  exercises: readonly PrescriptionInput[]
}

/** `api.gppWorkoutSessions.getCurrentSession` (and `getSessionForTemplate`). */
export interface SessionInput {
  _id: string
  templateId: string
  status: string
  startedAt: number
  pausedAt?: number
  pausedSeconds?: number
  exercises: readonly { completed: boolean; skipped?: boolean }[]
  exerciseOrder?: readonly number[]
  templateSnapshot?: { name: string } | null
  template?: { name?: string } | null
}

/** One workout on a date of `api.workoutCalendar.getFullProgramCalendar`. */
export interface CalendarWorkoutInput {
  templateId: string
  name: string
  phase: Phase | string
  week: number
  day: number
  exerciseCount: number
  estimatedDurationMinutes: number
  isCompleted: boolean
  isToday?: boolean
  isInProgress?: boolean
  isLocked?: boolean
}

/** `getFullProgramCalendar().calendarData`: ISO date → that day's workouts. */
export type CalendarDataInput = Readonly<Record<string, { workouts: readonly CalendarWorkoutInput[] }>>

// ─────────────────────────────────────────────────────────────────────────────
// DATES (by hand, so nothing depends on the device's Intl data)
// ─────────────────────────────────────────────────────────────────────────────

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const

/** Local YYYY-MM-DD. */
export function isoDate(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${m}-${d}`
}

function fromISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

/** The Sunday that starts the week holding `date`. */
export function weekStart(date: Date): Date {
  return addDays(date, -date.getDay())
}

/** "Nov 22 – 28, 2026", "Nov 29 – Dec 5, 2026", or "Dec 27, 2026 – Jan 2, 2027". */
export function weekRangeLabel(start: Date): string {
  const end = addDays(start, 6)
  const s = `${MONTH_SHORT[start.getMonth()]} ${start.getDate()}`
  if (start.getFullYear() !== end.getFullYear()) {
    return `${s}, ${start.getFullYear()} – ${MONTH_SHORT[end.getMonth()]} ${end.getDate()}, ${end.getFullYear()}`
  }
  const e = start.getMonth() === end.getMonth() ? `${end.getDate()}` : `${MONTH_SHORT[end.getMonth()]} ${end.getDate()}`
  return `${s} – ${e}, ${end.getFullYear()}`
}

/** "Wed, Nov 25" */
export function shortDateLabel(date: Date): string {
  return `${DAY_SHORT[date.getDay()]}, ${MONTH_SHORT[date.getMonth()]} ${date.getDate()}`
}

// ─────────────────────────────────────────────────────────────────────────────
// SMALL PIECES
// ─────────────────────────────────────────────────────────────────────────────

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`
}

/** "45 min · 5 exercises". A zero part is left out. */
export function sessionMeta({ minutes, exerciseCount }: { minutes?: number | null; exerciseCount?: number }): string {
  const parts: string[] = []
  if (minutes && minutes > 0) parts.push(`${minutes} min`)
  if (exerciseCount && exerciseCount > 0) parts.push(plural(exerciseCount, 'exercise', 'exercises'))
  return parts.join(' · ')
}

/** "4 × 6" */
export function prescriptionLine(sets: number, reps: string): string {
  return `${sets} × ${reps}`
}

/** A short calendar-cell label: the first word of the workout's name, e.g. "Upper". */
export function monthCellLabel(name: string): string {
  const short = name.split(' - ')[0].trim()
  return short.split(/\s+/)[0] ?? short
}

function weeksPerPhaseOf(state: ProgramStateInput): number {
  const w = state.weeksPerPhase ?? 4
  return w > 0 ? w : 4
}

function toPhase(phase: Phase | string): Phase {
  return phase === 'SPP' || phase === 'SSP' ? phase : 'GPP'
}

function isMain(ex: { section?: string; notes?: string }): boolean {
  return ex.section !== 'warmup' && !(!ex.section && ex.notes === 'Warmup')
}

// ─────────────────────────────────────────────────────────────────────────────
// SCOREBUG
// ─────────────────────────────────────────────────────────────────────────────

/** The scorebug from the program state: plan week, phase step of three, and the time cell. */
export function scorebugFrom(state: ProgramStateInput, now: Date): ScorebugData {
  const weeksPerPhase = weeksPerPhaseOf(state)
  const week = programWeek(state.phase, state.week, weeksPerPhase)
  return {
    week,
    phase: phaseWord(state.phase),
    phaseStep: phaseStep(state.phase),
    phaseOf: PHASES.length,
    season: todaySeason({
      seasonStartsAt: state.seasonStartsAt,
      week,
      programWeeks: weeksPerPhase * PHASES.length,
      now,
    }),
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// TODAY
// ─────────────────────────────────────────────────────────────────────────────

/** The main lifts of a template, in order, as Today's card lists them. */
export function liftLines(exercises: readonly PrescriptionInput[]): LiftLine[] {
  return exercises
    .map((ex, index) => ({ ex, index }))
    .filter(({ ex }) => isMain(ex))
    .sort((a, b) => (a.ex.orderIndex ?? a.index) - (b.ex.orderIndex ?? b.index))
    .map(({ ex, index }) => {
      const name = ex.exercise?.name ?? 'Exercise'
      const sets = ex.scaledSets ?? ex.sets
      const reps = ex.scaledReps ?? ex.reps
      return { id: `${ex.exerciseId}-${index}`, name, shortName: name, prescription: prescriptionLine(sets, reps) }
    })
}

/** Today's card from the workout, the program state, and today's session for it. */
export function todayWorkoutFrom(
  workout: TodayWorkoutInput,
  state: ProgramStateInput,
  session: { status: string } | null | undefined,
): TodayWorkoutData {
  const weeksPerPhase = weeksPerPhaseOf(state)
  const week = Math.min(Math.max(1, state.week), weeksPerPhase)
  const minutes = workout.estimatedDurationMinutes ?? null
  return {
    name: workout.name,
    weekLabel: `Week ${week} of ${weeksPerPhase}`,
    segments: { total: weeksPerPhase, filled: week - 1, current: week - 1 },
    minutes: minutes && minutes > 0 ? minutes : null,
    exerciseCount: countMainExercises(workout.exercises),
    lifts: liftLines(workout.exercises),
    done: session?.status === 'completed',
  }
}

/**
 * The first session after today that is not done and is not today's workout,
 * from the program calendar.
 */
export function upNextFrom(
  calendar: CalendarDataInput | null | undefined,
  today: Date,
  excludeTemplateId?: string,
): UpNextData | null {
  if (!calendar) return null
  const todayISO = isoDate(today)
  const dates = Object.keys(calendar)
    .filter((iso) => iso > todayISO)
    .sort()
  for (const iso of dates) {
    const workout = calendar[iso].workouts.find(
      (w) => !w.isCompleted && !w.isLocked && w.templateId !== excludeTemplateId,
    )
    if (!workout) continue
    const date = fromISO(iso)
    return {
      dayShort: DAY_SHORT[date.getDay()].toUpperCase(),
      dayName: DAY_NAMES[date.getDay()],
      date: date.getDate(),
      name: workout.name,
      meta: sessionMeta({ minutes: workout.estimatedDurationMinutes, exerciseCount: workout.exerciseCount }),
      templateId: workout.templateId,
    }
  }
  return null
}

/** Everything Today shows when no session is paused. */
export function todayFrom(input: {
  now: Date
  state: ProgramStateInput | null
  workout: TodayWorkoutInput | null | undefined
  todaySession: { status: string } | null | undefined
  calendar: CalendarDataInput | null | undefined
  checkInPhase?: Phase | string | null
}): TodayData {
  const { now, state, workout } = input
  if (!state) return { dateLabel: todayHeading(now), scorebug: null, workout: null, upNext: null, checkIn: null }
  return {
    dateLabel: todayHeading(now),
    scorebug: scorebugFrom(state, now),
    workout: workout ? todayWorkoutFrom(workout, state, input.todaySession) : null,
    upNext: upNextFrom(input.calendar, now, workout?._id),
    checkIn: input.checkInPhase ? { phase: phaseWord(input.checkInPhase) } : null,
  }
}

/**
 * Today with a paused session. The lifts follow the session's order; a lift is
 * done once the session marks it completed or skipped, and the first one left
 * is next.
 */
export function todayPausedFrom(input: {
  now: Date
  state: ProgramStateInput | null
  session: SessionInput
  workout: TodayWorkoutInput | null | undefined
}): TodayPausedData {
  const { now, state, session } = input
  const template = input.workout && input.workout._id === session.templateId ? input.workout : null
  const prescriptions = template?.exercises ?? []
  const order = normalizeExerciseOrder(session.exerciseOrder, prescriptions)

  let nextSeen = false
  const lifts: PausedLift[] = []
  for (const index of order) {
    const ex = prescriptions[index]
    if (!ex || !isMain(ex)) continue
    const logged = session.exercises[index]
    const isDone = !!logged && (logged.completed || !!logged.skipped)
    let status: PausedLiftStatus = 'later'
    if (isDone) status = 'done'
    else if (!nextSeen) {
      status = 'next'
      nextSeen = true
    }
    lifts.push({
      id: `${ex.exerciseId}-${index}`,
      name: ex.exercise?.name ?? 'Exercise',
      prescription: prescriptionLine(ex.scaledSets ?? ex.sets, ex.scaledReps ?? ex.reps),
      status,
    })
  }

  const workoutName =
    template?.name ?? session.templateSnapshot?.name ?? session.template?.name ?? 'Your workout'
  return {
    dateLabel: todayHeading(now),
    scorebug: state ? scorebugFrom(state, now) : null,
    workoutName,
    doneCount: lifts.filter((l) => l.status === 'done').length,
    total: lifts.length,
    elapsedMinutes: Math.floor(activeSeconds(session, now.getTime()) / 60),
    lifts,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// PROGRAM
// ─────────────────────────────────────────────────────────────────────────────

/** "Build phase · Weeks 1–4", in plan weeks. */
export function phaseWeeksLabel(phase: Phase | string, weeksPerPhase: number): string {
  const first = (phaseStep(phase) - 1) * weeksPerPhase + 1
  const last = first + weeksPerPhase - 1
  const weeks = first === last ? `Week ${first}` : `Weeks ${first}–${last}`
  return `${phaseWord(phase)} phase · ${weeks}`
}

/**
 * The current phase's weeks: the ones before the current week are done, then
 * the current week, then the rest. Sessions per week are counted from the
 * calendar; without it, from the training days.
 */
export function programWeeksFrom(
  state: ProgramStateInput,
  calendar: CalendarDataInput | null | undefined,
  trainingDaysPerWeek?: number,
): ProgramWeekRow[] {
  const weeksPerPhase = weeksPerPhaseOf(state)
  const current = Math.min(Math.max(1, state.week), weeksPerPhase)
  const phase = String(state.phase)
  const counts = new Map<number, number>()
  if (calendar) {
    const seen = new Set<string>()
    for (const { workouts } of Object.values(calendar)) {
      for (const w of workouts) {
        if (String(w.phase) !== phase) continue
        const key = `${w.week}-${w.day}`
        if (seen.has(key)) continue
        seen.add(key)
        counts.set(w.week, (counts.get(w.week) ?? 0) + 1)
      }
    }
  }
  return Array.from({ length: weeksPerPhase }, (_, i) => {
    const phaseWeek = i + 1
    const status: ProgramWeekStatus = phaseWeek < current ? 'done' : phaseWeek === current ? 'current' : 'upcoming'
    return {
      week: programWeek(state.phase, phaseWeek, weeksPerPhase),
      status,
      sessions: counts.get(phaseWeek) ?? trainingDaysPerWeek ?? 0,
    }
  })
}

/**
 * The welcome visit's line, right after the First Run saves the plan. Empty
 * on any later visit.
 */
export function programNotice(input: {
  welcome: boolean
  kept: boolean
  next?: string
  upNextName?: string | null
}): string | null {
  if (!input.welcome) return null
  if (input.kept) return 'You already had a plan on this account, so we kept it and its history.'
  const when = input.next ? `Up next · ${input.next}` : 'Up next'
  return input.upNextName ? `${when} · ${input.upNextName}` : null
}

/** The Program board. */
export function programFrom(input: {
  now: Date
  state: ProgramStateInput
  calendar: CalendarDataInput | null | undefined
  trainingDaysPerWeek?: number
  notice?: string | null
}): ProgramData {
  const weeksPerPhase = weeksPerPhaseOf(input.state)
  return {
    scorebug: scorebugFrom(input.state, input.now),
    phaseLabel: phaseWeeksLabel(input.state.phase, weeksPerPhase),
    weeks: programWeeksFrom(input.state, input.calendar, input.trainingDaysPerWeek),
    notice: input.notice ?? null,
  }
}

/**
 * One calendar week, Sunday to Saturday. A day with no session is rest. While
 * a workout is picked up (`moving`), every rest day from today on is a drop
 * target.
 */
export function weekScheduleFrom(input: {
  calendar: CalendarDataInput
  anchor: Date
  today: Date
  weeksPerPhase: number
  moving?: boolean
}): WeekScheduleData {
  const start = weekStart(input.anchor)
  const todayISO = isoDate(input.today)
  let planWeek: { phase: string; week: number } | null = null
  const days: ScheduleDay[] = []
  for (let i = 0; i < 7; i++) {
    const date = addDays(start, i)
    const iso = isoDate(date)
    const day = DAY_SHORT[date.getDay()].toUpperCase()
    const workouts = input.calendar[iso]?.workouts ?? []
    if (workouts.length === 0) {
      if (input.moving && iso >= todayISO) {
        days.push({
          kind: 'drop',
          key: iso,
          day,
          date: date.getDate(),
          hint: `Drop here to reschedule to ${shortDateLabel(date)}`,
          dateISO: iso,
        })
      } else {
        days.push({ kind: 'rest', key: iso, day, date: date.getDate() })
      }
      continue
    }
    for (let idx = 0; idx < workouts.length; idx++) {
      const workout = workouts[idx]
      if (!planWeek) planWeek = { phase: String(workout.phase), week: workout.week }
      const isToday = iso === todayISO && !workout.isCompleted
      const canMove = !workout.isCompleted && !workout.isLocked && iso >= todayISO
      days.push({
        kind: 'session',
        key: idx === 0 ? iso : `${iso}-${workout.templateId}-${idx}`,
        day,
        date: date.getDate(),
        name: workout.name,
        meta: isToday
          ? sessionMeta({ minutes: workout.estimatedDurationMinutes, exerciseCount: workout.exerciseCount })
          : sessionMeta({ minutes: workout.estimatedDurationMinutes }),
        status: workout.isCompleted ? 'done' : isToday ? 'today' : 'scheduled',
        canMove,
        templateId: workout.templateId,
        slot: { phase: toPhase(workout.phase), week: workout.week, day: workout.day },
      })
    }
  }
  const found = planWeek as { phase: string; week: number } | null
  return {
    title: weekRangeLabel(start),
    supporting: found ? `Week ${found.week} of ${input.weeksPerPhase}` : 'No sessions this week',
    days,
    moving: !!input.moving,
  }
}

/**
 * One calendar month. Done dates carry a check, today is ringed, later
 * sessions carry a short label, and the selected day is the tapped date (or
 * today's session / the month's next session / the last completed session).
 */
export function monthScheduleFrom(input: {
  calendar: CalendarDataInput
  anchor: Date
  today: Date
  phase: Phase | string
  selectedDate?: number | null
}): MonthScheduleData {
  const year = input.anchor.getFullYear()
  const month = input.anchor.getMonth()
  const first = new Date(year, month, 1)
  const days = new Date(year, month + 1, 0).getDate()
  const todayISO = isoDate(input.today)
  const inMonth = input.today.getFullYear() === year && input.today.getMonth() === month
  const done: number[] = []
  const upcoming: Record<number, string> = {}
  let defaultSelected: { date: number; detail: MonthSelectedDay } | null = null
  let explicitSelected: { date: number; detail: MonthSelectedDay } | null = null
  let fallbackDone: { date: number; detail: MonthSelectedDay } | null = null
  let monthPhase: string | null = null

  for (let date = 1; date <= days; date++) {
    const d = new Date(year, month, date)
    const iso = isoDate(d)
    const workouts = input.calendar[iso]?.workouts ?? []
    if (workouts.length === 0) continue
    if (!monthPhase) monthPhase = String(workouts[0].phase)
    const workout = workouts.find((w) => !w.isCompleted) ?? workouts[0]
    if (workouts.every((w) => w.isCompleted)) done.push(date)
    else if (iso > todayISO) upcoming[date] = monthCellLabel(workout.name)
    const isTodayISO = iso === todayISO
    const detail: MonthSelectedDay = {
      label: `${shortDateLabel(d)}${isTodayISO ? ' · Today' : workout.isCompleted ? ' · Done' : ''}`,
      name: workout.name,
      meta: sessionMeta({ minutes: workout.estimatedDurationMinutes, exerciseCount: workout.exerciseCount }),
      templateId: workout.templateId,
    }
    if (input.selectedDate === date) {
      explicitSelected = { date, detail }
    }
    // Dates run in order, so today (when it has a session) is picked before any later day.
    if (!defaultSelected && !workout.isCompleted && iso >= todayISO) {
      defaultSelected = { date, detail }
    }
    if (workout.isCompleted) {
      fallbackDone = { date, detail }
    }
  }

  const chosen = explicitSelected ?? defaultSelected ?? fallbackDone
  const phase = inMonth || !monthPhase ? String(input.phase) : monthPhase
  return {
    label: `${MONTH_NAMES[month]} ${year}`,
    monthShort: MONTH_SHORT[month],
    phaseLabel: `${phaseWord(phase)} phase`,
    firstWeekday: first.getDay(),
    days,
    today: inMonth ? input.today.getDate() : null,
    done,
    upcoming,
    selectedDate: chosen?.date ?? null,
    selected: chosen?.detail ?? null,
  }
}
