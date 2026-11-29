import {
  coachingCues,
  editedSet,
  executeData,
  executeQueueData,
  exerciseDetailData,
  finishData,
  formatLoad,
  isTimedReps,
  liftNote,
  liftRows,
  loggedSummary,
  plannedLoad,
  prescriptionWithLoad,
  quickLog,
  setEditData,
  shortDate,
  workoutDetailData,
  workoutReviewData,
  type PrescribedExercise,
} from '../workoutScreens'
import type { SetData } from '../workoutExecution'
import * as fixtures from '../../stories/workbench/fixtures/workout'

const open: SetData = { completed: false, skipped: false }
const logged = (reps: number, weight?: number, rpe?: number): SetData => ({
  completed: true,
  skipped: false,
  repsCompleted: reps,
  weight,
  rpe,
})

const squat: PrescribedExercise = {
  exerciseId: 'back_squat',
  sets: 3,
  reps: '8',
  restSeconds: 90,
  scaledSets: 4,
  scaledReps: '6',
  scaledRestSeconds: 120,
  tempo: '3-1-1-0',
  targetWeight: 135,
  percentOf1RM: 75,
  exercise: {
    name: 'Back Squat',
    tags: ['lower_body', 'bilateral', 'strength'],
    equipment: ['barbell', 'bodyweight'],
    instructions: '1. Brace your core\n2. Knees track over toes\n\n- Drive through mid-foot',
  },
}
const plank: PrescribedExercise = {
  exerciseId: 'plank',
  sets: 3,
  reps: '30s',
  isBodyweight: true,
  exercise: { name: 'Plank', equipment: ['bodyweight'] },
}
const lunge: PrescribedExercise = { exerciseId: 'lunge', sets: 1, reps: '10-12', percentOf1RM: 60, exercise: { name: 'Walking Lunge' } }

describe('prescriptions and loads', () => {
  it('reads the scaled prescription, with the load when there is one', () => {
    expect(prescriptionWithLoad(squat)).toBe('4 × 6 · 135 lb')
    expect(prescriptionWithLoad(plank)).toBe('3 × 30s')
  })

  it('names the load, bodyweight, the share of the max, or nothing known', () => {
    expect([squat, plank, lunge, { exerciseId: 'x', sets: 1, reps: '5' }].map(liftNote)).toEqual([
      '135 lb',
      'Bodyweight',
      '60% of 1RM',
      'Pick a load',
    ])
  })

  it('has no load for zero or nothing', () => {
    expect([formatLoad(135), formatLoad(0), formatLoad(undefined), formatLoad(null)]).toEqual(['135 lb', null, null, null])
  })

  it('tells a hold from a count', () => {
    expect(['30s', '45 sec', ' 60S '].map(isTimedReps)).toEqual([true, true, true])
    expect(['8', '10-12', 'AMRAP', '5+'].map(isTimedReps)).toEqual([false, false, false, false])
  })

  it('gives a repeated exercise its own row id', () => {
    expect(liftRows([squat, plank, squat]).map((row) => row.id)).toEqual(['back_squat', 'plank', 'back_squat-2'])
  })

  it('writes a short date by hand', () => {
    expect(shortDate(new Date(2026, 10, 25))).toBe('Wed, Nov 25')
  })
})

describe('workoutDetailData', () => {
  const base = { name: 'Lower Body Foundation', phaseWord: 'Build', exercises: [squat, plank], warmupSummary: null, primaryLabel: 'Start Workout' }

  it('builds the header, the equipment line and the lift rows', () => {
    const data = workoutDetailData({ ...base, week: 4, minutes: 45, warmupSummary: '~8 min · 3 phases · 9 exercises' })
    expect(data).toMatchObject({
      context: 'Build · Week 4',
      meta: '45 min · 2 exercises',
      // "bodyweight" is nothing to bring
      equipment: 'Barbell',
      warmup: { summary: '~8 min · 3 phases · 9 exercises' },
      notice: null,
    })
    expect(data.lifts).toEqual([
      { id: 'back_squat', name: 'Back Squat', prescription: '4 × 6', note: '135 lb' },
      { id: 'plank', name: 'Plank', prescription: '3 × 30s', note: 'Bodyweight' },
    ])
  })

  it('leaves out what it does not know', () => {
    const data = workoutDetailData({ ...base, exercises: [plank] })
    expect(data).toMatchObject({ context: 'Build', meta: '1 exercise', equipment: null, warmup: null })
  })

  it('never writes the season length or a price', () => {
    const text = JSON.stringify([fixtures.WORKOUT_DETAIL, fixtures.WORKOUT_DETAIL_LOCKED, fixtures.FINISH, fixtures.EXECUTE])
    expect(text).not.toMatch(/1[23]\s*weeks|\$35/)
  })
})

