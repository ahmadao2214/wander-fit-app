import type {
  MonthScheduleData,
  ProgramData,
  ScorebugData,
  TodayData,
  TodayPausedData,
  WeekScheduleData,
} from '../../../lib/trainingScreens'

/**
 * Story data for Today, Today paused, Program, Program month and the week
 * schedule (Figma gK252qSTkr3F7wLEyHXFZ6, page "02 · Core Training Loop").
 * The first fixture of each screen is the approved picture: week 4, Build 1/3,
 * first game in 8 weeks, Wednesday Nov 25, 2026. The rest are worst cases the
 * real data produces.
 *
 * Season length is undecided, so nothing here states a total number of weeks.
 */

/** Week 4, Build 1/3, first game in 8 weeks (`gameReadout(56)` = "8 wks"). */
export const SCOREBUG: ScorebugData = {
  week: 4,
  phase: 'Build',
  phaseStep: 1,
  phaseOf: 3,
  season: { kind: 'dated', daysToGame: 56 },
}

/** No set season: the third cell is plan progress. */
export const SCOREBUG_OPEN: ScorebugData = {
  week: 1,
  phase: 'Build',
  phaseStep: 1,
  phaseOf: 3,
  season: { kind: 'open', done: 1, total: 9 },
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
    lifts: [
      { id: 'back-squat', name: 'Back Squat', shortName: 'Back Squat', prescription: '4 × 6 · 135 lb' },
      {
        id: 'trap-bar-deadlift',
        name: 'Trap Bar Deadlift',
        shortName: 'Trap Bar Deadlift',
        prescription: '3 × 5 · 185 lb',
      },
      {
        id: 'single-leg-rdl',
        name: 'Single-Leg Romanian Deadlift',
        shortName: 'Single-Leg RDL',
        prescription: '3 × 8 · 30 lb',
      },
      { id: 'walking-lunge', name: 'Walking Lunge', shortName: 'Walking Lunge', prescription: '3 × 10 · 25 lb' },
      { id: 'plank', name: 'Plank', shortName: 'Plank', prescription: '3 × 30s' },
    ],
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
    lifts: [
      {
        id: 'rfess',
        name: 'Rear-Foot-Elevated Split Squat with Contralateral Dumbbell',
        shortName: 'RFE Split Squat',
        prescription: '4 × 8–10 · each side',
      },
      ...TODAY.workout!.lifts.slice(1),
    ],
  },
  upNext: { ...TODAY.upNext!, name: 'Upper Body Push/Pull Strength & Anti-Rotation Core' },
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

export const PROGRAM: ProgramData = {
  scorebug: SCOREBUG,
  phaseLabel: 'Build phase · Weeks 1–4',
  weeks: [
    { week: 1, status: 'done', sessions: 5 },
    { week: 2, status: 'done', sessions: 5 },
    { week: 3, status: 'done', sessions: 5 },
    { week: 4, status: 'current', sessions: 5 },
  ],
  notice: null,
}

/** The first visit after the First Run saves: week 1, weeks still to come, and Up next. */
export const PROGRAM_FIRST_WEEK: ProgramData = {
  scorebug: SCOREBUG_OPEN,
  phaseLabel: 'Build phase · Weeks 1–3',
  weeks: [
    { week: 1, status: 'current', sessions: 3 },
    { week: 2, status: 'upcoming', sessions: 3 },
    { week: 3, status: 'upcoming', sessions: 3 },
  ],
  notice: 'Up next · Tomorrow · Lower Body Foundation',
}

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
    { kind: 'session', key: '2026-11-24', day: 'TUE', date: 24, name: 'Upper Push/Pull', meta: '40 min', status: 'done' },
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
      ? { kind: 'drop', key: day.key, day: day.day, date: day.date, hint: 'Drop here to reschedule to Thu, Nov 26' }
      : day,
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
