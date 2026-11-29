import {
  isoDate,
  liftLines,
  monthCellLabel,
  monthScheduleFrom,
  phaseWeeksLabel,
  programFrom,
  programNotice,
  programWeeksFrom,
  scorebugFrom,
  sessionMeta,
  shortDateLabel,
  todayFrom,
  todayPausedFrom,
  todayWorkoutFrom,
  upNextFrom,
  weekRangeLabel,
  weekScheduleFrom,
  weekStart,
  type CalendarDataInput,
  type CalendarWorkoutInput,
  type PrescriptionInput,
  type SessionInput,
} from '../trainingScreens'

// Wednesday, Nov 25, 2026, mid-morning local time.
const NOW = new Date(2026, 10, 25, 9, 30)
const DAY_MS = 24 * 60 * 60 * 1000

function workout(overrides: Partial<CalendarWorkoutInput> = {}): CalendarWorkoutInput {
  return {
    templateId: 't-default',
    name: 'Lower Body Foundation',
    phase: 'GPP',
    week: 4,
    day: 3,
    exerciseCount: 5,
    estimatedDurationMinutes: 45,
    isCompleted: false,
    ...overrides,
  }
}

/** Nov 22–28, 2026: Mon and Tue done, Wed today, Fri and Sat to come; Sun and Thu rest. */
const WEEK: CalendarDataInput = {
  '2026-11-22': { workouts: [] },
  '2026-11-23': {
    workouts: [workout({ templateId: 't1', name: 'Power & Conditioning', day: 1, estimatedDurationMinutes: 35, isCompleted: true })],
  },
  '2026-11-24': {
    workouts: [workout({ templateId: 't2', name: 'Upper Push/Pull', day: 2, estimatedDurationMinutes: 40, isCompleted: true })],
  },
  '2026-11-25': { workouts: [workout({ templateId: 't3', day: 3 })] },
  '2026-11-26': { workouts: [] },
  '2026-11-27': {
    workouts: [workout({ templateId: 't4', name: 'Upper Push/Pull', day: 4, estimatedDurationMinutes: 40 })],
  },
  '2026-11-28': {
    workouts: [workout({ templateId: 't5', name: 'Power & Conditioning', day: 5, estimatedDurationMinutes: 35 })],
  },
}

const STATE = { phase: 'GPP', week: 4, day: 3, weeksPerPhase: 4, seasonStartsAt: NOW.getTime() + 56 * DAY_MS }

const PRESCRIPTIONS: PrescriptionInput[] = [
  { exerciseId: 'foam', sets: 1, reps: '60s', orderIndex: 0, section: 'warmup', exercise: { name: 'Foam Roll' } },
  { exerciseId: 'rdl', sets: 3, reps: '8', orderIndex: 3, section: 'main', exercise: { name: 'Single-Leg RDL' } },
  { exerciseId: 'squat', sets: 4, reps: '6', orderIndex: 1, section: 'main', exercise: { name: 'Back Squat' } },
  { exerciseId: 'trap', sets: 3, reps: '5', orderIndex: 2, section: 'main', exercise: { name: 'Trap Bar Deadlift' } },
]

describe('dates', () => {
  it('writes the week range within a month, across months, and across years', () => {
    expect(weekRangeLabel(new Date(2026, 10, 22))).toBe('Nov 22 – 28, 2026')
    expect(weekRangeLabel(new Date(2026, 10, 29))).toBe('Nov 29 – Dec 5, 2026')
    expect(weekRangeLabel(new Date(2026, 11, 27))).toBe('Dec 27, 2026 – Jan 2, 2027')
  })

  it('starts the week on Sunday and writes local ISO dates', () => {
    expect(isoDate(weekStart(NOW))).toBe('2026-11-22')
    expect(shortDateLabel(NOW)).toBe('Wed, Nov 25')
  })
})

describe('small pieces', () => {
  it('leaves zero parts out of the session meta', () => {
    expect(sessionMeta({ minutes: 45, exerciseCount: 5 })).toBe('45 min · 5 exercises')
    expect(sessionMeta({ minutes: 0, exerciseCount: 1 })).toBe('1 exercise')
    expect(sessionMeta({ minutes: 40 })).toBe('40 min')
  })

  it('labels a month cell with the first word of the name', () => {
    expect(monthCellLabel('Upper Push/Pull')).toBe('Upper')
    expect(monthCellLabel('Lower Body A - Strength')).toBe('Lower')
  })
})

