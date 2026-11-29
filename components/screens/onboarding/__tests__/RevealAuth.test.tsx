import React from 'react'
import { StyleSheet, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import { Svg } from 'react-native-svg'
import { act, fireEvent, render } from '@testing-library/react-native'
import { TamaguiProvider } from 'tamagui'
import config from '../../../../tamagui.config'
import { MUTED_ALPHA, sportTheme, type Scheme } from '../../../../lib/sportTokens'
import { hexWithAlpha } from '../../../system'
import { FirstRunRevealScreen } from '../FirstRunRevealScreen'
import { SavePlanSheet } from '../SavePlanSheet'
import { SignInScreen } from '../SignInScreen'
import { SplashScreen } from '../SplashScreen'

jest.mock('react-native-reanimated', () => jest.requireActual('../../../../jest/reanimatedMock'))

jest.mock('lottie-react-native', () => {
  const ReactActual = require('react')
  const { View } = require('react-native')
  return {
    __esModule: true,
    default: () => ReactActual.createElement(View, { testID: 'lottie-mark' }),
  }
})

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

const SCHEMES: readonly Scheme[] = ['chalkboard', 'whiteboard']

describe('SplashScreen', () => {
  beforeEach(() => {
    mockReduced.value = false
  })

  it.each(SCHEMES)('renders static mark on instrumentBackground with no SVG board on %s', (scheme) => {
    const theme = sportTheme('basketball', scheme)
    const rendered = render(
      <SplashScreen sport="basketball" scheme={scheme} testID="splash" />,
      { wrapper: AllTheProviders },
    )

    expect(flatStyle(rendered.getByTestId('splash')).backgroundColor).toBe(
      theme.instrumentBackground.hex,
    )
    expect(rendered.getByText('AsraFit')).toBeTruthy()
    expect(rendered.getByText('Training built around your season')).toBeTruthy()
    expect(rendered.UNSAFE_queryAllByType(Svg as React.ComponentType)).toHaveLength(0)
  })
})

describe('FirstRunRevealScreen', () => {
  beforeEach(() => {
    mockReduced.value = false
  })

  it.each(SCHEMES)(
    'renders boardSurface ground, SportBoard reveal, plain-word phases, facts, and neutral save CTA on %s',
    (scheme) => {
      const theme = sportTheme('soccer', scheme)
      const onBack = jest.fn()
      const onSavePlan = jest.fn()
      const onAdjustAnswers = jest.fn()

      const rendered = render(
        <FirstRunRevealScreen
          sport="soccer"
          scheme={scheme}
          trainingDays={[1, 3, 5]}
          seasonStart="2027-05-15"
          firstSessionLabel="Tomorrow"
          onBack={onBack}
          onSavePlan={onSavePlan}
          onAdjustAnswers={onAdjustAnswers}
          testID="reveal"
        />,
        { wrapper: AllTheProviders },
      )

      expect(flatStyle(rendered.getByTestId('reveal')).backgroundColor).toBe(theme.boardSurface.hex)
      expect(rendered.getByText('5 of 5')).toBeTruthy()
      expect(rendered.getByTestId('reveal-board')).toBeTruthy()
      expect(rendered.UNSAFE_queryAllByType(Svg as React.ComponentType)).toHaveLength(1)

      // Plain phase words with zero background fill.
      for (const phase of ['build', 'train', 'sharpen'] as const) {
        const phaseStyle = flatStyle(rendered.getByTestId(`reveal-phase-${phase}`))
        expect(phaseStyle.backgroundColor).toBeUndefined()
      }
      expect(rendered.getByText('Build')).toBeTruthy()
      expect(rendered.getByText('Train')).toBeTruthy()
      expect(rendered.getByText('Sharpen')).toBeTruthy()

      // Schedule facts.
      expect(rendered.getByText('Tomorrow')).toBeTruthy()
      expect(rendered.getByText('3 days / week')).toBeTruthy()
      expect(rendered.getByText('Sat, May 15')).toBeTruthy()
      expect(flatStyle(rendered.getByTestId('reveal-rhythm-value')).fontVariant).toEqual([
        'tabular-nums',
      ])
      expect(flatStyle(rendered.getByTestId('reveal-payoff')).fontVariant).toEqual(['tabular-nums'])
      expect(flatStyle(rendered.getByTestId('reveal-payoff')).color).toBe(theme.marker.hex)

      // Primary neutral CTA uses theme.button (never marker).
      const saveBtn = rendered.getByTestId('reveal-save-plan')
      const saveStyle = flatStyle(saveBtn)
      expect(saveStyle.backgroundColor).toBe(theme.button.hex)
      expect(saveStyle.backgroundColor).not.toBe(theme.marker.hex)

      fireEvent.press(saveBtn)
      expect(onSavePlan).toHaveBeenCalledTimes(1)

      fireEvent.press(rendered.getByTestId('reveal-adjust-answers'))
      expect(onAdjustAnswers).toHaveBeenCalledTimes(1)

      fireEvent.press(rendered.getByTestId('reveal-back'))
      expect(onBack).toHaveBeenCalledTimes(1)

      // Replay triggers without crashing.
      fireEvent.press(rendered.getByTestId('reveal-replay'))
      expect(rendered.getByTestId('reveal-board')).toBeTruthy()
    },
  )

  it('shows Open season when seasonStart is null', () => {
    const { getByText } = render(
      <FirstRunRevealScreen
        sport="basketball"
        scheme="chalkboard"
        seasonStart={null}
        trainingDays={[1, 2, 4, 5]}
        testID="reveal-open"
      />,
      { wrapper: AllTheProviders },
    )

    expect(getByText('Open season')).toBeTruthy()
    expect(getByText('4 days / week')).toBeTruthy()
  })
})

describe('SavePlanSheet', () => {
  beforeEach(() => {
    mockReduced.value = false
  })

  it('opens, renders hairline OAuth buttons, validates email in words colour, and submits valid email', () => {
    const theme = sportTheme('basketball', 'chalkboard')
    const wordsHex = theme.chalk.hex
    const onSubmitEmail = jest.fn()
    const onContinueWithGoogle = jest.fn()
    const onContinueWithApple = jest.fn()

    const { getByTestId, getByText, queryByTestId } = render(
      <SavePlanSheet
        open
        onOpenChange={jest.fn()}
        sport="basketball"
        scheme="chalkboard"
        onContinueWithGoogle={onContinueWithGoogle}
        onContinueWithApple={onContinueWithApple}
        onSubmitEmail={onSubmitEmail}
        testID="save-sheet"
      />,
      { wrapper: AllTheProviders },
    )

    expect(getByText('Save your plan')).toBeTruthy()
    expect(getByText('Keep your training play synced across devices.')).toBeTruthy()

    // Hairline outline buttons: transparent fill, 1px border in words at 0.72 opacity.
    const googleBtn = getByTestId('save-sheet-google')
    const googleStyle = flatStyle(googleBtn)
    expect(googleStyle.backgroundColor).toBe('transparent')
    expect(googleStyle.borderWidth).toBe(1)
    expect(googleStyle.borderColor).toBe(hexWithAlpha(wordsHex, MUTED_ALPHA))
    expect(googleStyle.minHeight).toBe(48)

    fireEvent.press(googleBtn)
    expect(onContinueWithGoogle).toHaveBeenCalledTimes(1)

    fireEvent.press(getByTestId('save-sheet-apple'))
    expect(onContinueWithApple).toHaveBeenCalledTimes(1)

    // Empty email validation in words colour (never red).
    fireEvent.press(getByTestId('save-sheet-submit'))
    expect(onSubmitEmail).not.toHaveBeenCalled()
    const errorNode = getByTestId('save-sheet-email-error')
    expect(getByText('Enter your email address to save your plan.')).toBeTruthy()
    expect(flatStyle(errorNode).color).toBe(wordsHex)

    // Typing clears validation and valid email submits trimmed value.
    const input = getByTestId('save-sheet-email-input')
    fireEvent.changeText(input, '  athlete@wanderfit.test  ')
    expect(queryByTestId('save-sheet-email-error')).toBeNull()

    fireEvent.press(getByTestId('save-sheet-submit'))
    expect(onSubmitEmail).toHaveBeenCalledWith('athlete@wanderfit.test')
  })

  it('does not render sheet content when closed', () => {
    const { queryByText } = render(
      <SavePlanSheet
        open={false}
        onOpenChange={jest.fn()}
        sport="basketball"
        scheme="whiteboard"
        testID="closed-save-sheet"
      />,
      { wrapper: AllTheProviders },
    )

    expect(queryByText('Save your plan')).toBeNull()
  })
})

describe('SignInScreen', () => {
  beforeEach(() => {
    mockReduced.value = false
  })

  it('renders on instrumentBackground with no SVG, validates empty email, advances to code step, and verifies 6-digit code', () => {
    const theme = sportTheme('track-sprints-jumps', 'whiteboard')
    const wordsHex = theme.ink.hex
    const onSendCode = jest.fn()
    const onVerifyCode = jest.fn()
    const onBuildPlanInstead = jest.fn()

    const rendered = render(
      <SignInScreen
        sport="track-sprints-jumps"
        scheme="whiteboard"
        onSendCode={onSendCode}
        onVerifyCode={onVerifyCode}
        onBuildPlanInstead={onBuildPlanInstead}
        testID="sign-in"
      />,
      { wrapper: AllTheProviders },
    )

    expect(flatStyle(rendered.getByTestId('sign-in')).backgroundColor).toBe(
      theme.instrumentBackground.hex,
    )
    expect(rendered.UNSAFE_queryAllByType(Svg as React.ComponentType)).toHaveLength(0)

    // Secondary action works.
    fireEvent.press(rendered.getByTestId('sign-in-build-plan'))
    expect(onBuildPlanInstead).toHaveBeenCalledTimes(1)

    // Empty email validation in words colour.
    fireEvent.press(rendered.getByTestId('sign-in-send-code'))
    expect(onSendCode).not.toHaveBeenCalled()
    expect(rendered.getByText('Enter your email address to continue.')).toBeTruthy()
    expect(flatStyle(rendered.getByTestId('sign-in-error')).color).toBe(wordsHex)

    // Valid email transitions cleanly to code step.
    fireEvent.changeText(rendered.getByTestId('sign-in-email-input'), 'runner@wanderfit.test')
    fireEvent.press(rendered.getByTestId('sign-in-send-code'))
    expect(onSendCode).toHaveBeenCalledWith('runner@wanderfit.test')
    expect(rendered.getByText('Check your email')).toBeTruthy()

    // Code input enforces tabular figures and validates 6 digits.
    const codeInput = rendered.getByTestId('sign-in-code-input-digit-0')
    expect(flatStyle(codeInput).fontVariant).toEqual(['tabular-nums'])

    fireEvent.changeText(codeInput, '123')
    fireEvent.press(rendered.getByTestId('sign-in-verify-code'))
    expect(onVerifyCode).not.toHaveBeenCalled()
    expect(rendered.getByText('Enter the 6-digit code sent to your email.')).toBeTruthy()

    fireEvent.changeText(codeInput, '482910')
    fireEvent.press(rendered.getByTestId('sign-in-verify-code'))
    expect(onVerifyCode).toHaveBeenCalledWith({
      email: 'runner@wanderfit.test',
      code: '482910',
    })

    // Return to email step cleanly.
    fireEvent.press(rendered.getByTestId('sign-in-different-email'))
    expect(rendered.getByText('Sign in')).toBeTruthy()
  })
})

describe('SignInScreen with a real sign-in behind it', () => {
  it('stays on the email step when onSendCode returns false', () => {
    const rendered = render(
      <SignInScreen onSendCode={() => false} initialEmail="runner@wanderfit.test" testID="sign-in" />,
      { wrapper: AllTheProviders },
    )
    fireEvent.press(rendered.getByTestId('sign-in-send-code'))
    expect(rendered.getByTestId('sign-in-email-step')).toBeTruthy()
  })

  it('moves to the code step only once the code is sent', async () => {
    let resolveSend: (ok: boolean) => void = () => undefined
    const onSendCode = jest.fn(() => new Promise<boolean>((resolve) => (resolveSend = resolve)))
    const rendered = render(
      <SignInScreen onSendCode={onSendCode} initialEmail="runner@wanderfit.test" testID="sign-in" />,
      { wrapper: AllTheProviders },
    )
    fireEvent.press(rendered.getByTestId('sign-in-send-code'))
    expect(rendered.getByTestId('sign-in-email-step')).toBeTruthy()

    await act(async () => resolveSend(true))
    expect(rendered.getByTestId('sign-in-code-step')).toBeTruthy()
  })

  it('stays on the email step when the send promise resolves false', async () => {
    const rendered = render(
      <SignInScreen onSendCode={() => Promise.resolve(false)} initialEmail="runner@wanderfit.test" testID="sign-in" />,
      { wrapper: AllTheProviders },
    )
    await act(async () => {
      fireEvent.press(rendered.getByTestId('sign-in-send-code'))
    })
    expect(rendered.getByTestId('sign-in-email-step')).toBeTruthy()
  })

  it('hides a parent error on edit and shows it again after the next submit', () => {
    const message = "That code isn't right. Check your email and try again."
    const rendered = render(
      <SignInScreen
        initialStep="code"
        initialEmail="runner@wanderfit.test"
        initialCode="000000"
        initialError={message}
        testID="sign-in"
      />,
      { wrapper: AllTheProviders },
    )
    expect(rendered.getByTestId('sign-in-error').props.children).toBe(message)

    fireEvent.changeText(rendered.getByTestId('sign-in-code-input-digit-0'), '000000')
    expect(rendered.queryByTestId('sign-in-error')).toBeNull()

    fireEvent.press(rendered.getByTestId('sign-in-verify-code'))
    expect(rendered.getByTestId('sign-in-error').props.children).toBe(message)
  })
})
