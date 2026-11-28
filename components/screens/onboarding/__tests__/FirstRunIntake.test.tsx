import React from 'react'
import { StyleSheet, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import { fireEvent, render } from '@testing-library/react-native'
import { TamaguiProvider } from 'tamagui'
import config from '../../../../tamagui.config'
import {
  AGE_GROUP_CHOICES,
  DEFAULT_TRAINING_DAYS,
  YEARS_CHOICES,
  formatSeasonDate,
} from '../../../../lib/firstRun'
import { ALL_SPORTS, MUTED_ALPHA, sportTheme, type Scheme } from '../../../../lib/sportTokens'
import { hexWithAlpha } from '../../../system'
import { FirstRunAboutScreen } from '../FirstRunAboutScreen'
import { FirstRunDaysScreen, TRAINING_WEEKDAYS } from '../FirstRunDaysScreen'
import { FirstRunSeasonScreen } from '../FirstRunSeasonScreen'
import { FirstRunSportScreen, SPORT_DISPLAY_NAMES } from '../FirstRunSportScreen'

jest.mock('react-native-reanimated', () => jest.requireActual('../../../../jest/reanimatedMock'))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))

jest.mock('../../../../hooks/useReducedMotion', () => ({
  useReducedMotion: () => false,
}))

jest.mock('../../../sport-icon/SportIcon', () => {
  const ReactActual = require('react')
  const { View } = require('react-native')
  return {
    SportIcon: ({ name, testID }: { name: string; testID?: string }) =>
      ReactActual.createElement(View, { testID: testID ?? `sport-icon-${name}` }),
  }
})

const AllTheProviders = ({ children }: { children: React.ReactNode }) => (
  <TamaguiProvider config={config}>{children}</TamaguiProvider>
)

function flatStyle(node: { props: { style?: unknown } }): ViewStyle & TextStyle {
  return (StyleSheet.flatten(node.props.style as StyleProp<ViewStyle>) ?? {}) as ViewStyle &
    TextStyle
}

function isChecked(node: { props: Record<string, unknown> }): unknown {
  const state = node.props.accessibilityState as
    | { checked?: unknown; selected?: unknown }
    | undefined
  return node.props['aria-checked'] ?? state?.checked ?? state?.selected
}

function isDisabled(node: { props: Record<string, unknown> }): unknown {
  const state = node.props.accessibilityState as { disabled?: unknown } | undefined
  return node.props['aria-disabled'] ?? state?.disabled
}

function collectText(node: unknown): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(collectText).join(' ')
  if (node && typeof node === 'object' && 'children' in node) {
    return collectText((node as { children?: unknown }).children)
  }
  return ''
}

const FORBIDDEN_PATTERNS: readonly RegExp[] = [
  /\b1[23]\s*weeks\b/i,
  /\b8\s*weeks\b/i,
  /\$35\b/,
  /\b[GS]PP\b/,
  /\bSSP\b/,
]

function expectNoForbiddenCopy(tree: unknown) {
  const text = collectText(tree)
  for (const pattern of FORBIDDEN_PATTERNS) {
    expect(text).not.toMatch(pattern)
  }
}

const SCHEMES: readonly Scheme[] = ['chalkboard', 'whiteboard']

