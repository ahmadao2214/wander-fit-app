import React from 'react'
import { act, render } from '@testing-library/react-native'
import { AppState } from 'react-native'
import { TamaguiProvider } from 'tamagui'
import config from '../../tamagui.config'

// A two-week phase: the athlete is in week 2, which looks up template week 4
const programState: Record<string, unknown> = {
  phase: 'GPP',
  week: 2,
  day: 1,
  weeksPerPhase: 2,
  sportName: 'Basketball',
  categoryShortName: 'Power',
}
const todayWorkout = {
  _id: 'template_1',
  name: 'Upper Push/Pull',
  phase: 'GPP',
  week: 4,
  day: 1,
  estimatedDurationMinutes: 35,
  exercises: [
    { exerciseId: 'warm', sets: 1, reps: '60s', orderIndex: 0, section: 'warmup', exercise: { name: 'Foam Roll' } },
    { exerciseId: 'bench', sets: 4, reps: '6', orderIndex: 1, section: 'main', exercise: { name: 'Bench Press' } },
    { exerciseId: 'row', sets: 3, reps: '10', orderIndex: 2, section: 'main', exercise: { name: 'Dumbbell Row' } },
  ],
}

// Sat Nov 14, 2026: today's workout; Mon Nov 16: the next one.
const mockCalendar = {
  calendarData: {
    '2026-11-14': {
      workouts: [
        { templateId: 'template_1', name: 'Upper Push/Pull', phase: 'GPP', week: 2, day: 1, exerciseCount: 2, estimatedDurationMinutes: 35, isCompleted: false },
      ],
    },
    '2026-11-16': {
      workouts: [
        { templateId: 'template_2', name: 'Lower Body Foundation', phase: 'GPP', week: 2, day: 2, exerciseCount: 5, estimatedDurationMinutes: 45, isCompleted: false },
      ],
    },
  },
}
let mockReassessment: any = null

let mockCurrentSession: any = null
let mockScheme: 'chalkboard' | 'whiteboard' = 'whiteboard'
const mockAbandon = jest.fn().mockResolvedValue({ success: true })
const mockPush = jest.fn()

jest.mock('convex/react', () => ({
  useQuery: (name: string) =>
    ({
      getCurrentProgramState: programState,
      getTodayWorkout: todayWorkout,
      getWorkoutWithScaling: todayWorkout,
      getReassessmentStatus: mockReassessment,
      getFullProgramCalendar: mockCalendar,
      getCurrentSession: mockCurrentSession,
      getSessionForTemplate: null,
    })[name],
  useMutation: (name: string) => (name === 'abandonSession' ? mockAbandon : jest.fn()),
}))

jest.mock('../../convex/_generated/api', () => ({
  api: {
    userPrograms: {
      getCurrentProgramState: 'getCurrentProgramState',
      getReassessmentStatus: 'getReassessmentStatus',
    },
    programTemplates: { getWorkoutWithScaling: 'getWorkoutWithScaling' },
    workoutCalendar: { getFullProgramCalendar: 'getFullProgramCalendar' },
    scheduleOverrides: { getTodayWorkout: 'getTodayWorkout' },
    gppWorkoutSessions: {
      getCurrentSession: 'getCurrentSession',
      getSessionForTemplate: 'getSessionForTemplate',
      startSession: 'startSession',
      abandonSession: 'abandonSession',
    },
  },
}))

const mockNavigate = jest.fn()
const mockReplace = jest.fn()
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, navigate: mockNavigate, replace: mockReplace }) }))
jest.mock('react-native-reanimated', () => jest.requireActual('../../jest/reanimatedMock'))
jest.mock('../../hooks/useReducedMotion', () => ({ useReducedMotion: () => false }))
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))
jest.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({ user: { _id: 'user_1', name: 'Test Athlete' }, isLoading: false }),
}))
jest.mock('../../components/SignOutButton', () => ({ SignOutButton: () => null }))
jest.mock('../../hooks/useSportScheme', () => ({ useSportScheme: () => mockScheme }))

import { fireEvent, within } from '@testing-library/react-native'
import AthleteDashboard from '../(athlete)/index'
import { SPORT_SCHEMES, paint, paintedColors, sportPaint } from '../../jest/sportPaint'

const AllTheProviders = ({ children }: { children: React.ReactNode }) => (
  <TamaguiProvider config={config}>{children}</TamaguiProvider>
)

