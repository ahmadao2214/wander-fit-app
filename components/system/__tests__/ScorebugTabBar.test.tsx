import React from 'react'
import { StyleSheet } from 'react-native'
import { fireEvent, render } from '@testing-library/react-native'
import { TamaguiProvider } from 'tamagui'
import config from '../../../tamagui.config'
import { MUTED_ALPHA, sportTheme } from '../../../lib/sportTokens'
import { Scorebug } from '../Scorebug'
import { SYSTEM_TABS, TabBar } from '../TabBar'

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))

const mockReducedMotion = { value: false as boolean | null }
jest.mock('../../../hooks/useReducedMotion', () => ({
  useReducedMotion: () => mockReducedMotion.value,
}))

const AllTheProviders = ({ children }: { children: React.ReactNode }) => (
  <TamaguiProvider config={config}>{children}</TamaguiProvider>
)

function flatStyle(node: { props: { style?: unknown } }): Record<string, unknown> {
  return (StyleSheet.flatten(node.props.style as never) ?? {}) as Record<string, unknown>
}

describe('Scorebug', () => {
  beforeEach(() => {
    mockReducedMotion.value = false
  })

  it('renders two cells, week in marker and the phase with no fill, and opens Program as one button', () => {
    const theme = sportTheme('basketball', 'chalkboard')
    const onPress = jest.fn()
    const { getByText, getByTestId, queryByText } = render(
      <Scorebug
        sport="basketball"
        scheme="chalkboard"
        week={4}
        phase="Build"
        phaseStep={1}
        phaseOf={3}
        onPress={onPress}
        testID="bug"
      />,
      { wrapper: AllTheProviders }
    )

    expect(getByText('WEEK')).toBeTruthy()
    expect(getByText('4')).toBeTruthy()
    expect(getByText('PHASE')).toBeTruthy()
    expect(getByText('Build 1/3')).toBeTruthy()
    // No season slot: season length and the first-game date are undecided.
    expect(queryByText('SEASON')).toBeNull()
    expect(queryByText('1ST GAME')).toBeNull()
    expect(queryByText('Open')).toBeNull()

    const weekStyle = flatStyle(getByTestId('bug-week-value'))
    expect(weekStyle.color).toBe(theme.marker.hex)
    expect(weekStyle.fontFamily).toBe('BarlowCondensedBold')

    const phaseCellStyle = flatStyle(getByTestId('bug-phase'))
    const phaseValueStyle = flatStyle(getByTestId('bug-phase-value'))
    expect(phaseCellStyle.backgroundColor).toBeUndefined()
    expect(phaseValueStyle.backgroundColor).toBeUndefined()

    const surfaceStyle = flatStyle(getByTestId('bug-surface'))
    expect(surfaceStyle.backgroundColor).toBe(theme.instrumentBackground.hex)

    const pressable = getByTestId('bug')
    expect(pressable.props.accessibilityRole).toBe('button')
    expect(pressable.props.accessibilityLabel).toBe('Week 4, Build 1 of 3. Open Program.')

    fireEvent.press(pressable)
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('reads as one summary when it does nothing', () => {
    const { getByText, getByTestId } = render(
      <Scorebug
        sport="basketball"
        scheme="whiteboard"
        week={11}
        phase="Sharpen"
        phaseStep={3}
        phaseOf={3}
        testID="bug-summary"
      />,
      { wrapper: AllTheProviders }
    )

    expect(getByText('11')).toBeTruthy()
    expect(getByText('Sharpen 3/3')).toBeTruthy()

    const summary = getByTestId('bug-summary')
    expect(summary.props.accessibilityRole).toBe('summary')
    expect(summary.props.accessibilityLabel).toBe('Week 11, Sharpen 3 of 3.')
  })
})

describe('TabBar', () => {
  it('exposes the 4 system tabs in order', () => {
    expect([...SYSTEM_TABS]).toEqual(['today', 'program', 'history', 'profile'])
  })

  it('renders all 4 tabs, styles active with marker, fires onSelect, and carries no opaque fill', () => {
    const onSelect = jest.fn()
    const theme = sportTheme('basketball', 'chalkboard')
    const { getByText, getByTestId } = render(
      <TabBar activeTab="today" onSelect={onSelect} sport="basketball" scheme="chalkboard" />,
      { wrapper: AllTheProviders }
    )

    expect(getByText('Today')).toBeTruthy()
    expect(getByText('Program')).toBeTruthy()
    expect(getByText('History')).toBeTruthy()
    expect(getByText('Profile')).toBeTruthy()

    const bar = getByTestId('tab-bar')
    const barStyle = flatStyle(bar)
    expect(barStyle.backgroundColor).toBe('transparent')
    expect(barStyle.borderTopWidth).toBe(1)
    expect(String(barStyle.borderTopColor)).toMatch(/^rgba\(\d+, \d+, \d+, 0\.72\)$/)
    expect(barStyle.paddingBottom).toBe(34)

    const todayTab = getByTestId('tab-today')
    expect(todayTab.props.accessibilityRole).toBe('tab')
    expect(todayTab.props.accessibilityState).toEqual({ selected: true })
    expect(todayTab.props['aria-selected'] ?? todayTab.props.accessibilityState?.selected).toBe(
      true
    )

    const todayLabelStyle = flatStyle(getByTestId('tab-today-label'))
    expect(todayLabelStyle.color).toBe(theme.marker.hex)
    expect(
      todayLabelStyle.fontWeight === '700' || todayLabelStyle.fontFamily === 'PlusJakartaSansBold'
    ).toBe(true)
    expect(todayLabelStyle.opacity).toBe(1)

    const programTab = getByTestId('tab-program')
    expect(programTab.props.accessibilityState).toEqual({ selected: false })
    expect(programTab.props['aria-selected'] ?? programTab.props.accessibilityState?.selected).toBe(
      false
    )

    const programLabelStyle = flatStyle(getByTestId('tab-program-label'))
    expect(programLabelStyle.color).toBe(theme.chalk.hex)
    expect(
      programLabelStyle.fontWeight === '500' ||
        programLabelStyle.fontFamily === 'PlusJakartaSansMedium'
    ).toBe(true)
    expect(programLabelStyle.opacity).toBe(MUTED_ALPHA)

    fireEvent.press(programTab)
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect).toHaveBeenCalledWith('program')
  })

  it('uses ink for inactive tabs on whiteboard', () => {
    const theme = sportTheme('soccer', 'whiteboard')
    const { getByTestId } = render(
      <TabBar activeTab="history" onSelect={jest.fn()} sport="soccer" scheme="whiteboard" />,
      { wrapper: AllTheProviders }
    )

    expect(flatStyle(getByTestId('tab-history-label')).color).toBe(theme.marker.hex)
    expect(flatStyle(getByTestId('tab-profile-label')).color).toBe(theme.ink.hex)
    expect(flatStyle(getByTestId('tab-profile-label')).opacity).toBe(MUTED_ALPHA)
  })
})
