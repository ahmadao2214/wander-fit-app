import type { WarmupSheetData } from '../../../components/screens/training/WorkoutDetailSheets'
import { PHASES } from '../../../lib/phase'
import {
  isoDate,
  programFrom,
  type CalendarDataInput,
  type MonthScheduleData,
  type ProgramData,
  type ScorebugData,
  type TodayData,
  type TodayPausedData,
  type WeekScheduleData,
} from '../../../lib/trainingScreens'

/**
 * Story data for Today, Today paused, Program, Program month and the week
 * schedule (Figma gK252qSTkr3F7wLEyHXFZ6, page "02 · Core Training Loop").
 * The first fixture of each screen is the approved picture: week 4, Build 1/3,
 * Wednesday Nov 25, 2026. The rest are worst cases the
 * real data produces.
 *
 * Season length is undecided, so nothing here states a total number of weeks.
 */

/** Week 4, Build 1/3. No season cell: season length is undecided. */
export const SCOREBUG: ScorebugData = {
  week: 4,
  phase: 'Build',
  phaseStep: 1,
  phaseOf: 3,
}

/** The first week of the plan. */
export const SCOREBUG_OPEN: ScorebugData = {
  week: 1,
  phase: 'Build',
  phaseStep: 1,
  phaseOf: 3,
}

export const TODAY: TodayData = {
  dateLabel: 'Wednesday, Nov 25',
  scorebug: SCOREBUG,
  workout: {
    name: 'Lower Body Foundation',
    weekLabel: 'Week 4 of 4',
    segments: { total: 4, filled: 3, current: 3 },
    minutes: 45,
    exerciseCount: 5,
    done: false,
  },
  upNext: {
    dayShort: 'FRI',
    dayName: 'Friday',
    date: 27,
    name: 'Upper Push/Pull',
    meta: '40 min · 5 exercises',
  },
  checkIn: null,
}

/** The longest names the templates carry, at the first week with no set season. */
export const TODAY_LONGEST_NAME: TodayData = {
  ...TODAY,
  scorebug: SCOREBUG_OPEN,
  workout: {
    ...TODAY.workout!,
    name: 'Total Body Power, Conditioning & Single-Leg Stability',
    weekLabel: 'Week 1 of 3',
    segments: { total: 3, filled: 0, current: 0 },
  },
  upNext: { ...TODAY.upNext!, name: 'Upper Body Push/Pull Strength & Anti-Rotation Core' },
}

/** Today with its warm-up row, as the card shows it before the workout is done. */
export const TODAY_WITH_WARMUP: TodayData = {
  ...TODAY,
  workout: { ...TODAY.workout!, warmup: '~8 min · 6 exercises' },
}

/** The warm-up sheet the warm-up row opens over Today. Reading only. */
export const TODAY_WARMUP_SHEET: WarmupSheetData = {
  summary: '~8 min · 4 phases · 6 exercises',
  steps: [
    { id: 'w1', name: 'Foam Roll Quads', prescription: '1 × 45s', note: '' },
    { id: 'w2', name: 'Foam Roll Upper Back', prescription: '1 × 45s', note: '' },
    { id: 'w3', name: "World's Greatest Stretch", prescription: '1 × 5 each side', note: '' },
    { id: 'w4', name: 'Hip Circles', prescription: '1 × 8 each way', note: '' },
    { id: 'w5', name: 'Dead Bug', prescription: '2 × 6 each side', note: '' },
    { id: 'w6', name: 'A-Skip', prescription: '2 × 10 yd', note: '' },
  ],
}

/** A day with no session to do, and the next one on Friday. */
export const TODAY_REST_DAY: TodayData = { ...TODAY, dateLabel: 'Thursday, Nov 26', workout: null }

/** Today's session is logged. The one button opens it. */
export const TODAY_DONE: TodayData = { ...TODAY, workout: { ...TODAY.workout!, done: true } }

/** A finished phase waiting on the check-in. */
export const TODAY_CHECK_IN: TodayData = { ...TODAY, checkIn: { phase: 'Build' } }

/** Signed in, intake not finished: no program yet. */
export const TODAY_NO_PROGRAM: TodayData = {
  dateLabel: 'Wednesday, Nov 25',
  scorebug: null,
  workout: null,
  upNext: null,
  checkIn: null,
}

