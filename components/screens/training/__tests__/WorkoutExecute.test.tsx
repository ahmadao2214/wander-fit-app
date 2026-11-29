import React from 'react'
import { StyleSheet, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import { fireEvent, render } from '@testing-library/react-native'
import { TamaguiProvider } from 'tamagui'
import config from '../../../../tamagui.config'
import { sportTheme, type Scheme } from '../../../../lib/sportTokens'
import { ExecutePauseScreen } from '../ExecutePauseScreen'
import { ExecuteQueueScreen } from '../ExecuteQueueScreen'
import { ExecuteScreen } from '../ExecuteScreen'
import { ExerciseDetailScreen } from '../ExerciseDetailScreen'
import { FinishStripScreen } from '../FinishStripScreen'
import { SetEditScreen } from '../SetEditScreen'
import { WorkoutDetailScreen } from '../WorkoutDetailScreen'
import { WorkoutReviewScreen } from '../WorkoutReviewScreen'

jest.mock('react-native-reanimated', () => jest.requireActual('../../../../jest/reanimatedMock'))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))

const mockReduced = { value: false as boolean | null }
jest.mock('../../../../hooks/useReducedMotion', () => ({
  useReducedMotion: () => mockReduced.value,
}))

const AllTheProviders = ({ children }: { children: React.ReactNode }) => (
  <TamaguiProvider config={config}>{children}</TamaguiProvider>
)

function flatStyle(node: { props: { style?: unknown } }): ViewStyle & TextStyle {
  return (StyleSheet.flatten(node.props.style as StyleProp<ViewStyle>) ?? {}) as ViewStyle & TextStyle
}

function expectNoForbiddenCopy(rendered: ReturnType<typeof render>) {
  const text = JSON.stringify(rendered.toJSON())
  expect(text).not.toMatch(/\b1[23]\s*weeks\b/i)
  expect(text).not.toMatch(/\$35\b/)
  expect(text).not.toMatch(/\b[GS]PP\b/)
  expect(text).not.toMatch(/\bSSP\b/)
}

function expectNeutralButton(node: { props: { style?: unknown } }, scheme: Scheme) {
  const theme = sportTheme('basketball', scheme)
  const style = flatStyle(node)
  expect(style.backgroundColor).toBe(theme.button.hex)
  expect(style.backgroundColor).not.toBe(theme.marker.hex)
  expect(style.height).toBe(48)
  expect(style.borderRadius).toBe(14)
}

const SCHEMES: readonly Scheme[] = ['chalkboard', 'whiteboard']
const LIFT_IDS = ['back-squat', 'trap-bar-deadlift', 'single-leg-rdl', 'walking-lunge', 'plank'] as const

beforeEach(() => {
  mockReduced.value = false
})

describe('WorkoutDetailScreen', () => {
  it.each(SCHEMES)('lists the five lifts with tabular prescriptions and one Start Workout on %s', (scheme) => {
    const theme = sportTheme('basketball', scheme)
    const onOpenLift = jest.fn()
    const onStartWorkout = jest.fn()
    const rendered = render(
      <WorkoutDetailScreen sport="basketball" scheme={scheme} onOpenLift={onOpenLift} onStartWorkout={onStartWorkout} />,
      { wrapper: AllTheProviders },
    )

    expect(flatStyle(rendered.getByTestId('workout-detail')).backgroundColor).toBe(theme.instrumentBackground.hex)
    const expected: Record<string, string> = {
      'back-squat': '4 × 6',
      'trap-bar-deadlift': '3 × 5',
      'single-leg-rdl': '3 × 8',
      'walking-lunge': '3 × 10',
      plank: '3 × 30s',
    }
    for (const id of LIFT_IDS) {
      const value = rendered.getByTestId(`workout-detail-lift-${id}-value`)
      expect(value).toHaveTextContent(expected[id])
      expect(flatStyle(value).fontVariant).toEqual(['tabular-nums'])
    }
    for (const load of ['135 lb', '185 lb', '30 lb · each side', '25 lb · each side', 'Bodyweight']) {
      expect(rendered.getByText(load)).toBeTruthy()
    }

    fireEvent.press(rendered.getByTestId('workout-detail-lift-back-squat'))
    expect(onOpenLift).toHaveBeenCalledWith(expect.objectContaining({ id: 'back-squat' }))

    expect(rendered.getAllByRole('button', { name: 'Start Workout' })).toHaveLength(1)
    expectNeutralButton(rendered.getByTestId('workout-detail-primary'), scheme)
    fireEvent.press(rendered.getByTestId('workout-detail-primary'))
    expect(onStartWorkout).toHaveBeenCalledTimes(1)
    expectNoForbiddenCopy(rendered)
  })
})

