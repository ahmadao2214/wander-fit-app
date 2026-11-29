import React, { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-native-web-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import {
  ExecutePauseScreen,
  ExecuteQueueScreen,
  ExecuteScreen,
  ExerciseDetailScreen,
  FinishStripScreen,
  ProgramMonthScreen,
  ProgramScreen,
  ProgramWeekScheduleScreen,
  SetEditScreen,
  TodayPausedScreen,
  TodayScreen,
  WorkoutDetailScreen,
  WorkoutReviewScreen,
} from '../../components/screens/training'
import { resolveSportSlug, sportTheme, type Scheme, type SportSlug } from '../../lib/sportTokens'
import { figmaDesign } from './frame/design'
import * as workout from './fixtures/workout'
import { useFrame } from './frame/StoryFrame'

function hexToRgbString(hex: string): string {
  const raw = hex.startsWith('#') ? hex.slice(1) : hex
  const r = Number.parseInt(raw.slice(0, 2), 16)
  const g = Number.parseInt(raw.slice(2, 4), 16)
  const b = Number.parseInt(raw.slice(4, 6), 16)
  return `rgb(${r}, ${g}, ${b})`
}

function assertNoForbiddenCopy(root: HTMLElement) {
  const text = root.textContent ?? ''
  expect(text).not.toMatch(/\b1[23]\s*weeks\b/i)
  expect(text).not.toMatch(/\$35\b/)
  expect(text).not.toMatch(/\b[GS]PP\b/)
  expect(text).not.toMatch(/\bSSP\b/)
}

function assertNeutralPrimaryCta(cta: HTMLElement, sport: SportSlug, scheme: Scheme) {
  const theme = sportTheme(sport, scheme)
  const bg = window.getComputedStyle(cta).backgroundColor
  expect(bg).toBe(hexToRgbString(theme.button.hex))
  expect(bg).not.toBe(hexToRgbString(theme.marker.hex))
  expect(bg).not.toBe('rgb(37, 99, 235)')
}

function resolveGlobals(globals: Record<string, unknown>): { sport: SportSlug; scheme: Scheme } {
  const sport = resolveSportSlug(typeof globals.sport === 'string' ? globals.sport : 'basketball')
  const scheme: Scheme = globals.scheme === 'whiteboard' ? 'whiteboard' : 'chalkboard'
  return { sport, scheme }
}

/** Every listed string is on screen. */
function assertCopy(root: HTMLElement, copy: readonly string[]) {
  const text = root.textContent ?? ''
  const missing = copy.filter((line) => !text.includes(line))
  expect(missing).toEqual([])
}

/** An instrument screen draws no board. */
function assertNoBoard(root: HTMLElement) {
  expect(root.querySelector('[data-testid$="-board"]')).toBeNull()
  expect(root.querySelector('[data-testid$="-strip"]')).toBeNull()
}

/** The screen's ground is the given colour. */
function assertGround(el: HTMLElement, hex: string) {
  expect(window.getComputedStyle(el).backgroundColor).toBe(hexToRgbString(hex))
}

const FIVE_LIFTS = ['Back Squat', 'Trap Bar Deadlift', 'Walking Lunge', 'Plank'] as const

function TodayStory() {
  const { sport, scheme } = useFrame()
  return <TodayScreen sport={sport} scheme={scheme} />
}
function TodayPausedStory() {
  const { sport, scheme } = useFrame()
  return <TodayPausedScreen sport={sport} scheme={scheme} />
}
function ProgramStory() {
  const { sport, scheme } = useFrame()
  return <ProgramScreen sport={sport} scheme={scheme} />
}
function WeekScheduleStory() {
  const { sport, scheme } = useFrame()
  return <ProgramWeekScheduleScreen sport={sport} scheme={scheme} />
}
function MonthStory() {
  const { sport, scheme } = useFrame()
  return <ProgramMonthScreen sport={sport} scheme={scheme} />
}
function WorkoutDetailStory() {
  const { sport, scheme } = useFrame()
  return <WorkoutDetailScreen sport={sport} scheme={scheme} data={workout.WORKOUT_DETAIL} reorderable />
}
function WorkoutReviewStory() {
  const { sport, scheme } = useFrame()
  return <WorkoutReviewScreen sport={sport} scheme={scheme} data={workout.WORKOUT_REVIEW} onDoAgain={() => {}} />
}
function ExerciseDetailStory() {
  const { sport, scheme } = useFrame()
  return <ExerciseDetailScreen sport={sport} scheme={scheme} data={workout.EXERCISE_DETAIL} />
}
function ExecuteStory() {
  const { sport, scheme } = useFrame()
  return <ExecuteScreen sport={sport} scheme={scheme} data={workout.EXECUTE} />
}
function ExecuteQueueStory() {
  const { sport, scheme } = useFrame()
  return <ExecuteQueueScreen sport={sport} scheme={scheme} execute={workout.EXECUTE} data={workout.EXECUTE_QUEUE} reorderable />
}
function ExecutePauseStory() {
  const { sport, scheme } = useFrame()
  return <ExecutePauseScreen sport={sport} scheme={scheme} execute={workout.EXECUTE} />
}
function SetEditStory() {
  const { sport, scheme } = useFrame()
  const [open, setOpen] = useState(true)
  return (
    <SetEditScreen
      sport={sport}
      scheme={scheme}
      execute={workout.EXECUTE}
      data={workout.SET_EDIT}
      open={open}
      onOpenChange={setOpen}
    />
  )
}
function FinishStripStory() {
  const { sport, scheme } = useFrame()
  return <FinishStripScreen sport={sport} scheme={scheme} data={workout.FINISH} />
}

const meta = {
  title: 'Page 02 · Core/Training Loop',
  component: TodayStory,
  parameters: figmaDesign('72:7264'),
} satisfies Meta<typeof TodayStory>

export default meta
type Story = StoryObj<typeof meta>

export const Today: Story = {
  parameters: figmaDesign('61:3267'),
  render: () => <TodayStory />,
  play: async ({ canvasElement, globals }) => {
    const canvas = within(canvasElement)
    const { sport, scheme } = resolveGlobals(globals)
    const theme = sportTheme(sport, scheme)
    assertCopy(canvasElement, [
      'Today',
      'Wednesday, Nov 25',
      'Build 1/3',
      '8 wks',
      'Lower Body Foundation',
      'Start Workout',
      'Upper Push/Pull',
    ])
    await expect(canvas.getByTestId('today-scorebug-week-value')).toHaveTextContent('4')
    await expect(canvas.getByTestId('today-minutes')).toHaveTextContent('45')
    await expect(canvas.getByTestId('today-exercises')).toHaveTextContent('5')
    assertNoForbiddenCopy(canvasElement)
    assertNoBoard(canvasElement)
    assertGround(canvas.getByTestId('today'), theme.instrumentBackground.hex)
    assertNeutralPrimaryCta(canvas.getByTestId('today-primary'), sport, scheme)
    await expect(canvas.getByTestId('tab-today')).toHaveAttribute('aria-selected', 'true')
  },
}

export const TodayPaused: Story = {
  parameters: figmaDesign('45:1812'),
  render: () => <TodayPausedStory />,
  play: async ({ canvasElement, globals }) => {
    const canvas = within(canvasElement)
    const { sport, scheme } = resolveGlobals(globals)
    assertCopy(canvasElement, [
      'In progress · Paused',
      'Lower Body Foundation',
      '2 of 5 exercises · 18 min elapsed',
      'Single-Leg Romanian Deadlift',
      'Resume Workout',
      'Discard workout',
      "Today's session",
    ])
    assertNoForbiddenCopy(canvasElement)
    assertNoBoard(canvasElement)
    assertNeutralPrimaryCta(canvas.getByTestId('today-paused-primary'), sport, scheme)
    // The second action is text: no fill, no stroke.
    const discard = canvas.getByTestId('today-paused-discard')
    expect(window.getComputedStyle(discard).backgroundColor).toBe('rgba(0, 0, 0, 0)')
    expect(window.getComputedStyle(discard).borderTopWidth).toBe('0px')
    expect(canvas.getAllByRole('button', { name: /Resume Workout/ })).toHaveLength(1)
  },
}

export const Program: Story = {
  parameters: figmaDesign('45:1927'),
  render: () => <ProgramStory />,
  play: async ({ canvasElement, globals }) => {
    const canvas = within(canvasElement)
    const { sport, scheme } = resolveGlobals(globals)
    const theme = sportTheme(sport, scheme)
    assertCopy(canvasElement, [
      'Program',
      'Week 1',
      'Week 2',
      'Week 3',
      'Week 4',
      'Current · 5 sessions',
      'View week schedule',
      'Build 1/3',
      '8 wks',
    ])
    expect(canvasElement.textContent?.match(/Done/g)).toHaveLength(3)
    assertNoForbiddenCopy(canvasElement)
    assertGround(canvas.getByTestId('program'), theme.boardSurface.hex)
    await expect(canvas.getByTestId('program-board')).toBeVisible()
    await expect(canvas.getByTestId('program-scorebug-week-value')).toHaveTextContent('4')
    // Board screen: the one action is text; no filled button on the play.
    expect(canvas.queryByTestId('program-primary')).toBeNull()
    await expect(canvas.getByTestId('tab-program')).toHaveAttribute('aria-selected', 'true')
  },
}

export const ProgramWeekSchedule: Story = {
  parameters: figmaDesign('63:1458'),
  render: () => <WeekScheduleStory />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    assertCopy(canvasElement, [
      'Week',
      'Month',
      'Nov 22 – 28, 2026',
      'Week 4 of 4',
      'Hold and drag a workout to move it, or tap Move.',
      'SUN',
      'Rest',
      'Power & Conditioning',
      '35 min',
      'Upper Push/Pull',
      '40 min',
      'Lower Body Foundation',
      '45 min · 5 exercises',
      'Today',
      'Drop here to reschedule to Thu, Nov 26',
      'Move',
    ])
    for (const date of [22, 23, 24, 25, 26, 27, 28]) {
      await expect(canvas.getByTestId(`program-week-day-${date}`)).toBeVisible()
    }
    await expect(canvas.getByTestId('program-week-day-23-done')).toHaveTextContent('Done')
    await expect(canvas.getByTestId('program-week-day-24-done')).toHaveTextContent('Done')
    await expect(canvas.getByTestId('program-week-view-week')).toHaveAttribute('aria-checked', 'true')
    assertNoForbiddenCopy(canvasElement)
    assertNoBoard(canvasElement)
    expect(canvas.queryAllByRole('button').filter((b) => window.getComputedStyle(b).backgroundColor !== 'rgba(0, 0, 0, 0)')).toEqual([])
  },
}

