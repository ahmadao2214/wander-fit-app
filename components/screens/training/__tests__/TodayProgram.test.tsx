import React from 'react'
import { AccessibilityInfo, Dimensions, StyleSheet, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import { act, fireEvent, render } from '@testing-library/react-native'
import { TamaguiProvider } from 'tamagui'
import config from '../../../../tamagui.config'
import { sportTheme, type Scheme } from '../../../../lib/sportTokens'
import { ProgramMonthScreen } from '../ProgramMonthScreen'
import { lockTipPlacement } from '../LockTip'
import { ProgramScreen } from '../ProgramScreen'
import { ProgramWeekScheduleScreen } from '../ProgramWeekScheduleScreen'
import { TodayPausedScreen } from '../TodayPausedScreen'
import { TodayScreen } from '../TodayScreen'
import {
  MONTH,
  MONTH_MOVING,
  MONTH_MOVING_NO_FREE_DAY,
  PROGRAM,
  PROGRAM_FIRST_WEEK,
  PROGRAM_LOCKED_WEEK,
  PROGRAM_LONGEST_NAMES,
  TODAY,
  TODAY_CHECK_IN,
  TODAY_DONE,
  TODAY_LONGEST_NAME,
  TODAY_NO_PROGRAM,
  TODAY_PAUSED,
  TODAY_PAUSED_AT_START,
  TODAY_REST_DAY,
  TODAY_WARMUP_SHEET,
  TODAY_WITH_WARMUP,
  WEEK_SCHEDULE,
  WEEK_SCHEDULE_MOVING,
} from '../../../../stories/workbench/fixtures/todayProgram'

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
  return (StyleSheet.flatten(node.props.style as StyleProp<ViewStyle>) ?? {}) as ViewStyle &
    TextStyle
}

function screenText(rendered: ReturnType<typeof render>): string {
  return JSON.stringify(rendered.toJSON())
}

/**
 * A VoiceOver/TalkBack step on the season slider. Called on the handler: the
 * test renderer would route it through the strip's touch responder, which
 * (rightly) declines taps and vertical moves.
 */
function stepSeason(rendered: ReturnType<typeof render>, actionName: 'increment' | 'decrement') {
  const slider = rendered.getByTestId('program-season')
  act(() => slider.props.onAccessibilityAction({ nativeEvent: { actionName } }))
}

function expectNoForbiddenCopy(rendered: ReturnType<typeof render>) {
  const text = screenText(rendered)
  expect(text).not.toMatch(/\b1[23]\s*weeks\b/i)
  expect(text).not.toMatch(/\$35\b/)
  expect(text).not.toMatch(/\b[GS]PP\b/)
  expect(text).not.toMatch(/\bSSP\b/)
  expect(text).not.toMatch(/#2563EB/i)
}

function expectNeutralButton(
  node: { props: { style?: unknown } },
  scheme: Scheme,
  sport = 'basketball'
) {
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
  it.each(SCHEMES)(
    'paints instrumentBackground, has no board, and one neutral Start Workout on %s',
    (scheme) => {
      const theme = sportTheme('basketball', scheme)
      const onStartWorkout = jest.fn()
      const onSelectTab = jest.fn()
      const rendered = render(
        <TodayScreen
          sport="basketball"
          scheme={scheme}
          {...TODAY}
          onStartWorkout={onStartWorkout}
          onSelectTab={onSelectTab}
        />,
        { wrapper: AllTheProviders }
      )

      expect(flatStyle(rendered.getByTestId('today')).backgroundColor).toBe(
        theme.instrumentBackground.hex
      )
      expect(rendered.queryByTestId('today-board')).toBeNull()
      // No screen title: the tab bar already says Today
      expect(rendered.queryByTestId('today-title')).toBeNull()
      expect(rendered.getByText('Wednesday, Nov 25')).toBeTruthy()
      expect(rendered.getByText('Lower Body Foundation')).toBeTruthy()
      // No scorebug: the week sits on the date row, as words. No phase, no season slot.
      expect(rendered.queryByTestId('today-scorebug')).toBeNull()
      expect(rendered.getByTestId('today-week')).toHaveTextContent('Week 4')
      expect(rendered.queryByText('Build 1/3')).toBeNull()
      expect(rendered.queryByText('PHASE')).toBeNull()
      expect(rendered.queryByText('SEASON')).toBeNull()
      // The date and the week share one Overline style; the week's figures are tabular
      const date = flatStyle(rendered.getByTestId('today-date'))
      const week = flatStyle(rendered.getByTestId('today-week'))
      expect(week.color).toBe(date.color)
      expect(week.fontSize).toBe(date.fontSize)
      expect(week.opacity).toBe(date.opacity)
      expect(week.fontVariant).toEqual(['tabular-nums'])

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
    }
  )
})

