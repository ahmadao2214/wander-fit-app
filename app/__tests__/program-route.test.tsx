import React from 'react'
import { act, fireEvent, render } from '@testing-library/react-native'
import { TamaguiProvider } from 'tamagui'
import config from '../../tamagui.config'
import { sportTheme } from '../../lib/sportTokens'

// Wed Nov 25, 2026. Week 2 of a three-week Build phase; three sessions a week.
const NOW = new Date(2026, 10, 25, 9, 0, 0)
const mockProgramState = {
  phase: 'GPP',
  week: 2,
  day: 2,
  weeksPerPhase: 3,
  seasonStartsAt: null,
  sportName: 'Soccer',
}
function entry(templateId: string, name: string, week: number, day: number, isCompleted = false) {
  return { templateId, name, phase: 'GPP', week, day, exerciseCount: 5, estimatedDurationMinutes: 40, isCompleted }
}
const mockCalendar = {
  calendarData: {
    '2026-11-16': { workouts: [entry('t1', 'Lower Body Foundation', 1, 1, true)] },
    '2026-11-18': { workouts: [entry('t2', 'Upper Push/Pull', 1, 2, true)] },
    '2026-11-20': { workouts: [entry('t3', 'Power & Conditioning', 1, 3, true)] },
    '2026-11-23': { workouts: [entry('t4', 'Lower Body Foundation', 2, 1, true)] },
    '2026-11-25': { workouts: [entry('t5', 'Upper Push/Pull', 2, 2)] },
    '2026-11-27': { workouts: [entry('t6', 'Power & Conditioning', 2, 3)] },
    '2026-11-30': { workouts: [entry('t7', 'Lower Body Foundation', 3, 1)] },
  },
  trainingDays: [1, 3, 5],
  weeksPerPhase: 3,
}
const mockTodayWorkout = { _id: 't5', name: 'Upper Push/Pull', estimatedDurationMinutes: 40, exercises: [] }

let mockParams: Record<string, string | undefined> = {}
let mockBlur: (() => void) | undefined
const mockSetParams = jest.fn()
const mockPush = jest.fn()
const mockNavigate = jest.fn()
const mockMove = jest.fn().mockResolvedValue({ success: true })

jest.mock('convex/react', () => ({
  useQuery: (name: string, args: unknown) =>
    args === 'skip'
      ? undefined
      : ({
          getCurrentProgramState: mockProgramState,
          getFullProgramCalendar: mockCalendar,
          getTodayWorkout: mockTodayWorkout,
          getSessionForTemplate: null,
        } as Record<string, unknown>)[name],
  useMutation: () => mockMove,
}))
jest.mock('../../convex/_generated/api', () => ({
  api: {
    userPrograms: { getCurrentProgramState: 'getCurrentProgramState' },
    workoutCalendar: { getFullProgramCalendar: 'getFullProgramCalendar', moveWorkoutToDate: 'moveWorkoutToDate' },
    scheduleOverrides: { getTodayWorkout: 'getTodayWorkout' },
    gppWorkoutSessions: { getSessionForTemplate: 'getSessionForTemplate' },
  },
}))
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, navigate: mockNavigate, setParams: mockSetParams }),
  useLocalSearchParams: () => mockParams,
  useFocusEffect: (effect: () => void | (() => void)) => {
    const { useEffect } = jest.requireActual('react')
    useEffect(() => {
      const cleanup = effect()
      mockBlur = typeof cleanup === 'function' ? cleanup : undefined
    }, [effect])
  },
}))
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))
jest.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({ user: { _id: 'user_1' }, isLoading: false }),
}))
jest.mock('../../hooks/useSportScheme', () => ({ useSportScheme: () => 'chalkboard' }))
jest.mock('react-native-reanimated', () => jest.requireActual('../../jest/reanimatedMock'))
jest.mock('../../hooks/useReducedMotion', () => ({ useReducedMotion: () => false }))

// eslint-disable-next-line import/first
import ProgramRoute from '../(athlete)/program'

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <TamaguiProvider config={config}>{children}</TamaguiProvider>
)