export const ProgramMonthView: Story = {
  parameters: figmaDesign('63:1615'),
  render: () => <MonthStory />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    assertCopy(canvasElement, ['November 2026', 'Build phase', 'Week', 'Month', 'Lower Body Foundation', 'Reschedule'])
    const letters = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
    for (const [index, letter] of letters.entries()) {
      await expect(canvas.getByTestId(`program-month-weekday-${index}`)).toHaveTextContent(letter)
    }
    for (let date = 1; date <= 30; date++) {
      await expect(canvas.getByTestId(`program-month-date-${date}`)).toHaveTextContent(String(date))
    }
    await expect(canvas.getByTestId('program-month-view-month')).toHaveAttribute('aria-checked', 'true')
    assertNoForbiddenCopy(canvasElement)
    assertNoBoard(canvasElement)
  },
}

export const WorkoutDetail: Story = {
  parameters: figmaDesign('61:3095'),
  render: () => <WorkoutDetailStory />,
  play: async ({ canvasElement, globals }) => {
    const canvas = within(canvasElement)
    const { sport, scheme } = resolveGlobals(globals)
    assertCopy(canvasElement, [
      'Lower Body Foundation',
      'Build · Week 4 of 4',
      ...FIVE_LIFTS,
      'Single-Leg Romanian Deadlift',
      '4 × 6',
      '3 × 5',
      '3 × 8',
      '3 × 10',
      '3 × 30s',
      '135 lb',
      '185 lb',
      '30 lb',
      '25 lb',
      'Start Workout',
    ])
    assertNoForbiddenCopy(canvasElement)
    assertNoBoard(canvasElement)
    assertNeutralPrimaryCta(canvas.getByTestId('workout-detail-primary'), sport, scheme)
  },
}