describe('TodayPausedScreen', () => {
  it.each(SCHEMES)(
    'resumes with the filled button and discards with a text action on %s',
    (scheme) => {
      const onResumeWorkout = jest.fn()
      const onDiscardWorkout = jest.fn()
      const rendered = render(
        <TodayPausedScreen
          sport="basketball"
          scheme={scheme}
          {...TODAY_PAUSED}
          onResumeWorkout={onResumeWorkout}
          onDiscardWorkout={onDiscardWorkout}
        />,
        { wrapper: AllTheProviders }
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
      for (const id of [
        'back-squat',
        'trap-bar-deadlift',
        'single-leg-rdl',
        'walking-lunge',
        'plank',
      ]) {
        expect(rendered.getByTestId(`today-paused-session-${id}`)).toBeTruthy()
      }
      expect(rendered.getByText('4 × 6 · Done')).toBeTruthy()
      expectNoForbiddenCopy(rendered)
    }
  )
})

describe('ProgramScreen', () => {
  it.each(SCHEMES)(
    'draws the scorebug, the season slider and this week on boardSurface on %s',
    (scheme) => {
      const theme = sportTheme('soccer', scheme)
      const words = scheme === 'chalkboard' ? theme.chalk.hex : theme.ink.hex
      const onOpenWeekSchedule = jest.fn()
      const onOpenSession = jest.fn()
      const rendered = render(
        <ProgramScreen
          sport="soccer"
          scheme={scheme}
          {...PROGRAM}
          onOpenWeekSchedule={onOpenWeekSchedule}
          onOpenSession={onOpenSession}
        />,
        { wrapper: AllTheProviders }
      )

      expect(flatStyle(rendered.getByTestId('program')).backgroundColor).toBe(
        theme.boardSurface.hex
      )
      expect(rendered.getByTestId('program-scorebug-week-value')).toHaveTextContent('4')
      expect(flatStyle(rendered.getByTestId('program-scorebug-week-value')).color).toBe(
        theme.marker.hex
      )
      // No court, no phase sheet, no list of weeks
      expect(rendered.queryByTestId('program-board')).toBeNull()
      expect(rendered.queryByTestId('program-scorebug-phase')).toBeNull()
      expect(rendered.getByTestId('program-scorebug').props.accessibilityLabel).toBe('Week 4.')
      // The phase is still on the slider, its one place on Program
      expect(screenText(rendered)).toContain('BUILD')

      const slider = rendered.getByTestId('program-season')
      expect(slider.props.accessibilityRole).toBe('adjustable')
      expect(slider.props.accessibilityValue).toMatchObject({
        now: 4,
        text: 'Week 4, Build, this week',
      })
      expect(flatStyle(slider).height).toBeGreaterThanOrEqual(44)
      // The ring is filled with the board; the athlete's dot sits above it in the marker
      const thumb = rendered.getByTestId('program-season-thumb', { includeHiddenElements: true })
      expect(flatStyle(thumb).backgroundColor).toBe(theme.boardSurface.hex)
      expect(flatStyle(thumb).borderColor).toBe(theme.marker.hex)
      const here = rendered.getByTestId('program-season-here', { includeHiddenElements: true })
      expect(flatStyle(here).backgroundColor).toBe(theme.marker.hex)

      expect(rendered.getByTestId('program-week-title').props.accessibilityLabel).toBe(
        'This week · Nov 23 – Nov 29'
      )
      expect(rendered.getByText('45 min · 5 exercises · Done')).toBeTruthy()
      expect(rendered.getByText('40 min · 5 exercises · Today')).toBeTruthy()
      expect(flatStyle(rendered.getByText('45 min · 5 exercises · Done')).color).toBe(words)
      expect(rendered.queryByText('Back to this week')).toBeNull()

      // No filled button; the schedule link is text and opens this week
      expect(rendered.queryByTestId('program-primary')).toBeNull()
      fireEvent.press(rendered.getByTestId('program-view-week'))
      expect(onOpenWeekSchedule).toHaveBeenCalledWith(4)
      fireEvent.press(
        rendered.getByLabelText(
          'Wed, Nov 25, Upper Push/Pull, 40 min · 5 exercises, Today. Open workout.'
        )
      )
      expect(onOpenSession).toHaveBeenCalledWith('t-4-2')
      expectNoForbiddenCopy(rendered)
    }
  )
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
        {...WEEK_SCHEDULE}
        onMoveWorkout={onMoveWorkout}
        onChangeView={onChangeView}
      />,
      { wrapper: AllTheProviders }
    )

    expect(flatStyle(rendered.getByTestId('program-week')).backgroundColor).toBe(
      theme.instrumentBackground.hex
    )
    expect(rendered.getByText('Nov 22 – 28, 2026')).toBeTruthy()
    expect(rendered.getByText('Week 4 of 4')).toBeTruthy()
    expect(rendered.getByText('Tap Move, then a free day this week.')).toBeTruthy()
    expect(rendered.getAllByText('Rest')).toHaveLength(2)
    expect(rendered.queryByText('Drop here to reschedule to Thu, Nov 26')).toBeNull()
    for (const date of [22, 23, 24, 25, 26, 27, 28]) {
      expect(rendered.getByTestId(`program-week-day-${date}`)).toBeTruthy()
    }
    expect(rendered.getByTestId('program-week-day-23-done')).toHaveTextContent('Done')
    expect(rendered.getByTestId('program-week-day-24-done')).toHaveTextContent('Done')
    expect(flatStyle(rendered.getByTestId('program-week-day-25-today')).color).toBe(
      theme.marker.hex
    )

    fireEvent.press(rendered.getByTestId('program-week-day-25-move'))
    expect(onMoveWorkout).toHaveBeenCalledWith(
      expect.objectContaining({ date: 25, status: 'today' })
    )
    fireEvent.press(rendered.getByTestId('program-week-view-month'))
    expect(onChangeView).toHaveBeenCalledWith('month')
    expect(rendered.getByTestId('program-week-view-week').props.accessibilityState).toMatchObject({
      selected: true,
    })
    expectNoForbiddenCopy(rendered)
  })
})

