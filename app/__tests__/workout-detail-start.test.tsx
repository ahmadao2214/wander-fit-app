import React from 'react'
import { render, fireEvent, act } from '@testing-library/react-native'
import { TamaguiProvider } from 'tamagui'
import config from '../../tamagui.config'

// Workout detail on the new screens: start, resume, one lift opened into
// Exercise detail, and the review of a completed workout.

const exercise = (id: string, name: string, extra: Record<string, unknown> = {}) => ({
  exerciseId: id,
  sets: 3,
  reps: '10',
  restSeconds: 60,
  orderIndex: 0,
  section: 'main',
  exercise: { _id: id, name, instructions: 'Brace first. Sit back.', equipment: ['dumbbell'], tags: ['lower_body'] },
  ...extra,
})

const template = {
  _id: 'template_1',
  name: 'Lower Body Foundation',
  phase: 'GPP',
  week: 2,
  day: 1,
  estimatedDurationMinutes: 40,
  exercises: [
    { ...exercise('cat_cow', 'Cat-Cow'), section: 'warmup', warmupPhase: 'mobility' },
    exercise('goblet_squat', 'Goblet Squat', { scaledSets: 4, scaledReps: '8', targetWeight: 35, percentOf1RM: 75 }),
    exercise('romanian_deadlift', 'Romanian Deadlift'),
  ],
}

let mockQueries: Record<string, unknown>
const mockStart = jest.fn().mockResolvedValue({ sessionId: 'session_9' })
const mockSetFocus = jest.fn().mockResolvedValue(undefined)
const mockPush = jest.fn()
const mockBack = jest.fn()

jest.mock('convex/react', () => ({
  useQuery: (name: string) => mockQueries[name] ?? null,
  useMutation: (name: string) => ({ startSession: mockStart, setTodayFocus: mockSetFocus })[name] ?? jest.fn(),
}))

jest.mock('../../convex/_generated/api', () => ({
  api: {
    programTemplates: { getWorkoutWithScaling: 'getWorkoutWithScaling' },
    gppWorkoutSessions: {
      getSessionForTemplate: 'getSessionForTemplate',
      getLastCompletedSessionForTemplate: 'getLastCompletedSessionForTemplate',
      getCurrentSession: 'getCurrentSession',
      startSession: 'startSession',
    },
    userPrograms: { getUnlockedPhases: 'getUnlockedPhases', getReassessmentStatus: 'getReassessmentStatus' },
    scheduleOverrides: { setTodayFocus: 'setTodayFocus', getTodayWorkout: 'getTodayWorkout' },
  },
}))

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: mockBack, push: mockPush, replace: jest.fn(), canGoBack: () => true, canDismiss: () => false }),
  useLocalSearchParams: () => ({ id: 'template_1' }),
}))
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))
jest.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({ user: { _id: 'user_1', name: 'Test Athlete' }, isLoading: false }),
}))
jest.mock('react-native-reanimated', () => jest.requireActual('../../jest/reanimatedMock'))
jest.mock('../../hooks/useReducedMotion', () => ({ useReducedMotion: () => false }))

import WorkoutDetailRoute from '../(athlete)/workout/[id]'

const AllTheProviders = ({ children }: { children: React.ReactNode }) => (
  <TamaguiProvider config={config}>{children}</TamaguiProvider>
)

const renderRoute = () => render(<WorkoutDetailRoute />, { wrapper: AllTheProviders })