describe('scorebugFrom', () => {
  it('counts plan weeks, the phase step of three, and the days to the first game', () => {
    expect(scorebugFrom(STATE, NOW)).toEqual({
      week: 4,
      phase: 'Build',
      phaseStep: 1,
      phaseOf: 3,
      season: { kind: 'dated', daysToGame: 56 },
    })
  })

  it('reads plan progress with no set season, from the phase length in the data', () => {
    const bug = scorebugFrom({ phase: 'SPP', week: 1, day: 1, weeksPerPhase: 3, seasonStartsAt: null }, NOW)
    expect(bug).toEqual({ week: 4, phase: 'Train', phaseStep: 2, phaseOf: 3, season: { kind: 'open', done: 4, total: 9 } })
  })
})

describe('Today', () => {
  it('lists the main lifts in order with their prescription, leaving the warmup out', () => {
    expect(liftLines(PRESCRIPTIONS).map((l) => `${l.name} ${l.prescription}`)).toEqual([
      'Back Squat 4 × 6',
      'Trap Bar Deadlift 3 × 5',
      'Single-Leg RDL 3 × 8',
    ])
  })

  it('builds the card from the workout, the phase week, and the session', () => {
    const template = { _id: 't3', name: 'Lower Body Foundation', estimatedDurationMinutes: 45, exercises: PRESCRIPTIONS }
    const card = todayWorkoutFrom(template, STATE, null)
    expect(card).toMatchObject({
      name: 'Lower Body Foundation',
      weekLabel: 'Week 4 of 4',
      segments: { total: 4, filled: 3, current: 3 },
      minutes: 45,
      exerciseCount: 3,
      done: false,
    })
    expect(todayWorkoutFrom(template, STATE, { status: 'completed' }).done).toBe(true)
    expect(todayWorkoutFrom({ ...template, estimatedDurationMinutes: 0 }, STATE, null).minutes).toBeNull()
  })

  it("finds Up next after today, skipping today's workout, done ones, and locked phases", () => {
    const calendar: CalendarDataInput = {
      ...WEEK,
      '2026-11-26': { workouts: [workout({ templateId: 't3' })] },
      '2026-11-27': { workouts: [workout({ templateId: 'locked', isLocked: true })] },
    }
    expect(upNextFrom(calendar, NOW, 't3')).toEqual({
      dayShort: 'SAT',
      dayName: 'Saturday',
      date: 28,
      name: 'Power & Conditioning',
      meta: '35 min · 5 exercises',
      templateId: 't5',
    })
    expect(upNextFrom(WEEK, NOW, 't3')?.date).toBe(27)
    expect(upNextFrom(null, NOW)).toBeNull()
  })

  it('has no scorebug, workout, or Up next before there is a program', () => {
    expect(todayFrom({ now: NOW, state: null, workout: null, todaySession: null, calendar: WEEK })).toEqual({
      dateLabel: 'Wednesday, Nov 25',
      scorebug: null,
      workout: null,
      upNext: null,
      checkIn: null,
    })
  })

  it('is a rest day when there is no workout, and carries the check-in in words', () => {
    const today = todayFrom({
      now: NOW,
      state: STATE,
      workout: null,
      todaySession: null,
      calendar: WEEK,
      checkInPhase: 'GPP',
    })
    expect(today.workout).toBeNull()
    expect(today.upNext?.name).toBe('Upper Push/Pull')
    expect(today.checkIn).toEqual({ phase: 'Build' })
  })
})

describe('todayPausedFrom', () => {
  const template = { _id: 't3', name: 'Lower Body Foundation', estimatedDurationMinutes: 45, exercises: PRESCRIPTIONS }
  const session: SessionInput = {
    _id: 's1',
    templateId: 't3',
    status: 'in_progress',
    startedAt: NOW.getTime() - 30 * 60 * 1000,
    pausedAt: NOW.getTime() - 5 * 60 * 1000,
    pausedSeconds: 7 * 60,
    exercises: [
      { completed: true, skipped: false },
      { completed: false, skipped: false },
      { completed: true, skipped: false },
      { completed: false, skipped: true },
    ],
    exerciseOrder: [0, 2, 3, 1],
  }

  it("follows the session's order: logged or skipped lifts are done, then the next one", () => {
    const paused = todayPausedFrom({ now: NOW, state: STATE, session, workout: template })
    expect(paused.lifts.map((l) => `${l.name}: ${l.status}`)).toEqual([
      'Back Squat: done',
      'Trap Bar Deadlift: done',
      'Single-Leg RDL: next',
    ])
    expect([paused.doneCount, paused.total]).toEqual([2, 3])
    // 25 minutes to the pause, less 7 paused earlier.
    expect(paused.elapsedMinutes).toBe(18)
    expect(paused.workoutName).toBe('Lower Body Foundation')
    expect(paused.scorebug?.week).toBe(4)
  })

  it("falls back to the session's own name when today's workout is another one", () => {
    const paused = todayPausedFrom({
      now: NOW,
      state: STATE,
      session: { ...session, templateSnapshot: { name: 'Upper Push/Pull' } },
      workout: { ...template, _id: 'other' },
    })
    expect(paused.workoutName).toBe('Upper Push/Pull')
    expect(paused.lifts).toEqual([])
  })
})

