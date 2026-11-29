/**
 * The data contract of the redesigned workout screens, and the pure functions
 * that build it from a session.
 *
 * Each screen in `components/screens/training/` takes one of these objects as
 * its `data` prop. The routes build them here from Convex results; the stories
 * build them by hand in `stories/workbench/fixtures/workout.ts`.
 */
import { nextSetIndex, parseReps, visibleEquipment } from './workout'
import { formatClock, sessionTotals, type ExerciseCompletion, type SetData } from './workoutExecution'
import type { RestReading } from './restTimer'

// ─────────────────────────────────────────────────────────────────────────────
// The contract
// ─────────────────────────────────────────────────────────────────────────────

/** One lift in a list: its name, "4 × 6", and the line under the name. */
export interface LiftRow {
  id: string
  name: string
  /** "4 × 6", or "3 × 30s". Tabular. */
  prescription: string
  /** "135 lb", "Bodyweight", "75% of 1RM". */
  note: string
}

export interface WorkoutNotice {
  text: string
  /** A text action under the notice, such as "Take assessment". */
  actionLabel?: string
}

export interface WorkoutDetailData {
  /** Right of Back: "Build · Week 4". */
  context: string
  name: string
  /** "45 min · 5 exercises". */
  meta: string
  /** "Barbell · Dumbbells · Bench", or null when nothing needs bringing. */
  equipment: string | null
  /** The warm-up row, or null when the workout has none. */
  warmup: { summary: string } | null
  lifts: LiftRow[]
  /** Why the workout can't start (a locked phase, a check-in that is due). */
  notice: WorkoutNotice | null
  /** "Start Workout" or "Resume Workout"; null when it can't be started. */
  primaryLabel: string | null
}

export interface ReviewLift {
  id: string
  name: string
  /** "135 lb × 6, 6, 6, 6 · RPE 7", or "Not logged". */
  logged: string
  /** "4/4 sets". */
  sets: string
  status: 'Done' | 'Partial' | 'Skipped'
}

export interface WorkoutReviewData {
  /** Right of Back: "Wed, Nov 25 · Done". */
  context: string
  name: string
  /** "45 min · 16 sets logged". */
  meta: string
  lifts: ReviewLift[]
  /** The Preview tab: the workout as prescribed. */
  preview: LiftRow[]
}

export interface ExerciseDetailData {
  /** Right of Back: the workout's name. */
  context: string
  name: string
  /** "Lower body · Barbell", or null. */
  summary: string | null
  /** The form demo card. Null until the app has demos. */
  demo: { caption: string; view: string } | null
  /** "4 × 6 @ 135 lb". */
  prescription: string
  /** Read aloud for the prescription. */
  prescriptionLabel: string
  /** "Rest 2:00 · Tempo 3-1-1-0 · 75% of 1RM", or null. */
  detail: string | null
  cues: string[]
  /** "Start Back Squat"; null when the workout can't be started. */
  primaryLabel: string | null
}

export type ExecuteSetState = 'done' | 'current' | 'upcoming' | 'skipped'

export interface ExecuteSetRow {
  /** 1-based. */
  number: number
  /** "6 reps", or "30s". */
  reps: string
  /** "135 lb", "Bodyweight", or "—" when no load is known. */
  load: string
  state: ExecuteSetState
}

export interface ExecuteData {
  liftName: string
  /** "1 of 5 · Build". */
  position: string
  /** "Set 2 of 4", or "All 4 sets logged". */
  setLabel: string
  reps: { value: string; label: string }
  load: { value: string; unit: string | null; label: string }
  sets: ExecuteSetRow[]
  /** Null when the athlete isn't resting. */
  rest: { elapsed: string; total: string; fraction: number } | null
  /** What follows this lift. On the last lift it reads "Finish workout". */
  next: { name: string; prescription: string | null } | null
  /** "Log Set", then "Next Exercise" or "Finish Workout" once every set is logged. */
  primaryLabel: string
}