export const TODAY_PAUSED: TodayPausedData = {
  dateLabel: 'Wednesday, Nov 25',
  scorebug: SCOREBUG,
  workoutName: 'Lower Body Foundation',
  doneCount: 2,
  total: 5,
  elapsedMinutes: 18,
  lifts: [
    { id: 'back-squat', name: 'Back Squat', prescription: '4 × 6', status: 'done' },
    { id: 'trap-bar-deadlift', name: 'Trap Bar Deadlift', prescription: '3 × 5', status: 'done' },
    {
      id: 'single-leg-rdl',
      name: 'Single-Leg Romanian Deadlift',
      prescription: '3 × 8',
      load: '30 lb each side',
      status: 'next',
    },
    { id: 'walking-lunge', name: 'Walking Lunge', prescription: '3 × 10', status: 'later' },
    { id: 'plank', name: 'Plank', prescription: '3 × 30s', status: 'later' },
  ],
}

/** Paused before the first lift was logged, with the longest workout name. */
export const TODAY_PAUSED_AT_START: TodayPausedData = {
  ...TODAY_PAUSED,
  workoutName: 'Total Body Power, Conditioning & Single-Leg Stability',
  doneCount: 0,
  elapsedMinutes: 0,
  lifts: TODAY_PAUSED.lifts.map((lift, index) => ({
    ...lift,
    load: undefined,
    status: index === 0 ? 'next' : 'later',
  })),
}

/** The fixtures' today: Wednesday, Nov 25, 2026. */
export const FIXTURE_TODAY = new Date(2026, 10, 25, 9, 0)

/** The plan's rotation: three sessions a week, the templates' own names. */
const ROTATION = [
  { name: 'Lower Body Foundation', minutes: 45, exercises: 5 },
  { name: 'Upper Push/Pull', minutes: 40, exercises: 5 },
  { name: 'Power & Conditioning', minutes: 35, exercises: 4 },
] as const

/**
 * A whole plan on the calendar, as `getFullProgramCalendar` lays it out:
 * Build, Train and Sharpen end to end from `firstDay`, the rotation on the
 * same weekdays each week (`offsets` days after the week's first), every
 * session before today done.
 */
function seasonCalendar({
  firstDay,
  weeksPerPhase,
  offsets = [0, 2, 4],
  names = ROTATION.map((r) => r.name),
}: {
  firstDay: Date
  weeksPerPhase: number
  offsets?: readonly number[]
  names?: readonly string[]
}): CalendarDataInput {
  const calendar: Record<string, { workouts: CalendarDataInput[string]['workouts'][number][] }> = {}
  const todayISO = isoDate(FIXTURE_TODAY)
  for (let i = 0; i < PHASES.length * weeksPerPhase; i++) {
    offsets.forEach((offset, d) => {
      const date = new Date(
        firstDay.getFullYear(),
        firstDay.getMonth(),
        firstDay.getDate() + i * 7 + offset
      )
      const iso = isoDate(date)
      const rotation = ROTATION[d % ROTATION.length]
      calendar[iso] = {
        workouts: [
          {
            templateId: `t-${i + 1}-${d + 1}`,
            name: names[d % names.length],
            phase: PHASES[Math.floor(i / weeksPerPhase)],
            week: (i % weeksPerPhase) + 1,
            day: d + 1,
            exerciseCount: rotation.exercises,
            estimatedDurationMinutes: rotation.minutes,
            isCompleted: iso < todayISO,
          },
        ],
      }
    })
  }
  return calendar
}

/** Week 4 of four-week phases (Build 1/3): Mon Nov 23 done, Wed Nov 25 today, Fri to come. */
export const PROGRAM: ProgramData = programFrom({
  now: FIXTURE_TODAY,
  state: { phase: 'GPP', week: 4, day: 2, weeksPerPhase: 4 },
  calendar: seasonCalendar({ firstDay: new Date(2026, 10, 2), weeksPerPhase: 4 }),
  unlockedPhases: ['GPP'],
})

/** A Sharpen week of PROGRAM, before the Train check-in: locked. */
export const PROGRAM_LOCKED_WEEK = 9

/**
 * The first visit after the First Run saves: week 1 of three-week phases,
 * starting tomorrow (Thu Nov 26) on Thu, Sat and Mon, so the week runs into
 * December. Up next under the scorebug.
 */
export const PROGRAM_FIRST_WEEK: ProgramData = programFrom({
  now: FIXTURE_TODAY,
  state: { phase: 'GPP', week: 1, day: 1, weeksPerPhase: 3 },
  calendar: seasonCalendar({ firstDay: new Date(2026, 10, 26), weeksPerPhase: 3 }),
  unlockedPhases: ['GPP'],
  notice: 'Up next · Tomorrow · Lower Body Foundation',
})