describe('ProgramMonthScreen', () => {
  it('draws November 2026 with weekday letters, every date, and today ringed in marker', () => {
    const theme = sportTheme('basketball', 'whiteboard')
    const rendered = render(
      <ProgramMonthScreen sport="basketball" scheme="whiteboard" {...MONTH} />,
      {
        wrapper: AllTheProviders,
      }
    )

    expect(flatStyle(rendered.getByTestId('program-month')).backgroundColor).toBe(
      theme.instrumentBackground.hex
    )
    expect(rendered.getByText('November 2026')).toBeTruthy()
    for (let date = 1; date <= 30; date++) {
      expect(rendered.getByTestId(`program-month-date-${date}`)).toBeTruthy()
    }
    expect(rendered.getByTestId('program-month-date-25').props.accessibilityLabel).toBe(
      'Wed, Nov 25, Today'
    )
    expect(rendered.getByTestId('program-month-date-2').props.accessibilityLabel).toBe(
      'Mon, Nov 2, Done'
    )
    // The letter row is hidden from screen readers; each date reads its weekday instead.
    const hidden = { includeHiddenElements: true }
    expect(rendered.getByTestId('program-month-weekday-0', hidden)).toHaveTextContent('S')
    expect(rendered.getByTestId('program-month-weekday-6', hidden)).toHaveTextContent('S')
    expect(rendered.getByText('Week')).toBeTruthy()
    expect(rendered.getByText('Month')).toBeTruthy()
    expect(rendered.getByTestId('program-month-view-month').props.accessibilityState).toMatchObject(
      {
        selected: true,
      }
    )
    expectNoForbiddenCopy(rendered)
  })
})

