import React from 'react'
import { StyleSheet, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import { fireEvent, render } from '@testing-library/react-native'
import { TamaguiProvider } from 'tamagui'
import config from '../../../../tamagui.config'
import { sportTheme, type Scheme } from '../../../../lib/sportTokens'
import { SAMPLE_MAXES } from '../maxes'
import { MaxSheet } from '../MaxSheet'
import { ProfileScreen, initialsOf } from '../ProfileScreen'
import { SettingsScreen } from '../SettingsScreen'
import { TrainingScienceScreen } from '../TrainingScienceScreen'
import { UnderstandingNumbersScreen, workingLoad } from '../UnderstandingNumbersScreen'

jest.mock('react-native-reanimated', () => jest.requireActual('../../../../jest/reanimatedMock'))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))

jest.mock('../../../../hooks/useReducedMotion', () => ({
  useReducedMotion: () => true,
}))

const AllTheProviders = ({ children }: { children: React.ReactNode }) => (
  <TamaguiProvider config={config}>{children}</TamaguiProvider>
)

function flatStyle(node: { props: { style?: unknown } }): ViewStyle & TextStyle {
  return (StyleSheet.flatten(node.props.style as StyleProp<ViewStyle>) ?? {}) as ViewStyle & TextStyle
}

/** Boards on screen: SportBoard is the only element read aloud as an image. */
function boardsOf(rendered: ReturnType<typeof render>) {
  return rendered.UNSAFE_root.findAll(
    (node) => typeof node.type === 'string' && node.props.accessibilityRole === 'image',
  )
}

const SCHEMES: readonly Scheme[] = ['chalkboard', 'whiteboard']
const FORBIDDEN = [/\b1[23]\s*weeks\b/i, /\$35\b/, /\b[GS]PP\b/, /\bSSP\b/]

function expectNoForbiddenCopy(rendered: ReturnType<typeof render>) {
  const text = JSON.stringify(rendered.toJSON())
  for (const pattern of FORBIDDEN) {
    expect(text).not.toMatch(pattern)
  }
}

describe('ProfileScreen', () => {
  it('derives initials from the name', () => {
    expect(initialsOf('Jordan Lee')).toBe('JL')
    expect(initialsOf('  Sam  ')).toBe('S')
  })

  it.each(SCHEMES)('shows the athlete, maxes, learn and settings rows, and Sign out as text on %s', (scheme) => {
    const theme = sportTheme('basketball', scheme)
    const onEditMax = jest.fn()
    const onOpenTrainingScience = jest.fn()
    const onOpenSettings = jest.fn()
    const onSignOut = jest.fn()
    const rendered = render(
      <ProfileScreen
        sport="basketball"
        scheme={scheme}
        onEditMax={onEditMax}
        onOpenTrainingScience={onOpenTrainingScience}
        onOpenSettings={onOpenSettings}
        onSignOut={onSignOut}
      />,
      { wrapper: AllTheProviders },
    )

    expect(flatStyle(rendered.getByTestId('profile')).backgroundColor).toBe(theme.instrumentBackground.hex)
    expect(boardsOf(rendered)).toHaveLength(0)
    expect(rendered.getByText('Jordan Lee')).toBeTruthy()
    expect(rendered.getByTestId('profile-sport-value').props.children).toBe('Basketball')
    expect(rendered.getByTestId('profile-phase-value').props.children).toBe('Build')
    expect(rendered.getByTestId('profile-week-value').props.children).toBe('4')
    expect(rendered.getByTestId('profile-training-value').props.children).toBe('3 a week')
    expect(rendered.getByTestId('profile-experience-value').props.children).toBe('1–2 years')

    expect(rendered.getByText('Back squat')).toBeTruthy()
    const squatValue = rendered.getByTestId('profile-max-back_squat-value')
    expect(squatValue.props.children).toBe('135 lb')
    expect(flatStyle(squatValue).fontVariant).toEqual(['tabular-nums'])
    fireEvent.press(rendered.getByTestId('profile-max-back_squat'))
    expect(onEditMax).toHaveBeenCalledWith('back_squat')

    expect(rendered.getByText('Understand your program')).toBeTruthy()
    fireEvent.press(rendered.getByTestId('profile-training-science'))
    expect(onOpenTrainingScience).toHaveBeenCalledTimes(1)
    fireEvent.press(rendered.getByTestId('profile-app-settings'))
    expect(onOpenSettings).toHaveBeenCalledTimes(1)

    const signOut = rendered.getByTestId('profile-sign-out')
    expect(flatStyle(signOut).backgroundColor).toBe('transparent')
    expect(flatStyle(signOut).borderWidth).toBe(0)
    expect(flatStyle(signOut).minHeight).toBeGreaterThanOrEqual(44)
    fireEvent.press(signOut)
    expect(onSignOut).toHaveBeenCalledTimes(1)

    // No filled button face anywhere on Profile.
    const filled = rendered
      .UNSAFE_root.findAll((node) => typeof node.type === 'string' && node.props.accessibilityRole === 'button')
      .filter((node) => flatStyle(node).backgroundColor === theme.button.hex)
    expect(filled).toHaveLength(0)

    expect(rendered.getByTestId('tab-profile').props.accessibilityState).toMatchObject({ selected: true })
    expectNoForbiddenCopy(rendered)
  })
})