describe('Workout detail', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockQueries = {
      getWorkoutWithScaling: template,
      getUnlockedPhases: { phases: ['GPP'] },
    }
  })

  it('lists the lifts with their scaled prescription and load, and the warm-up as one row', () => {
    const { getByTestId, getByText, queryByText } = renderRoute()
    expect(getByTestId('workout-detail-context')).toHaveTextContent('Build · Week 2')
    expect(getByTestId('workout-detail-lift-goblet_squat-value')).toHaveTextContent('4 × 8')
    expect(getByText('35 lb')).toBeTruthy()
    expect(getByTestId('workout-detail-lift-romanian_deadlift-value')).toHaveTextContent('3 × 10')
    expect(getByText('Pick a load')).toBeTruthy()
    expect(getByTestId('workout-detail-warmup')).toBeTruthy()
    expect(getByText('Dumbbell')).toBeTruthy()
    // The warm-up step is not a lift
    expect(queryByText('Cat-Cow')).toBeNull()
  })

  it('starts the workout and opens Execute on the new session', async () => {
    const { getByTestId } = renderRoute()
    await act(async () => {
      fireEvent.press(getByTestId('workout-detail-primary'))
    })
    expect(mockStart).toHaveBeenCalledWith({ templateId: 'template_1', exerciseOrder: undefined })
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/(athlete)/workout/execute/[id]',
      params: { id: 'session_9' },
    })
  })

  it("makes the workout Today's focus when another one was", async () => {
    mockQueries.getTodayWorkout = { _id: 'template_2' }
    const { getByTestId } = renderRoute()
    await act(async () => {
      fireEvent.press(getByTestId('workout-detail-primary'))
    })
    expect(mockSetFocus).toHaveBeenCalledWith({ templateId: 'template_1' })
  })

  it('offers Resume for a paused workout and keeps its saved order', async () => {
    mockQueries.getSessionForTemplate = { status: 'in_progress', exerciseOrder: [2, 1] }
    const { getByTestId, getAllByRole } = renderRoute()
    expect(getAllByRole('button', { name: 'Resume Workout' })).toHaveLength(1)
    await act(async () => {
      fireEvent.press(getByTestId('workout-detail-primary'))
    })
    expect(mockStart).toHaveBeenCalledWith({ templateId: 'template_1', exerciseOrder: [2, 1] })
  })

  it('opens a lift into Exercise detail and comes back', () => {
    const { getByTestId, getByText, queryByTestId } = renderRoute()
    fireEvent.press(getByText('Goblet Squat'))
    expect(getByTestId('exercise-detail-title')).toHaveTextContent('Goblet Squat')
    expect(getByTestId('exercise-detail-context')).toHaveTextContent('Lower Body Foundation')
    expect(getByTestId('exercise-detail-prescription-value')).toHaveTextContent('4 × 8 @ 35 lb')
    expect(getByText('Rest 1:00 · 75% of 1RM')).toBeTruthy()
    expect(getByText('Brace first.')).toBeTruthy()
    // No demo card until the app has demos
    expect(queryByTestId('exercise-detail-demo')).toBeNull()

    fireEvent.press(getByTestId('exercise-detail-back'))
    expect(getByTestId('workout-detail-title')).toHaveTextContent('Lower Body Foundation')
    expect(mockBack).not.toHaveBeenCalled()
  })

  it('starts on the lift the athlete opened', async () => {
    const { getByTestId, getByText, getAllByRole } = renderRoute()
    fireEvent.press(getByText('Romanian Deadlift'))
    expect(getAllByRole('button', { name: 'Start Romanian Deadlift' })).toHaveLength(1)
    await act(async () => {
      fireEvent.press(getByTestId('exercise-detail-primary'))
    })
    // Template indices: Romanian Deadlift (2) first, then Goblet Squat (1)
    expect(mockStart).toHaveBeenCalledWith({ templateId: 'template_1', exerciseOrder: [2, 1] })
  })

  it('reviews a completed workout without its warm-up records, and can be done again', async () => {
    const set = { completed: true, skipped: false, repsCompleted: 8, weight: 35, rpe: 7 }
    mockQueries.getSessionForTemplate = { status: 'completed' }
    mockQueries.getLastCompletedSessionForTemplate = {
      _id: 'session_1',
      completedAt: new Date(2026, 10, 25, 18).getTime(),
      totalDurationSeconds: 41 * 60,
      exercises: [
        { exerciseId: 'cat_cow', exerciseName: 'Cat-Cow', prescribedSets: 1, prescribedReps: '10', completed: true, skipped: true, sets: [{ completed: true, skipped: true }] },
        { exerciseId: 'goblet_squat', exerciseName: 'Goblet Squat', prescribedSets: 3, prescribedReps: '10', completed: true, skipped: false, sets: [set, set, set, set] },
        { exerciseId: 'romanian_deadlift', exerciseName: 'Romanian Deadlift', prescribedSets: 3, prescribedReps: '10', completed: false, skipped: false, sets: [{ completed: false, skipped: false }] },
      ],
    }
    const { getByTestId, getByText, queryByText } = renderRoute()

    expect(getByTestId('workout-review-context')).toHaveTextContent('Wed, Nov 25 · Done')
    expect(getByText('41 min · 4 sets logged')).toBeTruthy()
    expect(getByText('35 lb × 8, 8, 8, 8 · RPE 7')).toBeTruthy()
    expect(getByText('4/4 sets')).toBeTruthy()
    expect(getByText('Skipped')).toBeTruthy()
    expect(queryByText('Cat-Cow')).toBeNull()

    await act(async () => {
      fireEvent.press(getByTestId('workout-review-again'))
    })
    expect(mockStart).toHaveBeenCalledTimes(1)
    // A redo doesn't touch Today's focus
    expect(mockSetFocus).not.toHaveBeenCalled()
  })

  it('offers the check-in when it gates the phase, and no Start', () => {
    mockQueries.getUnlockedPhases = { phases: [] }
    mockQueries.getReassessmentStatus = { reassessmentPending: true }
    const { getByTestId, getByText, queryByTestId } = renderRoute()
    expect(getByText('Complete your reassessment to unlock Build workouts')).toBeTruthy()
    expect(queryByTestId('workout-detail-primary')).toBeNull()
    fireEvent.press(getByTestId('workout-detail-notice-action'))
    expect(mockPush).toHaveBeenCalledWith('/(reassessment)/celebration')
  })

  it('says so when the workout does not exist', () => {
    mockQueries.getWorkoutWithScaling = null
    // useQuery returns null for a missing template; undefined would be loading
    const { getByText } = renderRoute()
    expect(getByText('Workout not found')).toBeTruthy()
  })
})