describe('Today worst cases', () => {
  const wrap = { wrapper: AllTheProviders }

  it('wraps the longest workout name, with no season slot on the scorebug', () => {
    const rendered = render(<TodayScreen {...TODAY_LONGEST_NAME} />, wrap)
    expect(rendered.getByTestId('today-workout-name')).toHaveTextContent(
      'Total Body Power, Conditioning & Single-Leg Stability'
    )
    expect(rendered.queryByText('Open')).toBeNull()
    expectNoForbiddenCopy(rendered)
  })

  it('lists no lifts and no week on the card: the name, the minutes and the count (option C)', () => {
    const rendered = render(<TodayScreen {...TODAY} />, wrap)
    const card = rendered.getByTestId('today-workout-card')
    expect(card).toHaveTextContent(/^Lower Body Foundation45min5exercisesStart Workout$/)
    expect(card).not.toHaveTextContent(/Week \d/)
    expect(rendered.queryByTestId('today-more')).toBeNull()
    expect(rendered.queryByText(/more ·/)).toBeNull()
  })

  it('gives the title row, Start Workout and the warm-up row each their own action', () => {
    const onOpenWorkout = jest.fn()
    const onStartWorkout = jest.fn()
    const onOpenWarmup = jest.fn()
    const rendered = render(
      <TodayScreen
        {...TODAY_WITH_WARMUP}
        onOpenWorkout={onOpenWorkout}
        onStartWorkout={onStartWorkout}
        onOpenWarmup={onOpenWarmup}
      />,
      wrap
    )
    fireEvent.press(
      rendered.getByRole('button', {
        name: /^Lower Body Foundation\. Open workout\.$/,
      })
    )
    expect(onOpenWorkout).toHaveBeenCalledTimes(1)
    expect(onStartWorkout).not.toHaveBeenCalled()
    fireEvent.press(rendered.getByTestId('today-primary'))
    expect(onStartWorkout).toHaveBeenCalledTimes(1)
    expect(onOpenWorkout).toHaveBeenCalledTimes(1)
    fireEvent.press(rendered.getByTestId('today-warmup'))
    expect(onOpenWarmup).toHaveBeenCalledTimes(1)
    expect(onOpenWorkout).toHaveBeenCalledTimes(1)
  })

  it('shows Start Workout busy and takes no second press while the workout starts', () => {
    const onStartWorkout = jest.fn()
    const rendered = render(
      <TodayScreen {...TODAY} starting onStartWorkout={onStartWorkout} />,
      wrap
    )
    const start = rendered.getByTestId('today-primary')
    expect(start.props.accessibilityState).toMatchObject({ busy: true, disabled: true })
    expect(rendered.getByTestId('today-primary-spinner')).toBeTruthy()
    fireEvent.press(start)
    expect(onStartWorkout).not.toHaveBeenCalled()
  })

  it('opens the warm-up sheet over Today, reading only, and hides Today from the screen reader', () => {
    const onClose = jest.fn()
    const rendered = render(
      <TodayScreen
        {...TODAY_WITH_WARMUP}
        warmupSheet={{ open: true, data: TODAY_WARMUP_SHEET, onClose }}
      />,
      wrap
    )
    expect(rendered.getByText('Foam Roll Quads')).toBeTruthy()
    expect(rendered.getByText('~8 min · 4 phases · 6 exercises')).toBeTruthy()
    // Reading only: nothing in the sheet starts the workout
    expect(rendered.queryAllByRole('button', { name: 'Start Workout' })).toHaveLength(0)
    fireEvent.press(rendered.getByTestId('today-warmup-sheet-close'))
    expect(onClose).toHaveBeenCalled()
  })

  it('shows a rest day with no filled button, and still offers Up next', () => {
    const onOpenUpNext = jest.fn()
    const rendered = render(<TodayScreen {...TODAY_REST_DAY} onOpenUpNext={onOpenUpNext} />, wrap)
    expect(rendered.getByText('Rest day')).toBeTruthy()
    expect(rendered.queryByTestId('today-primary')).toBeNull()
    expect(rendered.queryByTestId('today-workout-card')).toBeNull()
    fireEvent.press(rendered.getByRole('button', { name: /Up next: Friday 27, Upper Push\/Pull/ }))
    expect(onOpenUpNext).toHaveBeenCalledTimes(1)
  })

  it('opens a logged workout with View Workout instead of Start Workout', () => {
    const onOpenWorkout = jest.fn()
    const rendered = render(<TodayScreen {...TODAY_DONE} onOpenWorkout={onOpenWorkout} />, wrap)
    expect(rendered.queryByText('Start Workout')).toBeNull()
    expect(rendered.getByTestId('today-workout-done')).toHaveTextContent('Done')
    fireEvent.press(rendered.getByTestId('today-primary'))
    expect(onOpenWorkout).toHaveBeenCalledTimes(1)
  })

  it('offers the check-in as text, keeping Start Workout the one filled button', () => {
    const onOpenCheckIn = jest.fn()
    const rendered = render(<TodayScreen {...TODAY_CHECK_IN} onOpenCheckIn={onOpenCheckIn} />, wrap)
    expect(rendered.getByText('Your Build block is over')).toBeTruthy()
    const checkIn = rendered.getByTestId('today-check-in-action')
    expect(flatStyle(checkIn).backgroundColor).toBe('transparent')
    fireEvent.press(checkIn)
    expect(onOpenCheckIn).toHaveBeenCalledTimes(1)
    expect(rendered.getAllByRole('button', { name: 'Start Workout' })).toHaveLength(1)
  })

  it('opens the warm-up from its row on the card, and leaves it off a logged workout', () => {
    const onOpenWarmup = jest.fn()
    const rendered = render(
      <TodayScreen
        {...TODAY}
        workout={{ ...TODAY.workout!, warmup: '~10 min · 15 exercises' }}
        onOpenWarmup={onOpenWarmup}
      />,
      wrap
    )
    const row = rendered.getByTestId('today-warmup')
    expect(row.props.accessibilityLabel).toBe('Warm-up, ~10 min, 15 exercises. Open warm-up.')
    fireEvent.press(row)
    expect(onOpenWarmup).toHaveBeenCalledTimes(1)
    rendered.unmount()

    const none = render(
      <TodayScreen
        {...TODAY}
        workout={{ ...TODAY.workout!, warmup: null }}
        onOpenWarmup={onOpenWarmup}
      />,
      wrap
    )
    expect(none.queryByTestId('today-warmup')).toBeNull()
  })

  it('has no week and one Get Started button before there is a program', () => {
    const onGetStarted = jest.fn()
    const rendered = render(<TodayScreen {...TODAY_NO_PROGRAM} onGetStarted={onGetStarted} />, wrap)
    // The date row keeps its place; only the week on its right is absent
    expect(rendered.queryByTestId('today-week')).toBeNull()
    expect(rendered.getByTestId('today-heading').props.accessibilityLabel).toBe(
      TODAY_NO_PROGRAM.dateLabel
    )
    expect(rendered.queryByTestId('today-up-next')).toBeNull()
    expect(rendered.getByText('Complete your setup')).toBeTruthy()
    fireEvent.press(rendered.getByTestId('today-primary'))
    expect(onGetStarted).toHaveBeenCalledTimes(1)
  })

  it('pauses before the first lift with the first lift next and nothing done', () => {
    const rendered = render(<TodayPausedScreen {...TODAY_PAUSED_AT_START} />, wrap)
    expect(rendered.getByText('0 of 5 exercises · 0 min elapsed')).toBeTruthy()
    expect(rendered.getByTestId('today-paused-next')).toHaveTextContent(/Back Squat/)
    expect(rendered.queryByText(/· Done/)).toBeNull()
  })
})