describe('loggedSummary', () => {
  it('lists the reps once at one load, with the hardest RPE', () => {
    expect(loggedSummary([logged(6, 135, 7), logged(6, 135), logged(6, 135, 8)], '6')).toBe('135 lb × 6, 6, 6 · RPE 8')
  })

  it('gives each set its own load when they differ', () => {
    expect(loggedSummary([logged(10, 45), logged(8, 50)], '8-10')).toBe('45 lb × 10, 50 lb × 8')
  })

  it('reads a hold in seconds and a bodyweight set with no load', () => {
    expect(loggedSummary([logged(30), logged(30)], '30s')).toBe('30s, 30s')
    expect(loggedSummary([logged(12)], '12')).toBe('12')
  })

  it('leaves skipped sets out, and says when nothing was logged', () => {
    expect(loggedSummary([logged(6, 135), { completed: false, skipped: true }], '6')).toBe('135 lb × 6')
    expect(loggedSummary([open, { completed: false, skipped: true }], '6')).toBe('Not logged')
  })
})

describe('workoutReviewData', () => {
  const review = workoutReviewData({
    name: 'Lower Body Foundation',
    completedAt: new Date(2026, 10, 25).getTime(),
    totalDurationSeconds: 45 * 60,
    exercises: [
      // Prescribed 3 in the template, 4 after scaling: all four were logged
      { exerciseId: 'back_squat', exerciseName: 'Back Squat', prescribedSets: 3, prescribedReps: '8', sets: [logged(6, 135), logged(6, 135), logged(6, 135), logged(6, 135)] },
      { exerciseId: 'plank', exerciseName: 'Plank', prescribedSets: 3, prescribedReps: '30s', sets: [logged(30), open, open] },
      { exerciseId: 'lunge', exerciseName: 'Walking Lunge', prescribedSets: 1, prescribedReps: '10-12' },
    ],
    preview: [squat, plank, lunge],
  })

  it('reads Done, Partial or Skipped from the sets actually logged', () => {
    expect(review.lifts.map((lift) => [lift.sets, lift.status])).toEqual([
      ['4/4 sets', 'Done'],
      ['1/3 sets', 'Partial'],
      ['0/1 sets', 'Skipped'],
    ])
  })

  it('heads the review with the date and the totals', () => {
    expect(review).toMatchObject({ context: 'Wed, Nov 25 · Done', meta: '45 min · 5 sets logged' })
    expect(review.preview.map((lift) => lift.prescription)).toEqual(['4 × 6', '3 × 30s', '1 × 10-12'])
  })
})

describe('exerciseDetailData', () => {
  it('builds one lift: summary, prescription, detail and cues', () => {
    expect(exerciseDetailData({ workoutName: 'Lower Body Foundation', exercise: squat, primaryLabel: 'Start Back Squat' })).toEqual({
      context: 'Lower Body Foundation',
      name: 'Back Squat',
      summary: 'Lower body, Bilateral · Barbell',
      demo: null,
      prescription: '4 × 6 @ 135 lb',
      prescriptionLabel: '4 sets of 6 reps at 135 lb',
      detail: 'Rest 2:00 · Tempo 3-1-1-0 · 75% of 1RM',
      cues: ['Brace your core', 'Knees track over toes', 'Drive through mid-foot'],
      primaryLabel: 'Start Back Squat',
    })
  })

  it('leaves out what a bodyweight hold does not have', () => {
    const data = exerciseDetailData({ workoutName: 'Core', exercise: plank, primaryLabel: null })
    expect(data).toMatchObject({ summary: null, prescription: '3 × 30s', prescriptionLabel: '3 sets of 30s', detail: null, cues: [] })
  })

  it('splits one paragraph of instructions into sentences, and caps the list', () => {
    expect(coachingCues('Brace first. Sit back! Stand tall.')).toEqual(['Brace first.', 'Sit back!', 'Stand tall.'])
    expect(coachingCues('a\nb\nc\nd\ne\nf\ng\nh')).toHaveLength(6)
    expect(coachingCues(undefined)).toEqual([])
  })
})

describe('plannedLoad and quickLog', () => {
  it('carries the last logged load forward, before the prescribed one', () => {
    expect(plannedLoad([logged(6, 135), logged(6, 140), open], 135)).toBe(140)
    expect(plannedLoad([open, open], 135)).toBe(135)
    expect(plannedLoad([logged(12), open], undefined)).toBeUndefined()
  })

  it('logs the next set at the prescribed reps and the planned load', () => {
    expect(quickLog([logged(6, 140), open, open, open], squat)).toEqual({
      setIndex: 1,
      data: { completed: true, skipped: false, repsCompleted: 6, weight: 140 },
    })
  })

  it('logs a set with no weight as no weight', () => {
    expect(quickLog([open, open, open], plank)?.data).toEqual({ completed: true, skipped: false, repsCompleted: 30, weight: undefined })
  })

  it('has nothing to log once every set is logged or skipped', () => {
    expect(quickLog([logged(6, 135), { completed: false, skipped: true }], squat)).toBeNull()
  })
})

