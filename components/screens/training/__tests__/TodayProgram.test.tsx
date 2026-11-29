import React from 'react'
import { StyleSheet, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import { fireEvent, render } from '@testing-library/react-native'
import { TamaguiProvider } from 'tamagui'
import config from '../../../../tamagui.config'
import { sportTheme, type Scheme } from '../../../../lib/sportTokens'
import { ProgramMonthScreen } from '../ProgramMonthScreen'
import { ProgramScreen } from '../ProgramScreen'
import { ProgramWeekScheduleScreen } from '../ProgramWeekScheduleScreen'
import { TodayPausedScreen } from '../TodayPausedScreen'
import { TodayScreen } from '../TodayScreen'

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

function screenText(rendered: ReturnType<typeof render>): string {
  return JSON.stringify(rendered.toJSON())
}

function expectNoForbiddenCopy(rendered: ReturnType<typeof render>) {
  const text = screenText(rendered)
  expect(text).not.toMatch(/\b1[23]\s*weeks\b/i)
  expect(text).not.toMatch(/\$35\b/)
  expect(text).not.toMatch(/\b[GS]PP\b/)
  expect(text).not.toMatch(/\bSSP\b/)
  expect(text).not.toMatch(/#2563EB/i)
}

function expectNeutralButton(node: { props: { style?: unknown } }, scheme: Scheme, sport = 'basketball') {
  const theme = sportTheme(sport as 'basketball', scheme)
  const style = flatStyle(node)
  expect(style.backgroundColor).toBe(theme.button.hex)
  expect(style.backgroundColor).not.toBe(theme.marker.hex)
  expect(style.height).toBe(48)
  expect(style.borderRadius).toBe(14)
}

const SCHEMES: readonly Scheme[] = ['chalkboard', 'whiteboard']

beforeEach(() => {
  mockReduced.value = false
})

describe('TodayScreen', () => {
  it.each(SCHEMES)('paints instrumentBackground, has no board, and one neutral Start Workout on %s', (scheme) => {
    const theme = sportTheme('basketball', scheme)
    const onStartWorkout = jest.fn()
    const onSelectTab = jest.fn()
    const rendered = render(
      <TodayScreen sport="basketball" scheme={scheme} onStartWorkout={onStartWorkout} onSelectTab={onSelectTab} />,
      { wrapper: AllTheProviders },
    )

    expect(flatStyle(rendered.getByTestId('today')).backgroundColor).toBe(theme.instrumentBackground.hex)
    expect(rendered.queryByTestId('today-board')).toBeNull()
    expect(rendered.getByTestId('today-title')).toHaveTextContent('Today')
    expect(rendered.getByText('Wednesday, Nov 25')).toBeTruthy()
    expect(rendered.getByText('Lower Body Foundation')).toBeTruthy()
    expect(rendered.getByText('Build 1/3')).toBeTruthy()
    expect(rendered.getByText('8 wks')).toBeTruthy()
    expect(rendered.getByTestId('today-scorebug-week-value')).toHaveTextContent('4')
    expect(flatStyle(rendered.getByTestId('today-scorebug-week-value')).color).toBe(theme.marker.hex)

    // Counted numbers are tabular.
    for (const id of ['today-minutes', 'today-exercises']) {
      expect(flatStyle(rendered.getByTestId(id)).fontVariant).toEqual(['tabular-nums'])
    }
    expect(rendered.getByTestId('today-minutes')).toHaveTextContent('45')
    expect(rendered.getByTestId('today-exercises')).toHaveTextContent('5')

    expect(rendered.getAllByRole('button', { name: 'Start Workout' })).toHaveLength(1)
    const start = rendered.getByTestId('today-primary')
    expectNeutralButton(start, scheme)
    fireEvent.press(start)
    expect(onStartWorkout).toHaveBeenCalledTimes(1)

    fireEvent.press(rendered.getByTestId('tab-program'))
    expect(onSelectTab).toHaveBeenCalledWith('program')
    expectNoForbiddenCopy(rendered)
  })
})

describe('TodayPausedScreen', () => {
  it.each(SCHEMES)('resumes with the filled button and discards with a text action on %s', (scheme) => {
    const onResumeWorkout = jest.fn()
    const onDiscardWorkout = jest.fn()
    const rendered = render(
      <TodayPausedScreen
        sport="basketball"
        scheme={scheme}
        onResumeWorkout={onResumeWorkout}
        onDiscardWorkout={onDiscardWorkout}
      />,
      { wrapper: AllTheProviders },
    )

    expect(rendered.getByText('In progress · Paused')).toBeTruthy()
    expect(rendered.getByText('2 of 5 exercises · 18 min elapsed')).toBeTruthy()
    expect(rendered.queryByText('Start Workout')).toBeNull()

    const resume = rendered.getByTestId('today-paused-primary')
    expectNeutralButton(resume, scheme)
    fireEvent.press(resume)
    expect(onResumeWorkout).toHaveBeenCalledTimes(1)

    const discard = rendered.getByTestId('today-paused-discard')
    const discardStyle = flatStyle(discard)
    expect(discardStyle.backgroundColor).toBe('transparent')
    expect(discardStyle.borderWidth).toBe(0)
    expect(discardStyle.minHeight).toBeGreaterThanOrEqual(44)
    fireEvent.press(discard)
    expect(onDiscardWorkout).toHaveBeenCalledTimes(1)

    // Done lifts read Done in words; the session list has all five lifts.
    for (const id of ['back-squat', 'trap-bar-deadlift', 'single-leg-rdl', 'walking-lunge', 'plank']) {
      expect(rendered.getByTestId(`today-paused-session-${id}`)).toBeTruthy()
    }
    expect(rendered.getByText('4 × 6 · Done')).toBeTruthy()
    expectNoForbiddenCopy(rendered)
  })
})

describe('ProgramScreen', () => {
  it.each(SCHEMES)('draws the program board on boardSurface with weeks 1–4 in the words on %s', (scheme) => {
    const theme = sportTheme('soccer', scheme)
    const words = scheme === 'chalkboard' ? theme.chalk.hex : theme.ink.hex
    const onViewWeekSchedule = jest.fn()
    const rendered = render(
      <ProgramScreen sport="soccer" scheme={scheme} onViewWeekSchedule={onViewWeekSchedule} />,
      { wrapper: AllTheProviders },
    )

    expect(flatStyle(rendered.getByTestId('program')).backgroundColor).toBe(theme.boardSurface.hex)
    const board = rendered.getByTestId('program-board')
    expect(board.props.accessibilityLabel).toMatch(/Build, Train, and Sharpen/)
    expect(rendered.getByTestId('program-scorebug-week-value')).toHaveTextContent('4')
    expect(flatStyle(rendered.getByTestId('program-scorebug-week-value')).color).toBe(theme.marker.hex)

    for (const week of [1, 2, 3]) {
      expect(rendered.getByTestId(`program-week-${week}`)).toBeTruthy()
    }
    const doneWords = rendered.getAllByText('Done')
    expect(doneWords).toHaveLength(3)
    for (const node of doneWords) expect(flatStyle(node).color).toBe(words)
    expect(rendered.getByText('Week 4')).toBeTruthy()
    expect(rendered.getByText('Current · 5 sessions')).toBeTruthy()

    // No filled button on the Program board; the schedule link is text.
    expect(rendered.queryByTestId('program-primary')).toBeNull()
    fireEvent.press(rendered.getByTestId('program-view-week'))
    expect(onViewWeekSchedule).toHaveBeenCalledTimes(1)
    expectNoForbiddenCopy(rendered)
  })
})

describe('ProgramWeekScheduleScreen', () => {
  it('lists Nov 22–28 with today lifted, the drop hint, and Done in words', () => {
    const theme = sportTheme('basketball', 'chalkboard')
    const onMoveWorkout = jest.fn()
    const onChangeView = jest.fn()
    const rendered = render(
      <ProgramWeekScheduleScreen
        sport="basketball"
        scheme="chalkboard"
        onMoveWorkout={onMoveWorkout}
        onChangeView={onChangeView}
      />,
      { wrapper: AllTheProviders },
    )

    expect(flatStyle(rendered.getByTestId('program-week')).backgroundColor).toBe(theme.instrumentBackground.hex)
    expect(rendered.getByText('Nov 22 – 28, 2026')).toBeTruthy()
    expect(rendered.getByText('Week 4 of 4')).toBeTruthy()
    expect(rendered.getByText('Hold and drag a workout to move it, or tap Move.')).toBeTruthy()
    expect(rendered.getByText('Rest')).toBeTruthy()
    expect(rendered.getByText('Drop here to reschedule to Thu, Nov 26')).toBeTruthy()
    for (const date of [22, 23, 24, 25, 26, 27, 28]) {
      expect(rendered.getByTestId(`program-week-day-${date}`)).toBeTruthy()
    }
    expect(rendered.getByTestId('program-week-day-23-done')).toHaveTextContent('Done')
    expect(rendered.getByTestId('program-week-day-24-done')).toHaveTextContent('Done')
    expect(flatStyle(rendered.getByTestId('program-week-day-25-today')).color).toBe(theme.marker.hex)

    fireEvent.press(rendered.getByTestId('program-week-day-25-move'))
    expect(onMoveWorkout).toHaveBeenCalledTimes(1)
    fireEvent.press(rendered.getByTestId('program-week-view-month'))
    expect(onChangeView).toHaveBeenCalledWith('month')
    expect(rendered.getByTestId('program-week-view-week').props.accessibilityState).toMatchObject({ selected: true })
    expectNoForbiddenCopy(rendered)
  })
})

describe('ProgramMonthScreen', () => {
  it('draws November 2026 with weekday letters, every date, and today ringed in marker', () => {
    const theme = sportTheme('basketball', 'whiteboard')
    const rendered = render(<ProgramMonthScreen sport="basketball" scheme="whiteboard" />, {
      wrapper: AllTheProviders,
    })

    expect(flatStyle(rendered.getByTestId('program-month')).backgroundColor).toBe(theme.instrumentBackground.hex)
    expect(rendered.getByText('November 2026')).toBeTruthy()
    for (let date = 1; date <= 30; date++) {
      expect(rendered.getByTestId(`program-month-date-${date}`)).toBeTruthy()
    }
    expect(rendered.getByTestId('program-month-date-25').props.accessibilityLabel).toBe('Wed, Nov 25, Today')
    expect(rendered.getByTestId('program-month-date-2').props.accessibilityLabel).toBe('Mon, Nov 2, Done')
    // The letter row is hidden from screen readers; each date reads its weekday instead.
    const hidden = { includeHiddenElements: true }
    expect(rendered.getByTestId('program-month-weekday-0', hidden)).toHaveTextContent('S')
    expect(rendered.getByTestId('program-month-weekday-6', hidden)).toHaveTextContent('S')
    expect(rendered.getByText('Week')).toBeTruthy()
    expect(rendered.getByText('Month')).toBeTruthy()
    expect(rendered.getByTestId('program-month-view-month').props.accessibilityState).toMatchObject({
      selected: true,
    })
    expectNoForbiddenCopy(rendered)
  })
})