export interface QueueEntry {
  id: string
  name: string
  meta: string
  state: 'done' | 'current' | 'upcoming'
}

export interface ExecuteQueueData {
  /** "1 of 5 done". */
  summary: string
  entries: QueueEntry[]
}

export interface SetEditData {
  /** "Set 2 · Back Squat". */
  title: string
  reps: number
  /** 0 when the set has no load. */
  load: number
  loadUnit: string
  /** 1 to 10, or null to leave the RPE row out. */
  rpe: number | null
  /** True when the set is currently logged as done. */
  isLogged?: boolean
  /** True when the set is currently marked skipped. */
  isSkipped?: boolean
}

export interface FinishData {
  /** "Lower Body Foundation · Wed, Nov 25". */
  subtitle: string
  stats: { value: string; label: string }[]
  message: string
  logged: { id: string; name: string; detail: string; done: boolean }[]
}

// ─────────────────────────────────────────────────────────────────────────────
// What the builders read
// ─────────────────────────────────────────────────────────────────────────────

/** A template exercise as the scaled Convex queries return it. */
export interface PrescribedExercise {
  exerciseId: string
  sets: number
  reps: string
  restSeconds?: number
  tempo?: string
  scaledSets?: number
  scaledReps?: string
  scaledRestSeconds?: number
  targetWeight?: number
  percentOf1RM?: number
  isBodyweight?: boolean
  exercise?: {
    name?: string
    instructions?: string
    equipment?: string[]
    tags?: string[]
  } | null
}

export const LOAD_UNIT = 'lb'
const NO_LOAD = '—'

const setsOf = (exercise: PrescribedExercise) => exercise.scaledSets ?? exercise.sets
const repsOf = (exercise: PrescribedExercise) => exercise.scaledReps ?? exercise.reps
const restOf = (exercise: PrescribedExercise) => exercise.scaledRestSeconds ?? exercise.restSeconds
const nameOf = (exercise: PrescribedExercise) => exercise.exercise?.name || 'Exercise'

/** "30s", "45 sec": a hold or a timed effort, counted in seconds. */
export function isTimedReps(reps: string): boolean {
  return /^\s*\d+\s*(s|sec|secs|seconds)\s*$/i.test(reps)
}

/** "135 lb", or null for no load. */
export function formatLoad(weight: number | null | undefined): string | null {
  return weight != null && weight > 0 ? `${weight} ${LOAD_UNIT}` : null
}

/** "4 × 6". */
export function prescriptionOf(exercise: PrescribedExercise): string {
  return `${setsOf(exercise)} × ${repsOf(exercise)}`
}

/** "4 × 6 · 135 lb", or "3 × 30s" with no load. */
export function prescriptionWithLoad(exercise: PrescribedExercise): string {
  const load = formatLoad(exercise.targetWeight)
  return load ? `${prescriptionOf(exercise)} · ${load}` : prescriptionOf(exercise)
}

/** The line under a lift's name: its load, "Bodyweight", or the share of the max to work at. */
export function liftNote(exercise: PrescribedExercise): string {
  const load = formatLoad(exercise.targetWeight)
  if (load) return load
  if (exercise.isBodyweight) return 'Bodyweight'
  if (exercise.percentOf1RM) return `${exercise.percentOf1RM}% of 1RM`
  return 'Pick a load'
}