export const WorkoutDetailCompletedReview: Story = {
  parameters: figmaDesign('64:1843'),
  render: () => <WorkoutReviewStory />,
  play: async ({ canvasElement, globals }) => {
    const canvas = within(canvasElement)
    const { sport, scheme } = resolveGlobals(globals)
    const theme = sportTheme(sport, scheme)
    const words = scheme === 'chalkboard' ? theme.chalk.hex : theme.ink.hex
    assertCopy(canvasElement, [
      'Lower Body Foundation',
      'Wed, Nov 25 · Done',
      '45 min · 16 sets logged',
      'Review',
      'Preview',
      'Back Squat',
      'Single-Leg RDL',
      '135 lb × 6, 6, 6, 6 · RPE 7',
      '4/4 sets',
      'Do workout again',
    ])
    for (const id of ['back-squat', 'trap-bar-deadlift', 'single-leg-rdl', 'walking-lunge', 'plank']) {
      const status = canvas.getByTestId(`workout-review-lift-${id}-status`)
      await expect(status).toHaveTextContent('Done')
      // Done is a word in the words colour, never a green chip.
      expect(window.getComputedStyle(status).color).toBe(hexToRgbString(words))
      expect(window.getComputedStyle(status).backgroundColor).toBe('rgba(0, 0, 0, 0)')
    }
    assertNoForbiddenCopy(canvasElement)
    assertNoBoard(canvasElement)
    // Figma uses a text action only here; no filled button.
    const buttonFace = hexToRgbString(theme.button.hex)
    expect(canvas.queryAllByRole('button').filter((b) => window.getComputedStyle(b).backgroundColor === buttonFace)).toEqual([])
    expect(window.getComputedStyle(canvas.getByTestId('workout-review-again')).backgroundColor).toBe('rgba(0, 0, 0, 0)')
  },
}