describe('First Run Intake (Steps 1–4)', () => {
  it.each(SCHEMES)(
    'renders Steps 1–4 on boardSurface with safe-area padding, tabular step indicators, and neutral CTA on %s',
    (scheme) => {
      const theme = sportTheme('basketball', scheme)

      const step1 = render(
        <FirstRunSportScreen
          sport="basketball"
          scheme={scheme}
          onSelectSport={jest.fn()}
          onContinue={jest.fn()}
        />,
        { wrapper: AllTheProviders },
      )
      expect(flatStyle(step1.getByTestId('first-run-sport-screen')).backgroundColor).toBe(
        theme.boardSurface.hex,
      )
      expect(flatStyle(step1.getByTestId('first-run-header')).paddingTop).toBe(44 + 12)
      expect(flatStyle(step1.getByTestId('first-run-footer')).paddingBottom).toBe(34 + 16)
      expect(step1.getByTestId('first-run-scroll').props.keyboardShouldPersistTaps).toBe('handled')
      expect(step1.getByTestId('first-run-step').props.children).toBe('1 of 5')
      expect(flatStyle(step1.getByTestId('first-run-step')).fontVariant).toEqual(['tabular-nums'])
      const step1CtaStyle = flatStyle(step1.getByTestId('first-run-primary-cta'))
      expect(step1CtaStyle.backgroundColor).toBe(theme.button.hex)
      expect(step1CtaStyle.backgroundColor).not.toBe(theme.marker.hex)
      expectNoForbiddenCopy(step1.toJSON())
      step1.unmount()

      const step2 = render(
        <FirstRunSeasonScreen
          sport="basketball"
          scheme={scheme}
          seasonStart="2027-05-15"
          onChangeSeasonStart={jest.fn()}
          onContinue={jest.fn()}
          onBack={jest.fn()}
        />,
        { wrapper: AllTheProviders },
      )
      expect(flatStyle(step2.getByTestId('first-run-season-screen')).backgroundColor).toBe(
        theme.boardSurface.hex,
      )
      expect(step2.getByTestId('first-run-step').props.children).toBe('2 of 5')
      expect(flatStyle(step2.getByTestId('first-run-primary-cta')).backgroundColor).toBe(
        theme.button.hex,
      )
      expectNoForbiddenCopy(step2.toJSON())
      step2.unmount()

      const step3 = render(
        <FirstRunDaysScreen
          sport="basketball"
          scheme={scheme}
          trainingDays={DEFAULT_TRAINING_DAYS}
          onChangeTrainingDays={jest.fn()}
          onContinue={jest.fn()}
          onBack={jest.fn()}
        />,
        { wrapper: AllTheProviders },
      )
      expect(flatStyle(step3.getByTestId('first-run-days-screen')).backgroundColor).toBe(
        theme.boardSurface.hex,
      )
      expect(step3.getByTestId('first-run-step').props.children).toBe('3 of 5')
      expect(flatStyle(step3.getByTestId('first-run-primary-cta')).backgroundColor).toBe(
        theme.button.hex,
      )
      expectNoForbiddenCopy(step3.toJSON())
      step3.unmount()

      const step4 = render(
        <FirstRunAboutScreen
          sport="basketball"
          scheme={scheme}
          ageGroup="18-35"
          years="1-2"
          onSelectAgeGroup={jest.fn()}
          onSelectYears={jest.fn()}
          onContinue={jest.fn()}
          onBack={jest.fn()}
        />,
        { wrapper: AllTheProviders },
      )
      expect(flatStyle(step4.getByTestId('first-run-about-screen')).backgroundColor).toBe(
        theme.boardSurface.hex,
      )
      expect(step4.getByTestId('first-run-step').props.children).toBe('4 of 5')
      expect(flatStyle(step4.getByTestId('first-run-primary-cta')).backgroundColor).toBe(
        theme.button.hex,
      )
      expectNoForbiddenCopy(step4.toJSON())
      step4.unmount()
    },
  )

  describe('Step 1: FirstRunSportScreen', () => {
    it('renders all 27 sports inside a radiogroup, styles selected row with marker border/label (never filled), and fires onSelectSport', () => {
      const onSelectSport = jest.fn()
      const onContinue = jest.fn()
      const theme = sportTheme('basketball', 'chalkboard')
      const wordsHex = theme.chalk.hex

      const { getByTestId, getByLabelText } = render(
        <FirstRunSportScreen
          sport="basketball"
          scheme="chalkboard"
          onSelectSport={onSelectSport}
          onContinue={onContinue}
        />,
        { wrapper: AllTheProviders },
      )

      const searchInput = getByLabelText('Search sports')
      const searchStyle = flatStyle(searchInput)
      expect(searchStyle.minHeight).toBeGreaterThanOrEqual(48)
      expect(searchStyle.borderColor).toBe(hexWithAlpha(wordsHex, MUTED_ALPHA))

      expect(getByTestId('sport-radio-group').props.role).toBe('radiogroup')
      for (const slug of ALL_SPORTS) {
        expect(getByTestId(`sport-row-${slug}`)).toBeTruthy()
        expect(getByTestId(`sport-row-${slug}-label`).props.children).toBe(
          SPORT_DISPLAY_NAMES[slug],
        )
      }

      const selectedRow = getByTestId('sport-row-basketball')
      expect(selectedRow.props.role).toBe('radio')
      expect(isChecked(selectedRow)).toBe(true)
      const selectedStyle = flatStyle(selectedRow)
      expect(selectedStyle.minHeight).toBeGreaterThanOrEqual(48)
      expect(selectedStyle.borderWidth).toBe(2)
      expect(selectedStyle.borderColor).toBe(theme.marker.hex)
      expect(selectedStyle.backgroundColor).toBe('transparent')
      expect(flatStyle(getByTestId('sport-row-basketball-label')).color).toBe(theme.marker.hex)

      const soccerRow = getByTestId('sport-row-soccer')
      expect(isChecked(soccerRow)).toBe(false)
      fireEvent.press(soccerRow)
      expect(onSelectSport).toHaveBeenCalledWith('soccer')

      fireEvent.press(getByTestId('first-run-primary-cta'))
      expect(onContinue).toHaveBeenCalledTimes(1)
    })

    it('filters sports via search input and shows plain Supporting empty state', () => {
      const { getByTestId, queryByTestId, getByText } = render(
        <FirstRunSportScreen
          sport="basketball"
          scheme="whiteboard"
          onSelectSport={jest.fn()}
          onContinue={jest.fn()}
        />,
        { wrapper: AllTheProviders },
      )

      const searchInput = getByTestId('sport-search-input')
      fireEvent.changeText(searchInput, 'swim')
      expect(getByTestId('sport-row-swimming')).toBeTruthy()
      expect(queryByTestId('sport-row-basketball')).toBeNull()

      fireEvent.changeText(searchInput, 'no-such-sport-xyz')
      expect(queryByTestId('sport-radio-group')).toBeNull()
      expect(getByText('No sports match that search.')).toBeTruthy()

      fireEvent.changeText(searchInput, '')
      expect(getByTestId('sport-row-basketball')).toBeTruthy()
    })
  })

  describe('Step 2: FirstRunSeasonScreen', () => {
    it('adapts question to firstEvent (game vs meet), steps date without week-count chips, and toggles No set season', () => {
      const onChangeSeasonStart = jest.fn()
      const onBack = jest.fn()

      const { getByTestId, getByText, queryByTestId, rerender, toJSON } = render(
        <FirstRunSeasonScreen
          sport="basketball"
          scheme="chalkboard"
          seasonStart="2027-05-15"
          onChangeSeasonStart={onChangeSeasonStart}
          onContinue={jest.fn()}
          onBack={onBack}
        />,
        { wrapper: AllTheProviders },
      )

      expect(getByTestId('first-run-title').props.children).toBe('When is your first game?')
      expect(getByTestId('season-date-display').props.children).toBe(formatSeasonDate('2027-05-15'))
      expect(flatStyle(getByTestId('season-date-display')).fontVariant).toEqual(['tabular-nums'])

      // Verify zero week-count chips appear anywhere on Step 2.
      expect(collectText(toJSON())).not.toMatch(/\b\d+\s*weeks\b/i)
      expectNoForbiddenCopy(toJSON())

      // Step buttons meet 44pt minimum and update month/day.
      expect(flatStyle(getByTestId('season-month-next')).minHeight).toBeGreaterThanOrEqual(44)
      expect(flatStyle(getByTestId('season-month-next')).minWidth).toBeGreaterThanOrEqual(44)
      expect(flatStyle(getByTestId('season-day-next')).minHeight).toBeGreaterThanOrEqual(44)

      fireEvent.press(getByTestId('season-month-next'))
      expect(onChangeSeasonStart).toHaveBeenLastCalledWith('2027-06-15')

      fireEvent.press(getByTestId('season-day-next'))
      expect(onChangeSeasonStart).toHaveBeenLastCalledWith('2027-05-16')

      fireEvent.press(getByTestId('season-choice-none'))
      expect(onChangeSeasonStart).toHaveBeenLastCalledWith(null)

      fireEvent.press(getByTestId('first-run-back'))
      expect(onBack).toHaveBeenCalledTimes(1)

      // Rerender with track (first meet) and null seasonStart ("No set season").
      rerender(
        <FirstRunSeasonScreen
          sport="track-sprints-jumps"
          scheme="chalkboard"
          seasonStart={null}
          defaultDate="2027-05-15"
          onChangeSeasonStart={onChangeSeasonStart}
          onContinue={jest.fn()}
          onBack={onBack}
        />,
      )

      expect(getByText('When is your first meet?')).toBeTruthy()
      expect(queryByTestId('season-date-card')).toBeNull()
      expect(isChecked(getByTestId('season-choice-none'))).toBe(true)
      expect(isChecked(getByTestId('season-choice-date'))).toBe(false)

      fireEvent.press(getByTestId('season-choice-date'))
      expect(onChangeSeasonStart).toHaveBeenLastCalledWith('2027-05-15')
    })
  })

  describe('Step 3: FirstRunDaysScreen', () => {
    it('toggles training days with marker border/label (no filled marker button) and disables CTA at 0 days', () => {
      const onChangeTrainingDays = jest.fn()
      const onContinue = jest.fn()
      const theme = sportTheme('soccer', 'chalkboard')

      const { getByTestId, getByLabelText, rerender } = render(
        <FirstRunDaysScreen
          sport="soccer"
          scheme="chalkboard"
          trainingDays={[1, 3, 5]}
          onChangeTrainingDays={onChangeTrainingDays}
          onContinue={onContinue}
        />,
        { wrapper: AllTheProviders },
      )

      for (const item of TRAINING_WEEKDAYS) {
        const btn = getByLabelText(item.full)
        expect(btn.props.accessibilityRole).toBe('button')
        const style = flatStyle(btn)
        expect(style.minHeight).toBeGreaterThanOrEqual(48)
        expect(style.minWidth).toBeGreaterThanOrEqual(44)
        expect(style.backgroundColor).toBe('transparent')
      }

      const monday = getByTestId('day-toggle-1')
      expect(monday.props['aria-pressed']).toBe(true)
      expect(flatStyle(monday).borderWidth).toBe(2)
      expect(flatStyle(monday).borderColor).toBe(theme.marker.hex)
      expect(flatStyle(getByTestId('day-toggle-1-label')).color).toBe(theme.marker.hex)

      const tuesday = getByTestId('day-toggle-2')
      expect(tuesday.props['aria-pressed']).toBe(false)
      expect(getByTestId('training-days-summary').props.children).toBe('3 days a week')
      expect(flatStyle(getByTestId('training-days-summary')).fontVariant).toEqual(['tabular-nums'])

      fireEvent.press(tuesday)
      expect(onChangeTrainingDays).toHaveBeenLastCalledWith([1, 2, 3, 5])

      fireEvent.press(monday)
      expect(onChangeTrainingDays).toHaveBeenLastCalledWith([3, 5])

      fireEvent.press(getByTestId('first-run-primary-cta'))
      expect(onContinue).toHaveBeenCalledTimes(1)

      // 0 days selected disables the primary CTA.
      rerender(
        <FirstRunDaysScreen
          sport="soccer"
          scheme="chalkboard"
          trainingDays={[]}
          onChangeTrainingDays={onChangeTrainingDays}
          onContinue={onContinue}
        />,
      )
      expect(getByTestId('training-days-summary').props.children).toBe(
        'Select at least 1 day to continue',
      )
      expect(isDisabled(getByTestId('first-run-primary-cta'))).toBe(true)
      fireEvent.press(getByTestId('first-run-primary-cta'))
      expect(onContinue).toHaveBeenCalledTimes(1)
    })
  })

  describe('Step 4: FirstRunAboutScreen', () => {
    it('renders AGE_GROUP_CHOICES and YEARS_CHOICES in separate radiogroups and enforces both selections', () => {
      const onSelectAgeGroup = jest.fn()
      const onSelectYears = jest.fn()
      const onContinue = jest.fn()

      const { getByTestId, rerender } = render(
        <FirstRunAboutScreen
          sport="basketball"
          scheme="whiteboard"
          ageGroup={undefined}
          years={undefined}
          onSelectAgeGroup={onSelectAgeGroup}
          onSelectYears={onSelectYears}
          onContinue={onContinue}
        />,
        { wrapper: AllTheProviders },
      )

      expect(getByTestId('about-age-group').props.role).toBe('radiogroup')
      expect(getByTestId('about-years-group').props.role).toBe('radiogroup')

      for (const choice of AGE_GROUP_CHOICES) {
        expect(getByTestId(`age-choice-${choice.value}`)).toBeTruthy()
      }
      for (const choice of YEARS_CHOICES) {
        expect(getByTestId(`years-choice-${choice.value}`)).toBeTruthy()
      }

      // Disabled until both ageGroup and years are chosen.
      expect(isDisabled(getByTestId('first-run-primary-cta'))).toBe(true)
      fireEvent.press(getByTestId('first-run-primary-cta'))
      expect(onContinue).not.toHaveBeenCalled()

      fireEvent.press(getByTestId('age-choice-18-35'))
      expect(onSelectAgeGroup).toHaveBeenCalledWith('18-35')

      fireEvent.press(getByTestId('years-choice-3+'))
      expect(onSelectYears).toHaveBeenCalledWith('3+')

      rerender(
        <FirstRunAboutScreen
          sport="basketball"
          scheme="whiteboard"
          ageGroup="18-35"
          years="3+"
          onSelectAgeGroup={onSelectAgeGroup}
          onSelectYears={onSelectYears}
          onContinue={onContinue}
        />,
      )

      expect(isChecked(getByTestId('age-choice-18-35'))).toBe(true)
      expect(isChecked(getByTestId('years-choice-3+'))).toBe(true)
      expect(isDisabled(getByTestId('first-run-primary-cta'))).toBe(false)

      fireEvent.press(getByTestId('first-run-primary-cta'))
      expect(onContinue).toHaveBeenCalledTimes(1)
    })
  })
})