describe('Program: lock tip, the way back, no finish word', () => {
  const wrap = { wrapper: AllTheProviders }

  it('opens a tip from the lock saying when and why, and closes it on a tap anywhere else', () => {
    const rendered = render(<ProgramScreen {...PROGRAM} week={PROGRAM_LOCKED_WEEK} />, wrap)
    const button = rendered.getByTestId('program-week-lock-button')
    expect(button.props.accessibilityRole).toBe('button')
    expect(button.props.accessibilityLabel).toBe('Why is this week locked?')
    expect(button.props.accessibilityHint).toBe('Shows when it unlocks.')
    expect(button.props.accessibilityState).toMatchObject({ expanded: false })
    // A 44pt target that starts where the title ends (never over it), the glyph 6pt in,
    // pulled back on the other sides so the row keeps its height
    const box = flatStyle(button)
    expect(box.width).toBe(44)
    expect(box.height).toBe(44)
    expect(box.marginVertical).toBe(-15)
    expect(box.marginRight).toBe(-24)
    expect(box.marginLeft ?? 0).toBe(0)
    expect(box.paddingLeft).toBe(6)
    // The title is its own header, so the lock reads as a separate button
    expect(rendered.getByTestId('program-week-title').props.accessibilityRole).toBe('header')
    expect(rendered.queryByTestId('program-week-lock-tip')).toBeNull()

    fireEvent.press(button)
    const tip = rendered.getByTestId('program-week-lock-tip')
    // One sentence: the unlock line stays under the card, so the tip doesn't say it twice
    expect(tip.props.accessibilityLabel).toBe(
      'Each phase builds on the one before, so Sharpen opens once you finish your Train check-in.'
    )
    expect(rendered.getByText('Each phase builds on the one before, so Sharpen opens once you finish your Train check-in.')).toBeTruthy()
    expect(
      rendered.getByTestId('program-week-lock-button').props.accessibilityState
    ).toMatchObject({ expanded: true })
    // The tip floats: the line under the card is still there, nothing moved
    expect(rendered.getByTestId('program-week-locked')).toHaveTextContent(
      'Unlocks after your Train check-in.'
    )
    expectNoForbiddenCopy(rendered)

    fireEvent.press(rendered.getByTestId('program-week-lock-tip-dismiss'))
    expect(rendered.queryByTestId('program-week-lock-tip')).toBeNull()

    // The screen reader's escape gesture closes it too
    fireEvent.press(rendered.getByTestId('program-week-lock-button'))
    act(() => rendered.getByTestId('program-week-lock-tip').props.onAccessibilityEscape())
    expect(rendered.queryByTestId('program-week-lock-tip')).toBeNull()
  })

  it('places the tip under the lock inside the gutters, and over it near the bottom', () => {
    const screen = { width: 402, height: 874 }
    const under = lockTipPlacement({ x: 200, y: 300, width: 44, height: 44 }, screen)
    expect(under).toMatchObject({ origin: 'top', top: 348, width: 280 })
    expect(under.left).toBe(222 - 140)
    // Near the right edge it stays 16pt in
    const right = lockTipPlacement({ x: 380, y: 300, width: 44, height: 44 }, screen)
    expect(right.left).toBe(402 - 16 - 280)
    // On a narrow screen it narrows to the gutters
    const narrow = lockTipPlacement({ x: 10, y: 300, width: 44, height: 44 }, { width: 300, height: 600 })
    expect(narrow).toMatchObject({ width: 268, left: 16 })
    // Low on the screen it opens upwards
    const over = lockTipPlacement({ x: 200, y: 700, width: 44, height: 44 }, screen)
    expect(over).toMatchObject({ origin: 'bottom', bottom: 874 - 700 + 4 })
  })

  it('keeps the tip inside the screen: never taller than the room under or over the lock', () => {
    const screen = { width: 402, height: 874 }
    const under = lockTipPlacement({ x: 200, y: 300, width: 44, height: 44 }, screen)
    expect(under.maxHeight).toBe(874 - 348 - 16)
    const over = lockTipPlacement({ x: 200, y: 700, width: 44, height: 44 }, screen)
    expect(over.maxHeight).toBe(700 - 4 - 16)
  })

  it('sends screen-reader focus back to the lock only after the tip has gone', () => {
    jest.useFakeTimers()
    const focus = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent').mockImplementation(() => {})
    try {
      const rendered = render(<ProgramScreen {...PROGRAM} week={PROGRAM_LOCKED_WEEK} />, wrap)
      // Nothing on mount: the tip was never open
      act(() => jest.advanceTimersByTime(500))
      expect(focus).not.toHaveBeenCalled()
      fireEvent.press(rendered.getByTestId('program-week-lock-button'))
      fireEvent.press(rendered.getByTestId('program-week-lock-tip-dismiss'))
      // While the modal is still closing the event would be dropped
      expect(focus).not.toHaveBeenCalled()
      act(() => jest.advanceTimersByTime(150))
      expect(focus).toHaveBeenCalledTimes(1)
      expect(focus.mock.calls[0][1]).toBe('focus')
    } finally {
      focus.mockRestore()
      jest.useRealTimers()
    }
  })

  it('puts the way back under the title at large text sizes, where one row would not fit', () => {
    // React Native's Jest setup reports a font scale of 2, so both sizes are set here
    const at = (fontScale: number) => {
      const dims = jest
        .spyOn(Dimensions, 'get')
        .mockReturnValue({ width: 375, height: 812, scale: 3, fontScale })
      try {
        const rendered = render(<ProgramScreen {...PROGRAM} week={7} />, wrap)
        expect(rendered.getByTestId('program-this-week')).toBeTruthy()
        return flatStyle(rendered.getByTestId('program-week-head')).flexDirection
      } finally {
        dims.mockRestore()
      }
    }
    expect(at(1)).toBe('row')
    expect(at(1.3)).toBe('column')
  })

  it('puts "Back to this week" at the end of the title row, right under the slider, and Week schedule under the card', () => {
    const rendered = render(<ProgramScreen {...PROGRAM} week={7} />, wrap)
    const tree = screenText(rendered)
    const at = (id: string) => tree.indexOf(`"testID":"${id}"`)
    expect(at('program-season')).toBeGreaterThan(-1)
    expect(at('program-season')).toBeLessThan(at('program-week-title'))
    expect(at('program-week-title')).toBeLessThan(at('program-this-week'))
    expect(at('program-this-week')).toBeLessThan(at('program-sessions'))
    expect(at('program-sessions')).toBeLessThan(at('program-week-locked'))
    expect(at('program-week-locked')).toBeLessThan(at('program-view-week'))
    // On the athlete's own week the row has only the title; its 44pt height is the same
    const home = render(<ProgramScreen {...PROGRAM} />, wrap)
    expect(home.queryByTestId('program-this-week')).toBeNull()
    expect(flatStyle(rendered.getByTestId('program-this-week')).minHeight).toBe(44)
  })

  it('fades the way back in, and just shows it under Reduce Motion', () => {
    const moving = render(<ProgramScreen {...PROGRAM} week={7} />, wrap)
    // The first frame of the fade (the stand-in never re-renders mid-animation)
    expect(flatStyle(moving.getByTestId('program-this-week-fade')).opacity).toBe(0)
    mockReduced.value = true
    const still = render(<ProgramScreen {...PROGRAM} week={7} />, wrap)
    expect(flatStyle(still.getByTestId('program-this-week-fade')).opacity).toBe(1)
  })

  it.each(['basketball', 'soccer', 'track-sprints-jumps', 'swimming'])(
    'writes no "First game" or "First meet" at the end of the %s strip',
    (sport) => {
      const rendered = render(<ProgramScreen sport={sport} {...PROGRAM} />, wrap)
      const text = screenText(rendered)
      expect(text).not.toMatch(/first\s+(game|meet)/i)
      expect(text).toContain('SHARPEN')
      expectNoForbiddenCopy(rendered)
    }
  )
})