describe('Today route', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders the redesigned Today screen with the workout, its lifts, and Up next', () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 14, 9, 0, 0) })
    try {
      const { getByTestId, getByText, queryByText } = render(<AthleteDashboard />, { wrapper: AllTheProviders })
      expect(getByTestId('today-heading')).toBeTruthy()
      expect(getByTestId('today-workout-card')).toBeTruthy()
      expect(getByTestId('today-workout-name')).toHaveTextContent('Upper Push/Pull')
      // The athlete's scheduled week inside the phase, not the template's lookup week.
      expect(getByText('Week 2 of 2')).toBeTruthy()
      expect(getByTestId('today-minutes')).toHaveTextContent('35')
      expect(getByTestId('today-exercises')).toHaveTextContent('2')
      expect(getByText('Bench Press')).toBeTruthy()
      expect(getByText('4 × 6')).toBeTruthy()
      expect(queryByText('Foam Roll')).toBeNull()
      expect(getByTestId('today-up-next')).toBeTruthy()
      expect(getByText('Lower Body Foundation')).toBeTruthy()
      expect(queryByText(/GPP|SPP|SSP/)).toBeNull()
    } finally {
      jest.useRealTimers()
    }
  })

  it('opens the workout from Start Workout and Up next', () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 14, 9, 0, 0) })
    try {
      const { getByTestId, getByRole } = render(<AthleteDashboard />, { wrapper: AllTheProviders })
      fireEvent.press(getByTestId('today-primary'))
      expect(mockPush).toHaveBeenCalledWith('/(athlete)/workout/template_1')
      fireEvent.press(getByRole('button', { name: /Up next: Monday 16/ }))
      expect(mockPush).toHaveBeenCalledWith('/(athlete)/workout/template_2')
    } finally {
      jest.useRealTimers()
    }
  })

  it('switches tabs through the router', () => {
    const { getByTestId } = render(<AthleteDashboard />, { wrapper: AllTheProviders })
    fireEvent.press(getByTestId('tab-history'))
    expect(mockNavigate).toHaveBeenCalledWith('/(athlete)/history')
  })

  it('offers the check-in when a phase is over, as text', () => {
    mockReassessment = { reassessmentPending: true, pendingForPhase: 'GPP' }
    try {
      const { getByText } = render(<AthleteDashboard />, { wrapper: AllTheProviders })
      expect(getByText('Your Build block is over')).toBeTruthy()
      fireEvent.press(getByText('Check in'))
      expect(mockPush).toHaveBeenCalledWith('/(reassessment)/celebration')
    } finally {
      mockReassessment = null
    }
  })

  describe('sport theme', () => {
    afterEach(() => {
      mockScheme = 'whiteboard'
      programState.seasonStartsAt = undefined
    })

    it.each(SPORT_SCHEMES)('paints the %s instrument: ground, words, neutral button, marker week', (scheme) => {
      mockScheme = scheme
      const colors = sportPaint(scheme)
      const { getByTestId } = render(<AthleteDashboard />, { wrapper: AllTheProviders })
      expect(paint(getByTestId('today')).backgroundColor).toBe(colors.ground)
      expect(paint(getByTestId('today-scorebug-week-value')).color).toBe(colors.marker)
      expect(paint(getByTestId('today-primary')).backgroundColor).toBe(colors.button)
    })

    it.each(SPORT_SCHEMES)('keeps phase fills and Electric Blue off the %s screen', (scheme) => {
      mockScheme = scheme
      const { getByTestId } = render(<AthleteDashboard />, { wrapper: AllTheProviders })
      const fills = ['#3B82F6', '#1D4ED8', '#1E3A8A', '#BFDBFE', '#60A5FA']
      const painted = paintedColors(getByTestId('today'))
      expect(painted.length).toBeGreaterThan(10)
      expect(painted.filter((c) => [...fills, '#2563EB'].includes(c.toUpperCase()))).toEqual([])
    })

    it('reads the plan week, the phase as words and the plan count with no set season', () => {
      const { getByTestId, queryByText } = render(<AthleteDashboard />, { wrapper: AllTheProviders })
      const bug = within(getByTestId('today-scorebug-surface'))
      // Phase week 2 of GPP, two weeks a phase: plan week 2 of 6
      expect(bug.getByTestId('today-scorebug-week-value')).toHaveTextContent('2')
      expect(bug.getByText('Build 1/3')).toBeTruthy()
      expect(bug.getByText('Open')).toBeTruthy()
      expect(queryByText(/GPP|SPP|SSP|SCORE/)).toBeNull()
    })

    it('counts down to the first game when the season is dated', () => {
      jest.useFakeTimers({ now: new Date(2026, 10, 14, 9, 0, 0) })
      try {
        programState.seasonStartsAt = new Date(2026, 11, 26, 9, 0, 0).getTime()
        const { getByTestId } = render(<AthleteDashboard />, { wrapper: AllTheProviders })
        const bug = within(getByTestId('today-scorebug-surface'))
        expect(bug.getByText('6 wks')).toBeTruthy()
      } finally {
        jest.useRealTimers()
      }
    })

    it('opens Program from the scorebug', () => {
      const { getByRole } = render(<AthleteDashboard />, { wrapper: AllTheProviders })
      fireEvent.press(getByRole('button', { name: /Open Program/ }))
      expect(mockPush).toHaveBeenCalledWith('/(athlete)/program')
    })
  })

  describe('date heading', () => {
    afterEach(() => {
      jest.useRealTimers()
      jest.restoreAllMocks()
    })

    it('rolls over to the new day at midnight', () => {
      jest.useFakeTimers({ now: new Date(2026, 10, 14, 23, 59, 50) })
      const { getByText } = render(<AthleteDashboard />, { wrapper: AllTheProviders })
      expect(getByText('Saturday, Nov 14')).toBeTruthy()
      act(() => {
        jest.advanceTimersByTime(12_000)
      })
      expect(getByText('Sunday, Nov 15')).toBeTruthy()
    })

    it('re-reads the date when the app comes back to the foreground', () => {
      let onChange: (state: string) => void = () => {}
      jest.spyOn(AppState, 'addEventListener').mockImplementation(((_type: string, handler: (state: string) => void) => {
        onChange = handler
        return { remove: jest.fn() }
      }) as any)
      jest.useFakeTimers({ now: new Date(2026, 10, 14, 9, 0, 0) })
      const { getByText } = render(<AthleteDashboard />, { wrapper: AllTheProviders })
      expect(getByText('Saturday, Nov 14')).toBeTruthy()
      // Backgrounded overnight: the clock jumps without timers firing
      jest.setSystemTime(new Date(2026, 10, 16, 8, 0, 0))
      act(() => onChange('active'))
      expect(getByText('Monday, Nov 16')).toBeTruthy()
    })
  })

  describe('paused workout', () => {
    const paused = (templateId: string, name: string) => ({
      _id: 'session_1',
      templateId,
      status: 'in_progress',
      startedAt: new Date(2026, 10, 14, 8, 0, 0).getTime(),
      pausedAt: new Date(2026, 10, 14, 8, 20, 0).getTime(),
      exercises: [
        { completed: true, skipped: false, sets: [] },
        { completed: true, skipped: false, sets: [] },
        { completed: false, skipped: false, sets: [] },
      ],
      templateSnapshot: { name },
      template: { name },
    })

    beforeEach(() => {
      jest.useFakeTimers({ now: new Date(2026, 10, 14, 9, 0, 0) })
    })
    afterEach(() => {
      mockCurrentSession = null
      jest.useRealTimers()
    })

    it("offers Resume for today's workout after the athlete exits it", () => {
      mockCurrentSession = paused('template_1', 'Upper Push/Pull')
      const { getByTestId, getByText, queryByText } = render(<AthleteDashboard />, { wrapper: AllTheProviders })
      expect(getByTestId('today-paused')).toBeTruthy()
      expect(getByText('1 of 2 exercises · 20 min elapsed')).toBeTruthy()
      expect(getByTestId('today-paused-next')).toHaveTextContent(/Dumbbell Row/)
      fireEvent.press(getByText('Resume Workout'))
      expect(mockPush).toHaveBeenCalledWith({
        pathname: '/(athlete)/workout/execute/[id]',
        params: { id: 'session_1' },
      })
      expect(queryByText('Start Workout')).toBeNull()
    })

    it('brings back a workout paused on an earlier day instead of starting a new one', () => {
      mockCurrentSession = paused('template_0', 'Lower Body Foundation')
      const { getByText, queryByText } = render(<AthleteDashboard />, { wrapper: AllTheProviders })
      expect(getByText('Lower Body Foundation')).toBeTruthy()
      expect(getByText('Resume Workout')).toBeTruthy()
      expect(queryByText('Start Workout')).toBeNull()
    })

    it('discards only after the athlete confirms', async () => {
      mockCurrentSession = paused('template_0', 'Lower Body Foundation')
      const { getByTestId, findByTestId } = render(<AthleteDashboard />, { wrapper: AllTheProviders })
      fireEvent.press(getByTestId('today-paused-discard'))
      expect(mockAbandon).not.toHaveBeenCalled()
      const confirm = await findByTestId('today-paused-discard-confirm')
      await act(async () => {
        fireEvent.press(confirm)
      })
      expect(mockAbandon).toHaveBeenCalledWith({ sessionId: 'session_1' })
    })

    it('keeps the workout when the athlete says Keep it', async () => {
      mockCurrentSession = paused('template_0', 'Lower Body Foundation')
      const { getByTestId, queryByTestId } = render(<AthleteDashboard />, { wrapper: AllTheProviders })
      fireEvent.press(getByTestId('today-paused-discard'))
      fireEvent.press(getByTestId('today-paused-keep'))
      expect(queryByTestId('today-paused-discard-dialog')).toBeNull()
      expect(mockAbandon).not.toHaveBeenCalled()
    })
  })
})