describe('MaxSheet', () => {
  it.each(SCHEMES)('edits the Back squat max with 5 lb steps and one neutral Save on %s', (scheme) => {
    const theme = sportTheme('basketball', scheme)
    const onChangeValue = jest.fn()
    const onSave = jest.fn()
    const onOpenChange = jest.fn()
    const rendered = render(
      <MaxSheet
        open
        onOpenChange={onOpenChange}
        sport="basketball"
        scheme={scheme}
        lift={SAMPLE_MAXES[0]}
        value={135}
        onChangeValue={onChangeValue}
        onSave={onSave}
      />,
      { wrapper: AllTheProviders },
    )

    expect(rendered.getByText('Back squat 1RM')).toBeTruthy()
    expect(boardsOf(rendered)).toHaveLength(0)
    const value = rendered.getByTestId('max-sheet-value')
    expect(value.props.children).toBe('135')
    expect(flatStyle(value).fontVariant).toEqual(['tabular-nums'])

    fireEvent.press(rendered.getByTestId('max-sheet-increase'))
    expect(onChangeValue).toHaveBeenLastCalledWith(140)
    fireEvent.press(rendered.getByTestId('max-sheet-decrease'))
    expect(onChangeValue).toHaveBeenLastCalledWith(130)
    expect(flatStyle(rendered.getByTestId('max-sheet-increase')).backgroundColor).toBe('transparent')
    expect(flatStyle(rendered.getByTestId('max-sheet-increase')).minHeight).toBeGreaterThanOrEqual(44)

    const save = rendered.getByTestId('max-sheet-save')
    expect(flatStyle(save).backgroundColor).toBe(theme.button.hex)
    fireEvent.press(save)
    expect(onSave).toHaveBeenCalledTimes(1)

    fireEvent.press(rendered.getByTestId('max-sheet-close'))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('stops decreasing at zero and will not save it', () => {
    const onChangeValue = jest.fn()
    const onSave = jest.fn()
    const rendered = render(
      <MaxSheet
        open
        onOpenChange={jest.fn()}
        sport="basketball"
        scheme="chalkboard"
        lift={SAMPLE_MAXES[0]}
        value={0}
        onChangeValue={onChangeValue}
        onSave={onSave}
      />,
      { wrapper: AllTheProviders },
    )
    fireEvent.press(rendered.getByTestId('max-sheet-decrease'))
    expect(onChangeValue).not.toHaveBeenCalled()
    const save = rendered.getByTestId('max-sheet-save')
    expect(save.props.accessibilityState).toMatchObject({ disabled: true })
    fireEvent.press(save)
    expect(onSave).not.toHaveBeenCalled()
  })

  it('does not step a 5 lb max down to zero', () => {
    const onChangeValue = jest.fn()
    const rendered = render(
      <MaxSheet
        open
        onOpenChange={jest.fn()}
        sport="basketball"
        scheme="chalkboard"
        lift={SAMPLE_MAXES[0]}
        value={5}
        onChangeValue={onChangeValue}
      />,
      { wrapper: AllTheProviders },
    )
    fireEvent.press(rendered.getByTestId('max-sheet-decrease'))
    expect(onChangeValue).not.toHaveBeenCalled()
  })
})

describe('TrainingScienceScreen', () => {
  it.each(SCHEMES)('names the phases Build, Train, Sharpen with no phase fill on %s', (scheme) => {
    const theme = sportTheme('basketball', scheme)
    const onOpenNumbers = jest.fn()
    const rendered = render(
      <TrainingScienceScreen sport="basketball" scheme={scheme} onOpenNumbers={onOpenNumbers} />,
      { wrapper: AllTheProviders },
    )

    expect(flatStyle(rendered.getByTestId('training-science')).backgroundColor).toBe(
      theme.instrumentBackground.hex,
    )
    expect(boardsOf(rendered)).toHaveLength(0)
    expect(rendered.getByText('1 · Build')).toBeTruthy()
    expect(rendered.getByText('2 · Train')).toBeTruthy()
    expect(rendered.getByText('3 · Sharpen')).toBeTruthy()
    for (const phase of ['build', 'train', 'sharpen']) {
      expect(flatStyle(rendered.getByTestId(`training-science-phase-${phase}`)).backgroundColor).toBe(
        theme.instrumentBackground.hex,
      )
    }
    // The current phase is marked by a marker label, not a fill.
    const current = rendered.getByTestId('training-science-current')
    expect(flatStyle(current).color).toBe(theme.marker.hex)
    expect(flatStyle(current).backgroundColor).toBeUndefined()

    expect(rendered.queryByText('The most weight you can lift once, with good form.')).toBeNull()
    fireEvent.press(rendered.getByTestId('training-science-numbers-row'))
    expect(onOpenNumbers).toHaveBeenCalledTimes(1)
    expect(rendered.getByText('The most weight you can lift once, with good form.')).toBeTruthy()
    expect(rendered.getByTestId('training-science-numbers-body-prescription').props.children).toBe(
      '4 × 8 @ 100 lb',
    )
    expectNoForbiddenCopy(rendered)
  })
})

describe('UnderstandingNumbersScreen', () => {
  it('rounds the working load down to a 5 lb jump', () => {
    expect(workingLoad(135, 75)).toBe(100)
    expect(workingLoad(180, 75)).toBe(135)
    expect(workingLoad(200, 80)).toBe(160)
  })

  it.each(SCHEMES)('explains 1RM with a worked example in words, no play, on %s', (scheme) => {
    const theme = sportTheme('basketball', scheme)
    const rendered = render(<UnderstandingNumbersScreen sport="basketball" scheme={scheme} />, {
      wrapper: AllTheProviders,
    })

    expect(flatStyle(rendered.getByTestId('understanding-numbers')).backgroundColor).toBe(
      theme.instrumentBackground.hex,
    )
    expect(boardsOf(rendered)).toHaveLength(0)
    expect(rendered.getByText('The most weight you can lift once, with good form.')).toBeTruthy()
    expect(rendered.getByTestId('understanding-numbers-worked').props.children).toBe(
      'Your back squat 1RM is 135 lb. A Build set at 75% of it is 100 lb, rounded down to the nearest 5 lb.',
    )
    const prescription = rendered.getByTestId('understanding-numbers-prescription')
    expect(prescription.props.children).toBe('4 × 8 @ 100 lb')
    expect(flatStyle(prescription).fontVariant).toEqual(['tabular-nums'])
    expect(JSON.stringify(rendered.toJSON())).not.toMatch(/injur|roster|guarantee/i)
    expectNoForbiddenCopy(rendered)
  })
})

describe('SettingsScreen', () => {
  it.each(SCHEMES)('shows grouped rows with no filled button and no promo on %s', (scheme) => {
    const theme = sportTheme('soccer', scheme)
    const onOpenRow = jest.fn()
    const onDeleteAccount = jest.fn()
    const rendered = render(
      <SettingsScreen sport="soccer" scheme={scheme} onOpenRow={onOpenRow} onDeleteAccount={onDeleteAccount} />,
      { wrapper: AllTheProviders },
    )

    expect(flatStyle(rendered.getByTestId('settings')).backgroundColor).toBe(theme.instrumentBackground.hex)
    expect(boardsOf(rendered)).toHaveLength(0)
    expect(rendered.getByText('Appearance')).toBeTruthy()
    expect(rendered.getByText('Training')).toBeTruthy()
    expect(rendered.getByText('Account')).toBeTruthy()
    expect(rendered.getByTestId('settings-theme-value').props.children).toBe(
      scheme === 'chalkboard' ? 'Chalkboard' : 'Whiteboard',
    )
    expect(rendered.getByTestId('settings-sport-value').props.children).toBe('Soccer')
    expect(rendered.getByTestId('settings-training-days-value').props.children).toBe('3 a week')

    fireEvent.press(rendered.getByTestId('settings-units'))
    expect(onOpenRow).toHaveBeenCalledWith('units')

    const del = rendered.getByTestId('settings-delete-account')
    expect(flatStyle(del).backgroundColor).toBe('transparent')
    fireEvent.press(del)
    expect(onDeleteAccount).toHaveBeenCalledTimes(1)

    const filled = rendered
      .UNSAFE_root.findAll((node) => typeof node.type === 'string' && node.props.accessibilityRole === 'button')
      .filter((node) => flatStyle(node).backgroundColor === theme.button.hex)
    expect(filled).toHaveLength(0)
    expect(rendered.queryByTestId('tab-profile')).toBeNull()
    expect(JSON.stringify(rendered.toJSON())).not.toMatch(/upgrade|% off|free trial/i)
    expectNoForbiddenCopy(rendered)
  })
})