beforeEach(() => {
  jest.useFakeTimers({ now: NOW })
  jest.clearAllMocks()
  mockParams = {}
  mockBlur = undefined
})
afterEach(() => {
  jest.useRealTimers()
})

describe('Program route', () => {
  it("draws the athlete's board with the phase's weeks from the calendar", () => {
    const { getByTestId, getByText, queryByText } = render(<ProgramRoute />, { wrapper })
    const theme = sportTheme('soccer', 'chalkboard')
    const board = getByTestId('program')
    expect(board.props.style).toEqual(expect.objectContaining({ backgroundColor: theme.boardSurface.hex }))
    expect(getByTestId('program-board')).toBeTruthy()
    expect(getByText('Build phase · Weeks 1–3')).toBeTruthy()
    expect(getByTestId('program-week-1')).toHaveTextContent(/Done/)
    expect(getByText('Current · 3 sessions')).toBeTruthy()
    expect(getByTestId('program-week-3')).toHaveTextContent(/1 session/)
    expect(getByText('2 of 9')).toBeTruthy()
    // No fixed season length anywhere.
    expect(queryByText(/\b1[23]\s*weeks\b/i)).toBeNull()
  })

  it('shows the welcome line on the first visit, then clears the params when it ends', () => {
    mockParams = { welcome: '1', next: 'Today' }
    const { getByTestId } = render(<ProgramRoute />, { wrapper })
    expect(getByTestId('program-notice')).toHaveTextContent('Up next · Today · Upper Push/Pull')
    expect(mockSetParams).not.toHaveBeenCalled()
    mockBlur?.()
    expect(mockSetParams).toHaveBeenCalledWith({ welcome: undefined, kept: undefined, next: undefined })
  })

  it('leaves the params alone and shows no line on an ordinary visit', () => {
    const { queryByTestId } = render(<ProgramRoute />, { wrapper })
    expect(queryByTestId('program-notice')).toBeNull()
    mockBlur?.()
    expect(mockSetParams).not.toHaveBeenCalled()
  })

  it('opens the week schedule, moves today to a free day, and goes back to the board', async () => {
    const { getByTestId, getByText } = render(<ProgramRoute />, { wrapper })
    fireEvent.press(getByTestId('program-view-week'))
    expect(getByText('Nov 22 – 28, 2026')).toBeTruthy()
    expect(getByText('Week 2 of 3')).toBeTruthy()
    expect(getByTestId('program-week-day-23-done')).toHaveTextContent('Done')

    fireEvent.press(getByTestId('program-week-day-25-move'))
    expect(getByText('Drop here to reschedule to Thu, Nov 26')).toBeTruthy()
    await act(async () => {
      fireEvent.press(getByTestId('program-week-day-26-drop'))
    })
    expect(mockMove).toHaveBeenCalledWith({
      sourcePhase: 'GPP',
      sourceWeek: 2,
      sourceDay: 2,
      targetDateISO: '2026-11-26',
    })

    fireEvent.press(getByTestId('program-week-next'))
    expect(getByText('Nov 29 – Dec 5, 2026')).toBeTruthy()
    fireEvent.press(getByTestId('program-week-back'))
    expect(getByTestId('program-board')).toBeTruthy()
  })

  it('shows the month with today selected and opens its workout', () => {
    const { getByTestId, getByText } = render(<ProgramRoute />, { wrapper })
    fireEvent.press(getByTestId('program-view-week'))
    fireEvent.press(getByTestId('program-week-view-month'))
    expect(getByText('November 2026')).toBeTruthy()
    expect(getByTestId('program-month-date-25').props.accessibilityLabel).toBe('Wed, Nov 25, Today')
    expect(getByTestId('program-month-date-16').props.accessibilityLabel).toBe('Mon, Nov 16, Done')
    fireEvent.press(getByText('Upper Push/Pull'))
    expect(mockPush).toHaveBeenCalledWith('/(athlete)/workout/t5')
  })

  it('switches to another tab through the router', () => {
    const { getByTestId } = render(<ProgramRoute />, { wrapper })
    fireEvent.press(getByTestId('tab-today'))
    expect(mockNavigate).toHaveBeenCalledWith('/(athlete)')
  })
})