describe('WorkoutReviewScreen', () => {
  it('reads Done in the words colour with no filled button', () => {
    const theme = sportTheme('basketball', 'whiteboard')
    const onDoAgain = jest.fn()
    const rendered = render(<WorkoutReviewScreen sport="basketball" scheme="whiteboard" onDoAgain={onDoAgain} />, {
      wrapper: AllTheProviders,
    })

    for (const id of LIFT_IDS) {
      const status = rendered.getByTestId(`workout-review-lift-${id}-status`)
      expect(status).toHaveTextContent('Done')
      expect(flatStyle(status).color).toBe(theme.ink.hex)
      expect(flatStyle(status).backgroundColor).toBeUndefined()
    }
    expect(rendered.getByText('135 lb × 6, 6, 6, 6 · RPE 7')).toBeTruthy()
    expect(rendered.queryByTestId('workout-review-primary')).toBeNull()

    // Review | Preview segments: the chosen one is a marker stroke, never a fill.
    const review = rendered.getByTestId('workout-review-tabs-review')
    expect(flatStyle(review).backgroundColor).toBe('transparent')
    expect(flatStyle(review).borderColor).toBe(theme.marker.hex)
    fireEvent.press(rendered.getByTestId('workout-review-tabs-preview'))
    expect(rendered.getByTestId('workout-review-tabs-preview').props.accessibilityState).toMatchObject({
      selected: true,
    })

    fireEvent.press(rendered.getByTestId('workout-review-again'))
    expect(onDoAgain).toHaveBeenCalledTimes(1)
    expectNoForbiddenCopy(rendered)
  })
})

describe('ExerciseDetailScreen', () => {
  it('shows one lift with sets, reps, and load and no board', () => {
    const rendered = render(<ExerciseDetailScreen sport="basketball" scheme="chalkboard" />, {
      wrapper: AllTheProviders,
    })
    expect(rendered.getByText('Back Squat')).toBeTruthy()
    const prescription = rendered.getByTestId('exercise-detail-prescription-value')
    expect(prescription).toHaveTextContent('4 × 6 @ 135 lb')
    expect(flatStyle(prescription).fontVariant).toEqual(['tabular-nums'])
    expect(rendered.queryByTestId('exercise-detail-board')).toBeNull()
    expectNeutralButton(rendered.getByTestId('exercise-detail-primary'), 'chalkboard')
    expectNoForbiddenCopy(rendered)
  })
})

describe('ExecuteScreen', () => {
  it.each(SCHEMES)('shows Back Squat set 2 of 4, 6 reps, 135 lb, no court, and Log Set on %s', (scheme) => {
    const theme = sportTheme('basketball', scheme)
    const onLogSet = jest.fn()
    const rendered = render(<ExecuteScreen sport="basketball" scheme={scheme} onLogSet={onLogSet} />, {
      wrapper: AllTheProviders,
    })

    expect(flatStyle(rendered.getByTestId('execute')).backgroundColor).toBe(theme.instrumentBackground.hex)
    expect(rendered.getByText('Back Squat')).toBeTruthy()
    expect(rendered.getByTestId('execute-set')).toHaveTextContent('Set 2 of 4')
    expect(rendered.getByTestId('execute-reps-value')).toHaveTextContent('6')
    expect(rendered.getByTestId('execute-load-value')).toHaveTextContent('135')
    for (const id of ['execute-set', 'execute-reps-value', 'execute-load-value']) {
      expect(flatStyle(rendered.getByTestId(id)).fontVariant).toEqual(['tabular-nums'])
    }
    expect(rendered.queryByRole('image')).toBeNull()

    // The current set is the chosen item: a marker stroke, no fill.
    const current = flatStyle(rendered.getByTestId('execute-set-2'))
    expect(current.borderColor ?? current.borderTopColor).toBe(theme.marker.hex)
    expect(current.backgroundColor).toBeUndefined()

    expectNeutralButton(rendered.getByTestId('execute-primary'), scheme)
    fireEvent.press(rendered.getByTestId('execute-primary'))
    expect(onLogSet).toHaveBeenCalledTimes(1)
    expectNoForbiddenCopy(rendered)
  })
})