describe('Program', () => {
  it('writes the phase weeks in plan weeks, from the data', () => {
    expect(phaseWeeksLabel('GPP', 4)).toBe('Build phase · Weeks 1–4')
    expect(phaseWeeksLabel('SPP', 3)).toBe('Train phase · Weeks 4–6')
    expect(phaseWeeksLabel('SSP', 1)).toBe('Sharpen phase · Week 3')
  })

  it('marks weeks before the current one done and counts sessions from the calendar', () => {
    const calendar: CalendarDataInput = {
      a: { workouts: [workout({ week: 1, day: 1 }), workout({ week: 1, day: 2 })] },
      b: { workouts: [workout({ week: 2, day: 1 }), workout({ week: 2, day: 2 }), workout({ week: 2, day: 3 })] },
      c: { workouts: [workout({ phase: 'SPP', week: 1, day: 1 })] },
    }
    expect(programWeeksFrom({ phase: 'GPP', week: 2, day: 1, weeksPerPhase: 3 }, calendar, 3)).toEqual([
      { week: 1, status: 'done', sessions: 2 },
      { week: 2, status: 'current', sessions: 3 },
      { week: 3, status: 'upcoming', sessions: 3 },
    ])
  })

  it('counts a slot once when a done session also sits on its completion date', () => {
    const calendar: CalendarDataInput = {
      a: { workouts: [workout({ week: 1, day: 1 })] },
      b: { workouts: [workout({ week: 1, day: 1, isCompleted: true })] },
    }
    expect(programWeeksFrom({ phase: 'GPP', week: 1, day: 1, weeksPerPhase: 1 }, calendar)[0].sessions).toBe(1)
  })

  it('writes the welcome line once, and only on the welcome visit', () => {
    expect(programNotice({ welcome: false, kept: false, next: 'Tomorrow', upNextName: 'Lower Body A' })).toBeNull()
    expect(programNotice({ welcome: true, kept: false, next: 'Tomorrow', upNextName: 'Lower Body A' })).toBe(
      'Up next · Tomorrow · Lower Body A',
    )
    expect(programNotice({ welcome: true, kept: true })).toMatch(/kept it and its history/)
  })

  it('never writes a fixed season length', () => {
    const program = programFrom({ now: NOW, state: { ...STATE, weeksPerPhase: 4, phase: 'SSP' }, calendar: WEEK })
    expect(JSON.stringify(program)).not.toMatch(/\b1[23]\s*weeks\b/i)
    expect(program.phaseLabel).toBe('Sharpen phase · Weeks 9–12')
  })
})

describe('weekScheduleFrom', () => {
  it('lays out the calendar week with rest days, done days, and today', () => {
    const week = weekScheduleFrom({ calendar: WEEK, anchor: NOW, today: NOW, weeksPerPhase: 4 })
    expect(week.title).toBe('Nov 22 – 28, 2026')
    expect(week.supporting).toBe('Week 4 of 4')
    expect(
      week.days.map((d) => (d.kind === 'session' ? `${d.day} ${d.date} ${d.status} ${d.meta}` : `${d.day} ${d.date} ${d.kind}`)),
    ).toEqual([
      'SUN 22 rest',
      'MON 23 done 35 min',
      'TUE 24 done 40 min',
      'WED 25 today 45 min · 5 exercises',
      'THU 26 rest',
      'FRI 27 scheduled 40 min',
      'SAT 28 scheduled 35 min',
    ])
  })

  it('makes only free days from today on into drop targets while moving', () => {
    const week = weekScheduleFrom({ calendar: WEEK, anchor: NOW, today: NOW, weeksPerPhase: 4, moving: true })
    expect(week.days.filter((d) => d.kind === 'drop').map((d) => (d.kind === 'drop' ? [d.dateISO, d.hint] : null))).toEqual([
      ['2026-11-26', 'Drop here to reschedule to Thu, Nov 26'],
    ])
    expect(week.days[0].kind).toBe('rest')
  })

  it('says so when the week has no sessions', () => {
    const week = weekScheduleFrom({ calendar: {}, anchor: new Date(2026, 10, 8), today: NOW, weeksPerPhase: 4 })
    expect(week.supporting).toBe('No sessions this week')
    expect(week.days.every((d) => d.kind === 'rest')).toBe(true)
  })
})