describe('executeData', () => {
  const exercises = [squat, plank, lunge]

  it('shows the set in hand, the planned load on the sets to come, and what is next', () => {
    const data = executeData({ exercises, position: 0, sets: [logged(6, 140), open, open, open], phaseWord: 'Build', rest: null })
    expect(data).toMatchObject({
      liftName: 'Back Squat',
      position: '1 of 3 · Build',
      setLabel: 'Set 2 of 4',
      reps: { value: '6', label: 'reps' },
      load: { value: '140', unit: 'lb', label: 'load · tap to edit' },
      rest: null,
      next: { name: 'Plank', prescription: '3 × 30s' },
      primaryLabel: 'Log Set',
    })
    expect(data.sets).toEqual([
      { number: 1, reps: '6 reps', load: '140 lb', state: 'done' },
      { number: 2, reps: '6 reps', load: '140 lb', state: 'current' },
      { number: 3, reps: '6 reps', load: '140 lb', state: 'upcoming' },
      { number: 4, reps: '6 reps', load: '140 lb', state: 'upcoming' },
    ])
  })

  it('reads a bodyweight hold in seconds, and moves on once every set is logged', () => {
    const data = executeData({ exercises, position: 1, sets: [logged(30), logged(25), { completed: false, skipped: true }], rest: null })
    expect(data).toMatchObject({
      position: '2 of 3',
      setLabel: 'All 3 sets logged',
      reps: { value: '30', label: 'seconds' },
      load: { value: 'BW', unit: null, label: 'bodyweight · tap to add load' },
      primaryLabel: 'Next Exercise',
    })
    expect(data.sets.map((set) => [set.reps, set.load, set.state])).toEqual([
      ['30s', 'Bodyweight', 'done'],
      ['25s', 'Bodyweight', 'done'],
      ['30s', 'Bodyweight', 'skipped'],
    ])
  })

  it('finishes from the last lift, and shows a one-set lift with no load as a dash', () => {
    const data = executeData({ exercises, position: 2, sets: [open], rest: null })
    expect(data).toMatchObject({
      setLabel: 'Set 1 of 1',
      reps: { value: '10-12', label: 'reps' },
      load: { value: '—', unit: null, label: 'load · tap to add' },
      next: { name: 'Finish workout', prescription: null },
      primaryLabel: 'Log Set',
    })
    expect(executeData({ exercises, position: 2, sets: [logged(12)], rest: null })).toMatchObject({
      setLabel: 'Set logged',
      primaryLabel: 'Finish Workout',
    })
  })

  it('formats the rest for the card', () => {
    const data = executeData({
      exercises,
      position: 0,
      sets: [logged(6, 135), open, open, open],
      rest: { elapsedSeconds: 74, totalSeconds: 120, fraction: 74 / 120, done: false },
    })
    expect(data.rest).toEqual({ elapsed: '1:14', total: '2:00', fraction: 74 / 120 })
  })
})

describe('executeQueueData', () => {
  const exercises = [squat, plank, lunge]
  const completions = [
    { completed: true, sets: [logged(6, 135)] },
    { completed: false, sets: [logged(30), open, open] },
    undefined,
  ]

  it('marks what is done, what is in hand, and what is next', () => {
    const queue = executeQueueData({ exercises, position: 1, completions, hasWarmup: true })
    expect(queue.summary).toBe('1 of 3 done')
    expect(queue.entries).toEqual([
      { id: 'warmup', name: 'Warmup', meta: 'Done', state: 'done' },
      { id: 'back_squat', name: 'Back Squat', meta: 'Done', state: 'done' },
      { id: 'plank', name: 'Plank', meta: 'Current · Set 2 of 3 · 3 × 30s', state: 'current' },
      { id: 'lunge', name: 'Walking Lunge', meta: '1 × 10-12', state: 'upcoming' },
    ])
  })

  it('has no warm-up entry for a workout without one', () => {
    expect(executeQueueData({ exercises, position: 0, completions, hasWarmup: false }).entries).toHaveLength(3)
  })
})