describe('ExecuteQueueScreen', () => {
  it('opens the queue drawer over a scrim with Execute hidden beneath', () => {
    const onClose = jest.fn()
    const onJump = jest.fn()
    const rendered = render(<ExecuteQueueScreen sport="basketball" scheme="chalkboard" onClose={onClose} onJump={onJump} />, {
      wrapper: AllTheProviders,
    })

    expect(rendered.getByTestId('execute-queue-drawer').props.accessibilityViewIsModal).toBe(true)
    expect(rendered.getByText('Workout queue')).toBeTruthy()
    expect(rendered.getByText('1 of 5 done')).toBeTruthy()
    expect(rendered.getByText('Current · Set 2 of 4 · 4 × 6')).toBeTruthy()
    expect(rendered.getByTestId('execute-queue-scrim', { includeHiddenElements: true })).toBeTruthy()
    // Execute beneath is hidden from assistive tech while the drawer is open.
    expect(rendered.queryByText('Log Set')).toBeNull()
    expect(rendered.getByText('Log Set', { includeHiddenElements: true })).toBeTruthy()
    expect(rendered.queryByRole('image')).toBeNull()

    fireEvent.press(rendered.getByTestId('execute-queue-item-plank'))
    expect(onJump).toHaveBeenCalledWith('plank')
    fireEvent.press(rendered.getByTestId('execute-queue-close'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('ExecutePauseScreen', () => {
  it('offers Pause and exit as the filled button and Keep going as text', () => {
    const onKeepGoing = jest.fn()
    const onPauseAndExit = jest.fn()
    const rendered = render(
      <ExecutePauseScreen sport="basketball" scheme="whiteboard" onKeepGoing={onKeepGoing} onPauseAndExit={onPauseAndExit} />,
      { wrapper: AllTheProviders },
    )

    expect(rendered.getByText('Pause this workout?')).toBeTruthy()
    expectNeutralButton(rendered.getByTestId('execute-pause-primary'), 'whiteboard')
    expect(flatStyle(rendered.getByTestId('execute-pause-keep-going')).backgroundColor).toBe('transparent')

    fireEvent.press(rendered.getByTestId('execute-pause-primary'))
    expect(onPauseAndExit).toHaveBeenCalledTimes(1)
    fireEvent.press(rendered.getByTestId('execute-pause-keep-going'))
    expect(onKeepGoing).toHaveBeenCalledTimes(1)
  })
})

describe('SetEditScreen', () => {
  it('steps reps and load, saves, and has no Skip Set', () => {
    const onSave = jest.fn()
    const rendered = render(<SetEditScreen sport="basketball" scheme="chalkboard" onSave={onSave} />, {
      wrapper: AllTheProviders,
    })

    expect(rendered.getByText('Set 2 · Back Squat')).toBeTruthy()
    expect(rendered.queryByText(/skip set/i)).toBeNull()

    const reps = rendered.getByTestId('set-edit-reps-value')
    expect(reps).toHaveTextContent('6')
    expect(flatStyle(reps).fontVariant).toEqual(['tabular-nums'])
    fireEvent.press(rendered.getByTestId('set-edit-reps-increment'))
    fireEvent.press(rendered.getByTestId('set-edit-reps-increment'))
    expect(reps).toHaveTextContent('8')
    fireEvent.press(rendered.getByTestId('set-edit-reps-decrement'))
    expect(reps).toHaveTextContent('7')

    fireEvent.press(rendered.getByTestId('set-edit-load-increment'))
    expect(rendered.getByTestId('set-edit-load-value')).toHaveTextContent('140')

    const stepper = flatStyle(rendered.getByTestId('set-edit-reps-increment'))
    expect(stepper.minHeight).toBeGreaterThanOrEqual(44)
    expect(stepper.backgroundColor).toBe('transparent')

    expectNeutralButton(rendered.getByTestId('set-edit-primary'), 'chalkboard')
    fireEvent.press(rendered.getByTestId('set-edit-primary'))
    expect(onSave).toHaveBeenCalledWith({ reps: 7, load: 140 })
  })

  it('stops reps at 1', () => {
    const rendered = render(<SetEditScreen sport="basketball" scheme="chalkboard" initialReps={1} />, {
      wrapper: AllTheProviders,
    })
    const decrement = rendered.getByTestId('set-edit-reps-decrement')
    expect(decrement.props.accessibilityState).toMatchObject({ disabled: true })
    fireEvent.press(decrement)
    expect(rendered.getByTestId('set-edit-reps-value')).toHaveTextContent('1')
  })
})

describe('FinishStripScreen', () => {
  it.each(SCHEMES)('puts a finishStrip board on the instrument summary with Done on %s', (scheme) => {
    const theme = sportTheme('basketball', scheme)
    const onDone = jest.fn()
    const rendered = render(<FinishStripScreen sport="basketball" scheme={scheme} onDone={onDone} />, {
      wrapper: AllTheProviders,
    })

    expect(flatStyle(rendered.getByTestId('finish-strip')).backgroundColor).toBe(theme.instrumentBackground.hex)
    const strip = rendered.getByTestId('finish-strip-strip')
    expect(strip.props.accessibilityLabel).toBe('Basketball training play with the first leg done.')
    expect(flatStyle(strip).backgroundColor).toBe(theme.boardSurface.hex)
    expect(rendered.getAllByRole('image')).toHaveLength(1)

    expect(rendered.getByText('Session complete')).toBeTruthy()
    expect(rendered.getByText('Every planned set logged. Next up: Power & Conditioning on Fri.')).toBeTruthy()
    expectNeutralButton(rendered.getByTestId('finish-strip-primary'), scheme)
    fireEvent.press(rendered.getByTestId('finish-strip-primary'))
    expect(onDone).toHaveBeenCalledTimes(1)
    expectNoForbiddenCopy(rendered)
  })
})