/** "single_leg" → "Single leg". */
function words(slug: string): string {
  const text = slug.replace(/[_-]+/g, ' ').trim()
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** Unique ids for a list of lifts, even when a workout repeats an exercise. */
function liftIds(exercises: readonly PrescribedExercise[]): string[] {
  const seen = new Map<string, number>()
  return exercises.map((exercise) => {
    const id = String(exercise.exerciseId)
    const count = seen.get(id) ?? 0
    seen.set(id, count + 1)
    return count === 0 ? id : `${id}-${count + 1}`
  })
}

export function liftRows(exercises: readonly PrescribedExercise[]): LiftRow[] {
  const ids = liftIds(exercises)
  return exercises.map((exercise, index) => ({
    id: ids[index],
    name: nameOf(exercise),
    prescription: prescriptionOf(exercise),
    note: liftNote(exercise),
  }))
}

/** "Wed, Nov 25". Built by hand so it doesn't depend on the device's Intl data. */
export function shortDate(date: Date): string {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${days[date.getDay()]}, ${months[date.getMonth()]} ${date.getDate()}`
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

// ─────────────────────────────────────────────────────────────────────────────
// Workout detail, review, exercise detail
// ─────────────────────────────────────────────────────────────────────────────

export function workoutDetailData(input: {
  name: string
  /** "Build", "Train" or "Sharpen". */
  phaseWord: string
  week?: number
  minutes?: number
  /** Main exercises, in the athlete's order. */
  exercises: readonly PrescribedExercise[]
  /** "~8 min · 3 phases · 9 exercises", or null with no warm-up. */
  warmupSummary: string | null
  notice?: WorkoutNotice | null
  primaryLabel: string | null
}): WorkoutDetailData {
  const { exercises } = input
  const equipment = [
    ...new Set(exercises.flatMap((exercise) => visibleEquipment(exercise.exercise?.equipment)).map(words)),
  ]
  const meta = [
    input.minutes && input.minutes > 0 ? `${input.minutes} min` : null,
    exercises.length > 0 ? plural(exercises.length, 'exercise', 'exercises') : null,
  ].filter(Boolean)

  return {
    context: input.week ? `${input.phaseWord} · Week ${input.week}` : input.phaseWord,
    name: input.name,
    meta: meta.join(' · '),
    equipment: equipment.length > 0 ? equipment.join(' · ') : null,
    warmup: input.warmupSummary ? { summary: input.warmupSummary } : null,
    lifts: liftRows(exercises),
    notice: input.notice ?? null,
    primaryLabel: input.primaryLabel,
  }
}

/**
 * What was logged for one exercise, in one line: "135 lb × 6, 6, 6, 6 · RPE 7".
 * Sets at different loads are listed each with its own; skipped sets are left out.
 */
export function loggedSummary(sets: readonly SetData[], prescribedReps: string): string {
  const done = sets.filter((set) => set.completed && !set.skipped)
  if (done.length === 0) return 'Not logged'

  const timed = isTimedReps(prescribedReps)
  const count = (set: SetData) => {
    if (timed) return `${set.repsCompleted ?? set.durationSeconds ?? parseReps(prescribedReps)}s`
    return String(set.repsCompleted ?? parseReps(prescribedReps))
  }

  const loads = done.map((set) => formatLoad(set.weight))
  const oneLoad = loads.every((load) => load === loads[0])
  const line = oneLoad
    ? `${loads[0] ? `${loads[0]} × ` : ''}${done.map(count).join(', ')}`
    : done.map((set, index) => (loads[index] ? `${loads[index]} × ${count(set)}` : count(set))).join(', ')

  const rpe = Math.max(0, ...done.map((set) => set.rpe ?? 0))
  return rpe > 0 ? `${line} · RPE ${rpe}` : line
}

export interface CompletedExercise {
  exerciseId: string
  exerciseName: string
  prescribedSets: number
  prescribedReps: string
  sets?: readonly SetData[]
}

export function workoutReviewData(input: {
  name: string
  completedAt?: number
  totalDurationSeconds?: number
  /** The completed session's main exercises, as logged. */
  exercises: readonly CompletedExercise[]
  /** The workout as prescribed, for the Preview tab. */
  preview: readonly PrescribedExercise[]
}): WorkoutReviewData {
  const lifts = input.exercises.map((exercise, index): ReviewLift => {
    const sets = exercise.sets ?? []
    const done = sets.filter((set) => set.completed && !set.skipped).length
    const planned = Math.max(exercise.prescribedSets, sets.length)
    return {
      id: `${exercise.exerciseId}-${index}`,
      name: exercise.exerciseName,
      logged: loggedSummary(sets, exercise.prescribedReps),
      sets: `${done}/${planned} sets`,
      status: done === 0 ? 'Skipped' : done >= planned ? 'Done' : 'Partial',
    }
  })
  const setsLogged = input.exercises.reduce(
    (total, exercise) => total + (exercise.sets ?? []).filter((set) => set.completed && !set.skipped).length,
    0,
  )
  const minutes = Math.round((input.totalDurationSeconds ?? 0) / 60)
  const meta = [minutes > 0 ? `${minutes} min` : null, `${plural(setsLogged, 'set', 'sets')} logged`].filter(Boolean)

  return {
    context: input.completedAt ? `${shortDate(new Date(input.completedAt))} · Done` : 'Done',
    name: input.name,
    meta: meta.join(' · '),
    lifts,
    preview: liftRows(input.preview),
  }
}

/** Instructions as short lines: one per line of the text, or one per sentence. */
export function coachingCues(instructions: string | undefined, limit = 6): string[] {
  if (!instructions) return []
  const lines = (instructions.includes('\n') ? instructions.split(/\n+/) : instructions.split(/(?<=[.!?])\s+/))
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').replace(/\*\*/g, '').trim())
    .filter(Boolean)
  return lines.slice(0, limit)
}

export function exerciseDetailData(input: {
  workoutName: string
  exercise: PrescribedExercise
  primaryLabel: string | null
}): ExerciseDetailData {
  const { exercise } = input
  const load = formatLoad(exercise.targetWeight)
  const sets = setsOf(exercise)
  const reps = repsOf(exercise)
  const rest = restOf(exercise)
  const tags = (exercise.exercise?.tags ?? []).slice(0, 2).map(words)
  const equipment = visibleEquipment(exercise.exercise?.equipment).map(words)
  const summary = [tags.join(', '), equipment.join(', ')].filter(Boolean).join(' · ')
  const detail = [
    rest && rest > 0 ? `Rest ${formatClock(rest)}` : null,
    exercise.tempo ? `Tempo ${exercise.tempo}` : null,
    exercise.percentOf1RM ? `${exercise.percentOf1RM}% of 1RM` : null,
  ].filter(Boolean)
  const timed = isTimedReps(reps)

  return {
    context: input.workoutName,
    name: nameOf(exercise),
    summary: summary || null,
    demo: null,
    prescription: load ? `${prescriptionOf(exercise)} @ ${load}` : prescriptionOf(exercise),
    prescriptionLabel: `${plural(sets, 'set', 'sets')} of ${timed ? reps : `${reps} reps`}${load ? ` at ${load}` : ''}`,
    detail: detail.length > 0 ? detail.join(' · ') : null,
    cues: coachingCues(exercise.exercise?.instructions),
    primaryLabel: input.primaryLabel,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Execute, queue, set edit, finish
// ─────────────────────────────────────────────────────────────────────────────

/**
 * The load a set that isn't logged yet will be logged at: the last load the
 * athlete logged for this exercise, or the prescribed one. Undefined when
 * neither is known.
 */
export function plannedLoad(sets: readonly SetData[], targetWeight: number | undefined): number | undefined {
  for (let index = sets.length - 1; index >= 0; index--) {
    const set = sets[index]
    if (set.completed && !set.skipped && set.weight != null && set.weight > 0) return set.weight
  }
  return targetWeight != null && targetWeight > 0 ? targetWeight : undefined
}

/** What Log Set writes for the next set: the prescribed reps at the planned load. */
export function quickLog(sets: readonly SetData[], exercise: PrescribedExercise): { setIndex: number; data: SetData } | null {
  const setIndex = nextSetIndex(sets)
  if (setIndex === -1) return null
  const reps = repsOf(exercise)
  return {
    setIndex,
    data: {
      ...sets[setIndex],
      // A hold's seconds are logged as its count, as they always have been
      repsCompleted: parseReps(reps),
      weight: plannedLoad(sets, exercise.targetWeight),
      completed: true,
      skipped: false,
    },
  }
}

function setLabelOf(sets: readonly SetData[]): string {
  const current = nextSetIndex(sets)
  if (current !== -1) return `Set ${current + 1} of ${sets.length}`
  return sets.length === 1 ? 'Set logged' : `All ${sets.length} sets logged`
}

export function executeData(input: {
  /** Main exercises, in the athlete's order. */
  exercises: readonly PrescribedExercise[]
  position: number
  /** The set log of the exercise in hand. */
  sets: readonly SetData[]
  /** "Build", "Train" or "Sharpen"; left out when unknown. */
  phaseWord?: string | null
  rest: RestReading | null
}): ExecuteData {
  const { exercises, position, sets } = input
  const exercise = exercises[position]
  const reps = repsOf(exercise)
  const timed = isTimedReps(reps)
  const current = nextSetIndex(sets)
  const planned = plannedLoad(sets, exercise.targetWeight)
  const noLoad = exercise.isBodyweight ? 'Bodyweight' : NO_LOAD
  const isLast = position === exercises.length - 1
  const nextExercise = exercises[position + 1]

  const rows = sets.map((set, index): ExecuteSetRow => {
    const done = set.completed && !set.skipped
    const count = timed
      ? `${(done ? set.repsCompleted ?? set.durationSeconds : undefined) ?? parseReps(reps)}s`
      : `${done && set.repsCompleted != null ? set.repsCompleted : reps} reps`
    return {
      number: index + 1,
      reps: count,
      load: (done ? formatLoad(set.weight) : formatLoad(planned)) ?? noLoad,
      state: done ? 'done' : set.skipped ? 'skipped' : index === current ? 'current' : 'upcoming',
    }
  })

  return {
    liftName: nameOf(exercise),
    position: `${position + 1} of ${exercises.length}${input.phaseWord ? ` · ${input.phaseWord}` : ''}`,
    setLabel: setLabelOf(sets),
    reps: timed ? { value: String(parseReps(reps)), label: 'seconds' } : { value: reps, label: 'reps' },
    load: planned
      ? { value: String(planned), unit: LOAD_UNIT, label: 'load · tap to edit' }
      : exercise.isBodyweight
        ? { value: 'BW', unit: null, label: 'bodyweight · tap to add load' }
        : { value: NO_LOAD, unit: null, label: 'load · tap to add' },
    sets: rows,
    rest: input.rest
      ? {
          elapsed: formatClock(input.rest.elapsedSeconds),
          total: formatClock(input.rest.totalSeconds),
          fraction: input.rest.fraction,
        }
      : null,
    next: nextExercise
      ? { name: nameOf(nextExercise), prescription: prescriptionWithLoad(nextExercise) }
      : { name: 'Finish workout', prescription: null },
    primaryLabel: current !== -1 ? 'Log Set' : isLast ? 'Finish Workout' : 'Next Exercise',
  }
}

export const WARMUP_QUEUE_ID = 'warmup'

export function executeQueueData(input: {
  /** Main exercises, in the athlete's order. */
  exercises: readonly PrescribedExercise[]
  position: number
  /** The set log of each exercise, by position in the athlete's order. */
  completions: readonly (Pick<ExerciseCompletion, 'completed' | 'sets'> | undefined)[]
  /** The workout began with a warm-up, which is behind the athlete by now. */
  hasWarmup: boolean
}): ExecuteQueueData {
  const { exercises, position, completions } = input
  const ids = liftIds(exercises)
  const entries: QueueEntry[] = exercises.map((exercise, index) => {
    const completion = completions[index]
    if (index === position) {
      return {
        id: ids[index],
        name: nameOf(exercise),
        meta: `Current · ${setLabelOf(completion?.sets ?? [])} · ${prescriptionOf(exercise)}`,
        state: 'current',
      }
    }
    return completion?.completed
      ? { id: ids[index], name: nameOf(exercise), meta: 'Done', state: 'done' }
      : { id: ids[index], name: nameOf(exercise), meta: prescriptionWithLoad(exercise), state: 'upcoming' }
  })
  const done = completions.filter((completion) => completion?.completed).length

  return {
    summary: `${done} of ${exercises.length} done`,
    entries: input.hasWarmup
      ? [{ id: WARMUP_QUEUE_ID, name: 'Warmup', meta: 'Done', state: 'done' }, ...entries]
      : entries,
  }
}

export function setEditData(input: {
  exercise: PrescribedExercise
  sets: readonly SetData[]
  setIndex: number
}): SetEditData {
  const { exercise, sets, setIndex } = input
  const set = sets[setIndex]
  const reps = repsOf(exercise)
  const logged = Boolean(set?.completed && !set.skipped)
  const skipped = Boolean(set?.skipped)
  return {
    title: `Set ${setIndex + 1} · ${nameOf(exercise)}`,
    reps: (logged ? set?.repsCompleted ?? set?.durationSeconds : undefined) ?? parseReps(reps),
    load: (logged ? set?.weight : plannedLoad(sets.slice(0, setIndex), exercise.targetWeight)) ?? 0,
    loadUnit: LOAD_UNIT,
    rpe: set?.rpe ?? 7,
    isLogged: logged,
    isSkipped: skipped,
  }
}

/** What Save in Set edit writes. A load of 0 is no load. */
export function editedSet(
  previous: SetData | undefined,
  edit: { reps: number; load: number; rpe: number | null },
): SetData {
  return {
    ...previous,
    repsCompleted: edit.reps,
    weight: edit.load > 0 ? edit.load : undefined,
    rpe: edit.rpe ?? undefined,
    completed: true,
    skipped: false,
  }
}

/** Clear a previously logged or skipped set back to unlogged. */
export function unloggedSet(previous: SetData | undefined): SetData {
  return {
    ...previous,
    completed: false,
    skipped: false,
  }
}

/** Mark a set as skipped without logging reps or load. */
export function skippedSet(previous: SetData | undefined): SetData {
  return {
    ...previous,
    completed: false,
    skipped: true,
  }
}

export function finishData(input: {
  workoutName: string
  now: Date
  elapsedSeconds: number
  /** Main exercises, in the athlete's order. */
  exercises: readonly PrescribedExercise[]
  /** The set log of each exercise, by position in the athlete's order. */
  completions: readonly (ExerciseCompletion | undefined)[]
}): FinishData {
  const { exercises } = input
  const completions = input.completions.filter((completion): completion is ExerciseCompletion => completion != null)
  const { setsLogged } = sessionTotals(completions)
  const planned = completions.reduce((total, completion) => total + completion.sets.length, 0)
  const topSet = Math.max(
    0,
    ...completions.flatMap((completion) =>
      completion.sets.filter((set) => set.completed && !set.skipped).map((set) => set.weight ?? 0),
    ),
  )
  const ids = liftIds(exercises)
  const logged = exercises.map((exercise, index) => {
    const completion = input.completions[index]
    const sets = completion?.sets ?? []
    return {
      id: ids[index],
      name: nameOf(exercise),
      detail: loggedSummary(sets, repsOf(exercise)),
      done: sets.some((set) => set.completed && !set.skipped),
    }
  })
  // Count matches the logged checkmarks so stat card and Logged list always agree.
  const exercisesLogged = logged.filter((lift) => lift.done).length

  return {
    subtitle: `${input.workoutName} · ${shortDate(input.now)}`,
    stats: [
      { value: String(Math.max(1, Math.round(input.elapsedSeconds / 60))), label: 'min' },
      { value: String(setsLogged), label: setsLogged === 1 ? 'set' : 'sets' },
      topSet > 0
        ? { value: `${topSet} ${LOAD_UNIT}`, label: 'top set' }
        : { value: `${exercisesLogged}/${exercises.length}`, label: 'exercises' },
    ],
    message:
      planned > 0 && setsLogged >= planned
        ? 'Every planned set logged.'
        : `${setsLogged} of ${plural(planned, 'planned set', 'planned sets')} logged.`,
    logged,
  }
}