describe('monthScheduleFrom', () => {
  it('marks done dates, today, later sessions, and selects today', () => {
    const month = monthScheduleFrom({ calendar: WEEK, anchor: NOW, today: NOW, phase: 'GPP' })
    expect(month).toMatchObject({
      label: 'November 2026',
      monthShort: 'Nov',
      phaseLabel: 'Build phase',
      firstWeekday: 0,
      days: 30,
      today: 25,
      done: [23, 24],
      upcoming: { 27: 'Upper', 28: 'Power' },
      selected: { label: 'Wed, Nov 25 · Today', name: 'Lower Body Foundation', meta: '45 min · 5 exercises' },
    })
  })

  it("selects the month's first session in a later month, with no today", () => {
    const calendar: CalendarDataInput = {
      '2026-12-02': { workouts: [workout({ templateId: 'd2', name: 'Upper Push/Pull', phase: 'SPP' })] },
    }
    const month = monthScheduleFrom({ calendar, anchor: new Date(2026, 11, 1), today: NOW, phase: 'GPP' })
    expect(month.today).toBeNull()
    expect(month.firstWeekday).toBe(2)
    expect(month.phaseLabel).toBe('Train phase')
    expect(month.selected?.label).toBe('Wed, Dec 2')
  })

  it('selects an explicitly tapped past or future date in the month', () => {
    const past = monthScheduleFrom({ calendar: WEEK, anchor: NOW, today: NOW, phase: 'GPP', selectedDate: 23 })
    expect(past.selectedDate).toBe(23)
    expect(past.selected).toMatchObject({ label: 'Mon, Nov 23 · Done', name: 'Power & Conditioning' })

    const future = monthScheduleFrom({ calendar: WEEK, anchor: NOW, today: NOW, phase: 'GPP', selectedDate: 27 })
    expect(future.selectedDate).toBe(27)
    expect(future.selected).toMatchObject({ label: 'Fri, Nov 27', name: 'Upper Push/Pull' })
  })
})

describe('redesign regression fixes (Workstream 2)', () => {
  it('prefers scaledSets and scaledReps on Today lifts', () => {
    const lifts = liftLines([
      {
        exerciseId: 'squat',
        sets: 2,
        reps: '12-14',
        scaledSets: 6,
        scaledReps: '12',
        section: 'main',
        exercise: { name: 'Jump Squat' },
      },
    ])
    expect(lifts[0].prescription).toBe('6 × 12')
  })

  it('keeps saved exerciseOrder in todayPausedFrom even when the template includes warmups', () => {
    const paused = todayPausedFrom({
      now: NOW,
      state: STATE,
      session: {
        _id: 's1',
        templateId: 't1',
        status: 'in_progress',
        startedAt: NOW.getTime() - 600_000,
        exerciseOrder: [2, 1],
        exercises: [
          { completed: true, skipped: true },
          { completed: false },
          { completed: false },
        ],
      },
      workout: {
        _id: 't1',
        name: 'Lower Body',
        exercises: [
          { exerciseId: 'w1', sets: 1, reps: '30s', section: 'warmup', exercise: { name: 'Foam Roll' } },
          { exerciseId: 'e1', sets: 3, reps: '8', scaledSets: 4, scaledReps: '6', section: 'main', exercise: { name: 'Squat' } },
          { exerciseId: 'e2', sets: 3, reps: '10', scaledSets: 3, scaledReps: '12', section: 'main', exercise: { name: 'Lunge' } },
        ],
      },
    })
    expect(paused.lifts.map((l) => [l.name, l.prescription, l.status])).toEqual([
      ['Lunge', '3 × 12', 'next'],
      ['Squat', '4 × 6', 'later'],
    ])
  })

  it('keeps extra workouts on the same day and allows Move on all unlocked upcoming days', () => {
    const calendar: CalendarDataInput = {
      '2026-11-25': {
        workouts: [
          workout({ templateId: 'done-extra', name: 'Bonus Core', isCompleted: true }),
          workout({ templateId: 'today-main', name: 'Lower Body', isCompleted: false }),
        ],
      },
      '2026-11-27': {
        workouts: [workout({ templateId: 'fri', name: 'Upper Body', isCompleted: false, isLocked: false })],
      },
      '2026-11-28': {
        workouts: [workout({ templateId: 'sat', name: 'Locked Next Phase', isCompleted: false, isLocked: true })],
      },
    }
    const week = weekScheduleFrom({ calendar, anchor: NOW, today: NOW, weeksPerPhase: 4 })
    const sessions = week.days.filter((d) => d.kind === 'session')
    expect(sessions.map((s) => [s.name, s.status, s.canMove])).toEqual([
      ['Bonus Core', 'done', false],
      ['Lower Body', 'today', true],
      ['Upper Body', 'scheduled', true],
      ['Locked Next Phase', 'scheduled', false],
    ])
  })
})