describe('Program worst cases', () => {
  const wrap = { wrapper: AllTheProviders }

  it('shows the welcome line and a first week that runs into December, with nothing Done', () => {
    const rendered = render(<ProgramScreen {...PROGRAM_FIRST_WEEK} />, wrap)
    expect(rendered.getByText('Up next · Tomorrow · Lower Body Foundation')).toBeTruthy()
    expect(rendered.getByText('Week 1 · Nov 26 – Dec 2')).toBeTruthy()
    expect(rendered.getByLabelText(/^Mon, Nov 30, Power & Conditioning/)).toBeTruthy()
    expect(rendered.queryByText(/Done/)).toBeNull()
    expectNoForbiddenCopy(rendered)
  })

  it('turns free days into drop targets while a workout is picked up', () => {
    const onDropOnDay = jest.fn()
    const onCancelMove = jest.fn()
    const rendered = render(
      <ProgramWeekScheduleScreen
        {...WEEK_SCHEDULE_MOVING}
        onDropOnDay={onDropOnDay}
        onCancelMove={onCancelMove}
      />,
      wrap
    )
    expect(rendered.getByText('Tap a free day this week to move it.')).toBeTruthy()
    fireEvent.press(rendered.getByTestId('program-week-day-26-drop'))
    expect(onDropOnDay).toHaveBeenCalledWith(expect.objectContaining({ kind: 'drop', date: 26 }))
    fireEvent.press(rendered.getByTestId('program-week-cancel-move'))
    expect(onCancelMove).toHaveBeenCalledTimes(1)
  })

  it('steps the slider with the screen reader, a week at a time, with no total in its value', () => {
    const onShowWeek = jest.fn()
    const rendered = render(<ProgramScreen {...PROGRAM} onShowWeek={onShowWeek} />, wrap)
    const slider = rendered.getByTestId('program-season')
    expect(slider.props.accessibilityActions).toEqual([
      { name: 'increment' },
      { name: 'decrement' },
    ])
    stepSeason(rendered, 'increment')
    expect(onShowWeek).toHaveBeenLastCalledWith(5)
    const stepped = rendered.getByTestId('program-season')
    expect(stepped.props.accessibilityValue.text).toBe('Week 5, Train, locked')
    expect(stepped.props.accessibilityValue.text).not.toMatch(/of \d/)
    stepSeason(rendered, 'decrement')
    stepSeason(rendered, 'decrement')
    expect(onShowWeek).toHaveBeenLastCalledWith(3)
    expect(rendered.getByTestId('program-week-title').props.accessibilityLabel).toBe(
      'Week 3 · Nov 16 – Nov 22'
    )
    // Nothing before week 1
    stepSeason(rendered, 'decrement')
    stepSeason(rendered, 'decrement')
    stepSeason(rendered, 'decrement')
    expect(rendered.getByTestId('program-season').props.accessibilityValue.now).toBe(1)
  })

  it('jumps to the week under a tap on the strip', () => {
    const rendered = render(<ProgramScreen {...PROGRAM} />, wrap)
    // At the default 370pt width, week 1's span starts at 16pt and each of the twelve weeks is ~27pt
    fireEvent.press(rendered.getByTestId('program-season-tap', { includeHiddenElements: true }), {
      nativeEvent: { locationX: 340 },
    })
    expect(rendered.getByTestId('program-season').props.accessibilityValue.now).toBe(12)
  })

  it('takes a sideways drag from the scroll but leaves a vertical one alone', () => {
    // Whether the strip claims a finger that moved (dx, dy) from where it went down
    const claims = (dx: number, dy: number) => {
      const rendered = render(<ProgramScreen {...PROGRAM} />, wrap)
      const capture = rendered.getByTestId('program-season').props
        .onMoveShouldSetResponderCapture as (e: unknown) => boolean
      return capture({
        nativeEvent: { locationX: 100 + dx, touches: [], changedTouches: [] },
        touchHistory: {
          numberActiveTouches: 1,
          indexOfSingleActiveTouch: 0,
          mostRecentTimeStamp: 1,
          touchBank: [
            {
              touchActive: true,
              startPageX: 100,
              startPageY: 100,
              startTimeStamp: 0,
              currentPageX: 100 + dx,
              currentPageY: 100 + dy,
              currentTimeStamp: 1,
              previousPageX: 100,
              previousPageY: 100,
              previousTimeStamp: 0,
            },
          ],
        },
      })
    }
    expect(claims(3, 30)).toBe(false)
    expect(claims(20, 30)).toBe(false)
    expect(claims(4, 1)).toBe(false)
    expect(claims(30, 5)).toBe(true)
    expect(claims(-30, 5)).toBe(true)
  })

  it('opens a scrubbed week: its own schedule, its sessions, and a way back to this week', () => {
    const onOpenWeekSchedule = jest.fn()
    const rendered = render(
      <ProgramScreen {...PROGRAM} week={7} onOpenWeekSchedule={onOpenWeekSchedule} />,
      wrap
    )
    expect(rendered.getByTestId('program-week-title').props.accessibilityLabel).toBe(
      'Week 7 · Dec 14 – Dec 20, locked'
    )
    fireEvent.press(rendered.getByTestId('program-view-week'))
    expect(onOpenWeekSchedule).toHaveBeenCalledWith(7)
    expect(rendered.getByText('Back to this week')).toBeTruthy()
  })

  it('brings the slider home from "Back to this week" and from the Program tab', () => {
    const onSelectTab = jest.fn()
    const rendered = render(<ProgramScreen {...PROGRAM} onSelectTab={onSelectTab} />, wrap)
    const step = () => stepSeason(rendered, 'increment')
    step()
    step()
    expect(rendered.getByTestId('program-week-title').props.accessibilityLabel).toBe(
      'Week 6 · Dec 7 – Dec 13, locked'
    )
    fireEvent.press(rendered.getByText('Back to this week'))
    expect(rendered.getByTestId('program-week-title').props.accessibilityLabel).toBe(
      'This week · Nov 23 – Nov 29'
    )
    expect(rendered.queryByText('Back to this week')).toBeNull()
    step()
    fireEvent.press(rendered.getByTestId('tab-program'))
    expect(onSelectTab).toHaveBeenCalledWith('program')
    expect(rendered.getByTestId('program-season').props.accessibilityValue.now).toBe(4)
  })

  it('marks a locked week: lock glyph in the words, one line naming the check-in, muted rows that still open', () => {
    const theme = sportTheme('basketball', 'whiteboard')
    const onOpenSession = jest.fn()
    const rendered = render(
      <ProgramScreen
        sport="basketball"
        scheme="whiteboard"
        {...PROGRAM}
        week={PROGRAM_LOCKED_WEEK}
        onOpenSession={onOpenSession}
      />,
      wrap
    )
    expect(rendered.getByTestId('program-week-title').props.accessibilityLabel).toBe(
      'Week 9 · Dec 28 – Jan 3, locked'
    )
    const lock = rendered.getByTestId('program-week-lock', { includeHiddenElements: true })
    // The words colour, never the marker
    expect(String(lock.props.stroke ?? lock.props.color)).toBe(theme.ink.hex)
    expect(String(lock.props.stroke ?? lock.props.color)).not.toBe(theme.marker.hex)
    expect(rendered.getByTestId('program-week-locked')).toHaveTextContent(
      'Unlocks after your Train check-in.'
    )
    expect(rendered.getByTestId('program-season').props.accessibilityValue.text).toBe(
      'Week 9, Sharpen, locked'
    )
    const row = rendered.getByLabelText(
      'Mon, Dec 28, Lower Body Foundation, 45 min · 5 exercises, locked. Open workout.'
    )
    expect(flatStyle(rendered.getByText('Lower Body Foundation')).opacity).toBe(0.72)
    fireEvent.press(row)
    expect(onOpenSession).toHaveBeenCalledWith('t-9-1')
    expectNoForbiddenCopy(rendered)
  })

  it('wraps the longest names inside their rows', () => {
    const rendered = render(<ProgramScreen {...PROGRAM_LONGEST_NAMES} />, wrap)
    const name = rendered.getByText('Total Body Power, Conditioning & Single-Leg Stability')
    expect(name.props.numberOfLines).toBe(2)
    expect(rendered.getByText('Upper Body Push/Pull Strength & Anti-Rotation Core')).toBeTruthy()
  })

  it('cross-fades a tap on the strip, and just swaps a screen-reader step or under Reduce Motion', () => {
    const rendered = render(<ProgramScreen {...PROGRAM} />, wrap)
    const titles = () =>
      rendered.getAllByTestId('program-week-title', { includeHiddenElements: true })
    fireEvent.press(rendered.getByTestId('program-season-tap', { includeHiddenElements: true }), {
      nativeEvent: { locationX: 340 },
    })
    // The week it left fades out above, hidden from touch and the screen reader
    expect(titles()).toHaveLength(2)
    expect(rendered.getAllByTestId('program-week-title')).toHaveLength(1)
    // A step from the screen reader (or the arrow keys) swaps with no fade
    stepSeason(rendered, 'decrement')
    expect(titles()).toHaveLength(1)

    mockReduced.value = true
    const still = render(<ProgramScreen {...PROGRAM} />, wrap)
    fireEvent.press(still.getByTestId('program-season-tap', { includeHiddenElements: true }), {
      nativeEvent: { locationX: 340 },
    })
    expect(
      still.getAllByTestId('program-week-title', { includeHiddenElements: true })
    ).toHaveLength(1)
  })

  it('clips the week fading out to the height of the week coming in, then stops clipping', () => {
    jest.useFakeTimers()
    try {
      clipsTheLeavingWeek()
    } finally {
      jest.useRealTimers()
    }
  })

  function clipsTheLeavingWeek() {
    const rendered = render(<ProgramScreen {...PROGRAM} />, wrap)
    const frames = () => rendered.getAllByTestId('cross-fade', { includeHiddenElements: true })
    const overflow = (node: { props: { style?: StyleProp<ViewStyle> } }) =>
      StyleSheet.flatten(node.props.style)?.overflow
    expect(frames().map(overflow)).toEqual(['visible', 'visible'])
    fireEvent.press(rendered.getByTestId('program-season-tap', { includeHiddenElements: true }), {
      nativeEvent: { locationX: 340 },
    })
    // While the old week fades out over the new one, the frame (sized by the
    // week coming in, the one layer in the flow) hides what spills past it
    expect(
      rendered.getAllByTestId('cross-fade-leaving', { includeHiddenElements: true })
    ).toHaveLength(2)
    expect(frames().map(overflow)).toEqual(['hidden', 'hidden'])
    act(() => jest.advanceTimersByTime(500))
    expect(
      rendered.queryAllByTestId('cross-fade-leaving', { includeHiddenElements: true })
    ).toHaveLength(0)
    expect(frames().map(overflow)).toEqual(['visible', 'visible'])
  }

  it('shows no lock on an open week', () => {
    const rendered = render(<ProgramScreen {...PROGRAM} week={2} />, wrap)
    expect(rendered.getByTestId('program-week-title').props.accessibilityLabel).toBe(
      'Week 2 · Nov 9 – Nov 15'
    )
    expect(rendered.queryByTestId('program-week-lock', { includeHiddenElements: true })).toBeNull()
    expect(rendered.queryByTestId('program-week-locked')).toBeNull()
  })

  it('points to the Week view when the week has no free day on this month', () => {
    const onChangeView = jest.fn()
    const onCancelMove = jest.fn()
    const rendered = render(
      <ProgramMonthScreen
        {...MONTH_MOVING_NO_FREE_DAY}
        onChangeView={onChangeView}
        onCancelMove={onCancelMove}
      />,
      wrap
    )
    expect(rendered.getByTestId('program-month-move-hint')).toHaveTextContent(
      'No free day this week in November.'
    )
    const action = rendered.getByTestId('program-month-move-in-week')
    expect(action).toHaveTextContent('Use the Week view')
    expect(action.props.accessibilityLabel).toBe('Move Power & Conditioning in the Week view')
    fireEvent.press(action)
    expect(onChangeView).toHaveBeenCalledWith('week')
    fireEvent.press(rendered.getByTestId('program-month-cancel-move'))
    expect(onCancelMove).toHaveBeenCalledTimes(1)
  })

  it('reschedules on the month: Reschedule picks the workout up, a free date takes it', () => {
    const onReschedule = jest.fn()
    const idle = render(
      <ProgramMonthScreen
        {...MONTH}
        selected={{ ...MONTH.selected!, canMove: true }}
        onReschedule={onReschedule}
      />,
      wrap
    )
    fireEvent.press(idle.getByTestId('program-month-reschedule'))
    expect(onReschedule).toHaveBeenCalledTimes(1)
    expect(idle.queryByTestId('program-month-drop-26')).toBeNull()
    idle.unmount()

    const onDropOnDate = jest.fn()
    const onCancelMove = jest.fn()
    const onSelectDate = jest.fn()
    const moving = render(
      <ProgramMonthScreen
        {...MONTH_MOVING}
        onDropOnDate={onDropOnDate}
        onCancelMove={onCancelMove}
        onSelectDate={onSelectDate}
      />,
      wrap
    )
    expect(moving.getByTestId('program-month-move-hint')).toHaveTextContent(
      'Tap a free day this week (Sun–Sat) to move it.'
    )
    expect(moving.queryByTestId('program-month-reschedule')).toBeNull()
    expect(moving.getByTestId('program-month-drop-26').props.accessibilityLabel).toBe(
      'Move Lower Body Foundation to Thu, Nov 26'
    )
    fireEvent.press(moving.getByTestId('program-month-drop-26'))
    expect(onDropOnDate).toHaveBeenCalledWith(26)
    // A date with a session can't be picked while moving, and a past date isn't a drop
    fireEvent.press(moving.getByTestId('program-month-date-27'))
    expect(onSelectDate).not.toHaveBeenCalled()
    expect(moving.queryByTestId('program-month-drop-19')).toBeNull()
    // A free day in the next week isn't a drop: a workout only moves within its week
    expect(moving.queryByTestId('program-month-drop-29')).toBeNull()
    fireEvent.press(moving.getByTestId('program-month-cancel-move'))
    expect(onCancelMove).toHaveBeenCalledTimes(1)
  })

  it('offers no Reschedule for a workout that cannot move', () => {
    const rendered = render(
      <ProgramMonthScreen {...MONTH} selected={{ ...MONTH.selected!, canMove: false }} />,
      wrap
    )
    expect(rendered.queryByTestId('program-month-reschedule')).toBeNull()
  })

  it('shows no selected-day card in a month with nothing left to do', () => {
    const rendered = render(<ProgramMonthScreen {...MONTH} today={null} selected={null} />, wrap)
    expect(rendered.queryByTestId('program-month-selected-day')).toBeNull()
    expect(rendered.getByTestId('program-month-date-25').props.accessibilityLabel).toBe(
      'Wed, Nov 25'
    )
  })
})