export const ExerciseDetail: Story = {
  parameters: figmaDesign('46:1297'),
  render: () => <ExerciseDetailStory />,
  play: async ({ canvasElement, globals }) => {
    const canvas = within(canvasElement)
    const { sport, scheme } = resolveGlobals(globals)
    assertCopy(canvasElement, ['Back Squat', 'Prescription', 'Coaching cues', 'Start Back Squat'])
    await expect(canvas.getByTestId('exercise-detail-prescription-value')).toHaveTextContent('4 × 6 @ 135 lb')
    assertNoForbiddenCopy(canvasElement)
    assertNoBoard(canvasElement)
    assertNeutralPrimaryCta(canvas.getByTestId('exercise-detail-primary'), sport, scheme)
  },
}

export const Execute: Story = {
  parameters: figmaDesign('46:1353'),
  render: () => <ExecuteStory />,
  play: async ({ canvasElement, globals }) => {
    const canvas = within(canvasElement)
    const { sport, scheme } = resolveGlobals(globals)
    const theme = sportTheme(sport, scheme)
    assertCopy(canvasElement, ['Back Squat', 'Set 2 of 4', 'reps', 'lb', 'Log Set', 'Trap Bar Deadlift'])
    await expect(canvas.getByTestId('execute-reps-value')).toHaveTextContent('6')
    await expect(canvas.getByTestId('execute-load-value')).toHaveTextContent('135')
    assertNoForbiddenCopy(canvasElement)
    assertNoBoard(canvasElement)
    assertGround(canvas.getByTestId('execute'), theme.instrumentBackground.hex)
    assertNeutralPrimaryCta(canvas.getByTestId('execute-primary'), sport, scheme)
    expect(canvas.queryAllByRole('img')).toEqual([])
  },
}

export const ExecuteExerciseQueueDrawer: Story = {
  parameters: figmaDesign('61:3153'),
  render: () => <ExecuteQueueStory />,
  play: async ({ canvasElement, globals }) => {
    const canvas = within(canvasElement)
    const { sport, scheme } = resolveGlobals(globals)
    const drawer = canvas.getByRole('dialog', { name: 'Workout queue' })
    await expect(drawer).toBeVisible()
    assertCopy(drawer, [
      'Workout queue',
      '1 of 5 done',
      'Warmup',
      'Back Squat',
      'Current · Set 2 of 4 · 4 × 6',
      'Trap Bar Deadlift',
      '3 × 5 · 185 lb',
      'Single-Leg RDL',
      'Walking Lunge',
      'Plank',
      'Close',
    ])
    assertNoForbiddenCopy(canvasElement)
    assertNoBoard(canvasElement)
    // The drawer holds no filled button; Log Set beneath stays the neutral face.
    assertNeutralPrimaryCta(canvas.getByTestId('execute-queue-primary'), sport, scheme)
  },
}