describe('setEditData and editedSet', () => {
  it('opens an unlogged set at the prescribed reps and the load planned before it', () => {
    expect(setEditData({ exercise: squat, sets: [logged(6, 140), open, open, open], setIndex: 1 })).toEqual({
      title: 'Set 2 · Back Squat',
      reps: 6,
      load: 140,
      loadUnit: 'lb',
      rpe: 7,
      isLogged: false,
      isSkipped: false,
    })
  })

  it('opens a logged set at what was logged', () => {
    expect(setEditData({ exercise: squat, sets: [logged(5, 150, 9), open], setIndex: 0 })).toMatchObject({ reps: 5, load: 150, rpe: 9 })
  })

  it('opens a set with no weight at 0', () => {
    expect(setEditData({ exercise: plank, sets: [open], setIndex: 0 })).toMatchObject({ reps: 30, load: 0 })
  })

  it('saves the edit as a logged set, and a load of 0 as no load', () => {
    expect(editedSet(open, { reps: 7, load: 140, rpe: 8 })).toEqual({ completed: true, skipped: false, repsCompleted: 7, weight: 140, rpe: 8 })
    expect(editedSet({ completed: false, skipped: true }, { reps: 30, load: 0, rpe: null })).toEqual({
      completed: true,
      skipped: false,
      repsCompleted: 30,
      weight: undefined,
      rpe: undefined,
    })
  })
})

describe('finishData', () => {
  const exercises = [squat, plank]
  const now = new Date(2026, 10, 25)

  it('sums up a fully logged workout', () => {
    const data = finishData({
      workoutName: 'Lower Body Foundation',
      now,
      elapsedSeconds: 45 * 60 + 20,
      exercises,
      completions: [
        { exerciseId: 'back_squat', completed: true, skipped: false, sets: [logged(6, 135), logged(6, 145)] },
        { exerciseId: 'plank', completed: true, skipped: false, sets: [logged(30)] },
      ],
    })
    expect(data).toEqual({
      subtitle: 'Lower Body Foundation · Wed, Nov 25',
      stats: [
        { value: '45', label: 'min' },
        { value: '3', label: 'sets' },
        { value: '145 lb', label: 'top set' },
      ],
      message: 'Every planned set logged.',
      logged: [
        { id: 'back_squat', name: 'Back Squat', detail: '135 lb × 6, 145 lb × 6', done: true },
        { id: 'plank', name: 'Plank', detail: '30s', done: true },
      ],
    })
  })

  it('says what was left, and counts exercises when no load was logged', () => {
    const data = finishData({
      workoutName: 'Core',
      now,
      elapsedSeconds: 20,
      exercises,
      completions: [
        { exerciseId: 'back_squat', completed: false, skipped: false, sets: [open, open] },
        { exerciseId: 'plank', completed: true, skipped: false, sets: [logged(30)] },
      ],
    })
    expect(data.stats).toEqual([
      // Never "0 min"
      { value: '1', label: 'min' },
      { value: '1', label: 'set' },
      { value: '1/2', label: 'exercises' },
    ])
    expect(data.message).toBe('1 of 3 planned sets logged.')
    expect(data.logged[0]).toMatchObject({ detail: 'Not logged', done: false })
  })
})

// The worst-case story fixtures are built with these functions. Storybook's
// play functions assert this copy; they are checked here too, since the
// stories do not run under Jest.
describe('worst-case story fixtures', () => {
  it('holds the copy the worst-case stories assert', () => {
    expect(fixtures.EXECUTE_NO_WEIGHT).toMatchObject({ liftName: fixtures.LONGEST_NAME, setLabel: 'Set 1 of 3', load: { value: '—' } })
    expect(fixtures.EXECUTE_ONE_SET).toMatchObject({ setLabel: 'Set 1 of 1', load: { value: '225' }, next: { name: 'Copenhagen Plank' } })
    expect(fixtures.EXECUTE_PAUSED_SESSION.setLabel).toBe('Set 3 of 3')
    expect(fixtures.EXECUTE_PAUSED_SESSION.sets.map((set) => set.load)).toEqual(['45 lb', '50 lb', '50 lb'])
    expect(fixtures.EXECUTE_LAST_LIFT_DONE).toMatchObject({ setLabel: 'All 2 sets logged', primaryLabel: 'Finish Workout' })
    expect(fixtures.EXECUTE_QUEUE_WORST.summary).toBe('0 of 3 done')
    expect(fixtures.EXECUTE_QUEUE_WORST.entries[0].meta).toBe('Current · Set 3 of 3 · 3 × 8-10')
    expect(fixtures.SET_EDIT_NO_WEIGHT).toMatchObject({ load: 0, reps: 8 })
    expect(fixtures.WORKOUT_DETAIL_PAUSED.primaryLabel).toBe('Resume Workout')
    expect(fixtures.WORKOUT_DETAIL_LOCKED.primaryLabel).toBeNull()
    expect(fixtures.EXERCISE_DETAIL_WORST.prescription).toBe('3 × 8-10')
    expect(fixtures.FINISH_PARTIAL.message).toBe('4 of 6 planned sets logged.')
    expect(fixtures.FINISH_PARTIAL.stats[2]).toEqual({ value: '50 lb', label: 'top set' })
    expect(fixtures.WORKOUT_REVIEW_PARTIAL.lifts.map((lift) => lift.status)).toEqual(['Done', 'Skipped', 'Partial'])
  })
})