/** The longest names the templates carry, on the athlete's own week. */
export const PROGRAM_LONGEST_NAMES: ProgramData = programFrom({
  now: FIXTURE_TODAY,
  state: { phase: 'GPP', week: 4, day: 2, weeksPerPhase: 4 },
  calendar: seasonCalendar({
    firstDay: new Date(2026, 10, 2),
    weeksPerPhase: 4,
    names: [
      'Total Body Power, Conditioning & Single-Leg Stability',
      'Upper Body Push/Pull Strength & Anti-Rotation Core',
      'Lower Body Foundation',
    ],
  }),
  unlockedPhases: ['GPP'],
})

/** Week of Nov 22–28, 2026. Wednesday is today. */
export const WEEK_SCHEDULE: WeekScheduleData = {
  title: 'Nov 22 – 28, 2026',
  supporting: 'Week 4 of 4',
  moving: false,
  days: [
    { kind: 'rest', key: '2026-11-22', day: 'SUN', date: 22 },
    {
      kind: 'session',
      key: '2026-11-23',
      day: 'MON',
      date: 23,
      name: 'Power & Conditioning',
      meta: '35 min',
      status: 'done',
    },
    {
      kind: 'session',
      key: '2026-11-24',
      day: 'TUE',
      date: 24,
      name: 'Upper Push/Pull',
      meta: '40 min',
      status: 'done',
    },
    {
      kind: 'session',
      key: '2026-11-25',
      day: 'WED',
      date: 25,
      name: 'Lower Body Foundation',
      meta: '45 min · 5 exercises',
      status: 'today',
    },
    { kind: 'rest', key: '2026-11-26', day: 'THU', date: 26 },
    {
      kind: 'session',
      key: '2026-11-27',
      day: 'FRI',
      date: 27,
      name: 'Upper Push/Pull',
      meta: '40 min',
      status: 'scheduled',
    },
    {
      kind: 'session',
      key: '2026-11-28',
      day: 'SAT',
      date: 28,
      name: 'Power & Conditioning',
      meta: '35 min',
      status: 'scheduled',
    },
  ],
}

/** Today's workout picked up: every free day from today on takes it. */
export const WEEK_SCHEDULE_MOVING: WeekScheduleData = {
  ...WEEK_SCHEDULE,
  moving: true,
  days: WEEK_SCHEDULE.days.map((day) =>
    day.kind === 'rest' && day.date === 26
      ? {
          kind: 'drop',
          key: day.key,
          day: day.day,
          date: day.date,
          hint: 'Drop here to reschedule to Thu, Nov 26',
        }
      : day
  ),
}

/** A week with no sessions, such as the week before the plan starts. */
export const WEEK_SCHEDULE_EMPTY: WeekScheduleData = {
  title: 'Nov 8 – 14, 2026',
  supporting: 'No sessions this week',
  moving: false,
  days: ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((day, i) => ({
    kind: 'rest' as const,
    key: `2026-11-${String(8 + i).padStart(2, '0')}`,
    day,
    date: 8 + i,
  })),
}

/** November 2026 starts on a Sunday and has 30 days. */
export const MONTH: MonthScheduleData = {
  label: 'November 2026',
  monthShort: 'Nov',
  phaseLabel: 'Build phase',
  firstWeekday: 0,
  days: 30,
  today: 25,
  done: [2, 3, 4, 6, 7, 9, 10, 11, 13, 14, 16, 17, 18, 20, 21, 23, 24],
  upcoming: { 27: 'Push/Pull', 28: 'Power' },
  selected: {
    label: 'Wed, Nov 25 · Today',
    name: 'Lower Body Foundation',
    meta: '45 min · 5 exercises',
  },
}

/** The month with today's workout picked up: free dates from today on, in its own week, take a tap. */
export const MONTH_MOVING: MonthScheduleData = {
  ...MONTH,
  selectedDate: 25,
  selected: { ...MONTH.selected!, canMove: true },
  moving: true,
  dropDates: { 26: '2026-11-26' },
  moveHint: 'Tap a free day this week (Sun–Sat) to move it.',
}

/** Moving a workout whose week's free days are all in December: the Week view shows them. */
export const MONTH_MOVING_NO_FREE_DAY: MonthScheduleData = {
  ...MONTH,
  selectedDate: 28,
  selected: {
    label: 'Sat, Nov 28',
    name: 'Power & Conditioning',
    meta: '35 min · 4 exercises',
    canMove: true,
  },
  moving: true,
  dropDates: {},
  moveHint: 'No free day this week in November.',
  moveInWeekView: true,
}