export const ExecutePauseAndExitDialog: Story = {
  parameters: figmaDesign('61:3210'),
  render: () => <ExecutePauseStory />,
  play: async ({ canvasElement, globals }) => {
    const canvas = within(canvasElement)
    const { sport, scheme } = resolveGlobals(globals)
    const dialog = canvas.getByRole('alertdialog', { name: 'Pause this workout?' })
    await expect(dialog).toBeVisible()
    assertCopy(dialog, [
      'Pause this workout?',
      'Your logged sets are saved. Pick up where you left off from Today.',
      'Pause and exit',
      'Keep going',
    ])
    assertNoForbiddenCopy(canvasElement)
    assertNoBoard(canvasElement)
    assertNeutralPrimaryCta(canvas.getByTestId('execute-pause-primary'), sport, scheme)
    expect(window.getComputedStyle(canvas.getByTestId('execute-pause-keep-going')).backgroundColor).toBe(
      'rgba(0, 0, 0, 0)',
    )
  },
}

export const SetEdit: Story = {
  parameters: figmaDesign('46:1429'),
  render: () => <SetEditStory />,
  play: async ({ canvasElement, globals }) => {
    const { sport, scheme } = resolveGlobals(globals)
    const page = within(canvasElement.ownerDocument.body)
    await waitFor(() => expect(page.getByRole('dialog', { name: 'Set 2 · Back Squat' })).toBeVisible(), {
      timeout: 3000,
    })
    const dialog = page.getByRole('dialog', { name: 'Set 2 · Back Squat' })
    assertCopy(dialog, ['Set 2 · Back Squat', 'reps', 'load', 'lb', 'RPE', '3 reps left', 'Save'])
    expect(dialog.textContent ?? '').not.toMatch(/skip set/i)
    assertNoForbiddenCopy(canvasElement.ownerDocument.body)
    assertNoBoard(canvasElement.ownerDocument.body)

    const reps = page.getByTestId('set-edit-reps-value')
    await expect(reps).toHaveTextContent('6')
    await userEvent.click(page.getByTestId('set-edit-reps-increment'))
    await waitFor(() => expect(reps).toHaveTextContent('7'))
    await userEvent.click(page.getByTestId('set-edit-reps-decrement'))
    await waitFor(() => expect(reps).toHaveTextContent('6'))

    for (const id of ['set-edit-reps-increment', 'set-edit-reps-decrement']) {
      const step = page.getByTestId(id)
      expect(step.getBoundingClientRect().height).toBeGreaterThanOrEqual(44)
      expect(window.getComputedStyle(step).backgroundColor).toBe('rgba(0, 0, 0, 0)')
    }
    assertNeutralPrimaryCta(page.getByTestId('set-edit-primary'), sport, scheme)
    // Leave no pressed stepper focused, so the screenshot shows the resting sheet.
    const active = canvasElement.ownerDocument.activeElement
    if (active instanceof HTMLElement) active.blur()
  },
}

export const FinishStrip: Story = {
  parameters: figmaDesign('46:1562'),
  render: () => <FinishStripStory />,
  play: async ({ canvasElement, globals }) => {
    const canvas = within(canvasElement)
    const { sport, scheme } = resolveGlobals(globals)
    const theme = sportTheme(sport, scheme)
    assertCopy(canvasElement, [
      'Session complete',
      'Lower Body Foundation · Wed, Nov 25',
      'min',
      'sets',
      'top set',
      'Every planned set logged. Next up: Power & Conditioning on Fri.',
      'Logged',
      ...FIVE_LIFTS,
      'Done',
    ])
    assertNoForbiddenCopy(canvasElement)
    // Summary ground is instrumentBackground; the strip is a finishStrip board on boardSurface.
    assertGround(canvas.getByTestId('finish-strip'), theme.instrumentBackground.hex)
    const strip = canvas.getByTestId('finish-strip-strip')
    assertGround(strip, theme.boardSurface.hex)
    await expect(strip).toHaveAttribute('aria-label', expect.stringMatching(/first leg done/))
    expect(strip.getBoundingClientRect().height).toBeLessThan(200)
    assertNeutralPrimaryCta(canvas.getByTestId('finish-strip-primary'), sport, scheme)
  },
}
