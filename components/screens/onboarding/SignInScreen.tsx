import React, { useEffect, useRef, useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Input, YStack } from 'tamagui'
import { RADIUS_ROLES } from '../../../lib/spaceScale'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import { TYPE_SCALE } from '../../../lib/typeScale'
import {
  ActionButton,
  Display,
  MUTED_OPACITY,
  Supporting,
  SystemThemeProvider,
  TextAction,
  hexWithAlpha,
  useSystemRoles,
} from '../../system'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const CODE_PATTERN = /^\d{6}$/
const CODE_LENGTH = 6

function validateEmail(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return 'Enter your email address to continue.'
  if (!EMAIL_PATTERN.test(trimmed)) return 'Enter a valid email address.'
  return null
}

function CodeCells({
  value,
  onChange,
  testID,
  borderColor,
  color,
  background,
}: {
  value: string
  onChange: (next: string) => void
  testID: string
  borderColor: string
  color: string
  background: string
}) {
  const inputs = useRef<Array<React.ElementRef<typeof TextInput> | null>>([])

  const write = (index: number, text: string) => {
    const digits = text.replace(/\D/g, '')
    if (!digits) return
    const next = (value.slice(0, index) + digits).slice(0, CODE_LENGTH)
    onChange(next)
    const focusAt = Math.min(next.length, CODE_LENGTH - 1)
    inputs.current[focusAt]?.focus()
  }

  const erase = (index: number) => {
    if (value[index]) {
      onChange(value.slice(0, index) + value.slice(index + 1))
      return
    }
    if (index === 0) return
    onChange(value.slice(0, index - 1) + value.slice(index))
    inputs.current[index - 1]?.focus()
  }

  return (
    <View testID={testID} accessibilityLabel="Verification code" style={{ flexDirection: 'row', gap: 8 }}>
      {Array.from({ length: CODE_LENGTH }, (_, index) => (
        <TextInput
          key={index}
          ref={(node) => {
            inputs.current[index] = node
          }}
          testID={`${testID}-digit-${index}`}
          value={value[index] ?? ''}
          onChangeText={(text) => write(index, text)}
          onKeyPress={({ nativeEvent }) => {
            if (nativeEvent.key === 'Backspace') erase(index)
          }}
          keyboardType="number-pad"
          maxLength={index === 0 ? CODE_LENGTH : 1}
          textAlign="center"
          accessibilityLabel={`Digit ${index + 1} of ${CODE_LENGTH}`}
          style={{
            width: 44,
            height: 52,
            borderWidth: 1,
            borderColor,
            borderRadius: 12,
            backgroundColor: background,
            color,
            fontSize: 22,
            fontVariant: ['tabular-nums'],
          }}
        />
      ))}
    </View>
  )
}

function validateCode(raw: string): string | null {
  const digits = raw.replace(/\D/g, '')
  if (!CODE_PATTERN.test(digits)) return 'Enter the 6-digit code sent to your email.'
  return null
}

export type SignInStep = 'email' | 'code'

export interface SignInScreenProps {
  sport?: Sport | string
  scheme?: Scheme
  initialStep?: SignInStep
  initialEmail?: string
  initialCode?: string
  /**
   * An error from outside the screen, such as "no account found". It shows
   * until the athlete edits a field, and again after each submit, so the same
   * error coming back twice still shows.
   */
  initialError?: string
  isSubmitting?: boolean
  /**
   * Called with the trimmed email. The screen moves to the code step unless
   * this returns `false`, or a promise that resolves `false` (the code was not
   * sent; show the error through `initialError`).
   */
  onSendCode?: (email: string) => void | boolean | Promise<void | boolean>
  onVerifyCode?: (payload: { email: string; code: string }) => void
  onBuildPlanInstead?: () => void
  testID?: string
}

function SignInScreenInner({
  initialStep = 'email',
  initialEmail = '',
  initialCode = '',
  initialError = '',
  isSubmitting = false,
  onSendCode,
  onVerifyCode,
  onBuildPlanInstead,
  testID,
}: Required<Pick<SignInScreenProps, 'testID'>> & Omit<SignInScreenProps, 'sport' | 'scheme' | 'testID'>) {
  const insets = useSafeAreaInsets()
  const roles = useSystemRoles()
  const hairlineColor = hexWithAlpha(roles.words, MUTED_OPACITY)

  const [step, setStep] = useState<SignInStep>(initialStep)
  const [email, setEmail] = useState(initialEmail)
  const [code, setCode] = useState(initialCode)
  // `error` is the screen's own validation; `initialError` comes from the parent.
  const [error, setError] = useState('')
  const [initialErrorDismissed, setInitialErrorDismissed] = useState(false)
  const shownError = error || (initialErrorDismissed ? '' : initialError)

  useEffect(() => {
    setStep(initialStep)
  }, [initialStep])

  useEffect(() => {
    setEmail(initialEmail)
  }, [initialEmail])

  useEffect(() => {
    setCode(initialCode)
  }, [initialCode])

  useEffect(() => {
    setInitialErrorDismissed(false)
  }, [initialError])

  const clearErrors = () => {
    setError('')
    setInitialErrorDismissed(true)
  }

  const handleSendCode = () => {
    const validationError = validateEmail(email)
    if (validationError) {
      setError(validationError)
      return
    }
    const trimmed = email.trim()
    setEmail(trimmed)
    setError('')
    setInitialErrorDismissed(false)
    const sent = onSendCode?.(trimmed)
    if (sent instanceof Promise) {
      // A rejected promise counts as not sent: the athlete stays on the email step.
      void sent.then(
        (ok) => {
          if (ok !== false) setStep('code')
        },
        () => undefined,
      )
      return
    }
    if (sent !== false) setStep('code')
  }

  const handleVerifyCode = () => {
    const validationError = validateCode(code)
    if (validationError) {
      setError(validationError)
      return
    }
    const digits = code.replace(/\D/g, '')
    setError('')
    setInitialErrorDismissed(false)
    onVerifyCode?.({ email: email.trim(), code: digits })
  }

  const handleUseDifferentEmail = () => {
    setStep('email')
    setCode('')
    clearErrors()
  }

  return (
    <YStack testID={testID} flex={1} bg={roles.instrumentBackground}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
        enabled={Platform.OS === 'ios'}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1 }}
        >
          <YStack
            flex={1}
            pt={insets.top + 16}
            pb={insets.bottom + 16}
            px="$4"
            justify="center"
            gap="$5"
          >
            {step === 'email' ? (
              <YStack testID={`${testID}-email-step`} gap="$5">
                <YStack gap="$2">
                  <Display testID={`${testID}-title`}>Sign in</Display>
                  <Supporting testID={`${testID}-supporting`}>
                    Enter your email and we will send a sign-in code.
                  </Supporting>
                </YStack>

                <YStack gap="$3">
                  <YStack gap="$2">
                    <Supporting fontWeight="500">Email address</Supporting>
                    <Input
                      testID={`${testID}-email-input`}
                      minH={48}
                      px="$3"
                      rounded={RADIUS_ROLES.control}
                      borderWidth={1}
                      borderColor={hairlineColor}
                      bg={roles.instrumentBackground}
                      color={roles.words}
                      placeholderTextColor={hairlineColor}
                      placeholder="you@example.com"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="email"
                      returnKeyType="done"
                      accessibilityLabel="Email address"
                      fontFamily="$body"
                      fontSize={TYPE_SCALE.body.size}
                      value={email}
                      onChangeText={(next) => {
                        setEmail(next)
                        if (shownError) clearErrors()
                      }}
                      onSubmitEditing={handleSendCode}
                      focusStyle={{ borderColor: roles.marker, borderWidth: 2 }}
                    />
                    {shownError ? (
                      <Supporting
                        testID={`${testID}-error`}
                        opacity={1}
                        color="words"
                        accessibilityLiveRegion="polite"
                        role="alert"
                      >
                        {shownError}
                      </Supporting>
                    ) : null}
                  </YStack>

                  <ActionButton
                    testID={`${testID}-send-code`}
                    label="Send code"
                    onPress={handleSendCode}
                    loading={isSubmitting}
                  />

                  <TextAction
                    testID={`${testID}-build-plan`}
                    label="Build your play"
                    onPress={onBuildPlanInstead}
                  />
                </YStack>
              </YStack>
            ) : (
              <YStack testID={`${testID}-code-step`} gap="$5">
                <YStack gap="$2">
                  <Display testID={`${testID}-title`}>Check your email</Display>
                  <Supporting testID={`${testID}-supporting`}>
                    {email.trim()
                      ? `Enter the 6-digit code sent to ${email.trim()}.`
                      : 'Enter the 6-digit code from your email.'}
                  </Supporting>
                </YStack>

                <YStack gap="$3">
                  <YStack gap="$2">
                    <Supporting fontWeight="500">Verification code</Supporting>
                    <CodeCells
                      testID={`${testID}-code-input`}
                      value={code}
                      onChange={(next) => {
                        setCode(next)
                        if (shownError) clearErrors()
                      }}
                      borderColor={String(hairlineColor)}
                      color={String(roles.words)}
                      background={String(roles.instrumentBackground)}
                    />
                    {shownError ? (
                      <Supporting
                        testID={`${testID}-error`}
                        opacity={1}
                        color="words"
                        accessibilityLiveRegion="polite"
                        role="alert"
                      >
                        {shownError}
                      </Supporting>
                    ) : null}
                  </YStack>

                  <ActionButton
                    testID={`${testID}-verify-code`}
                    label="Verify and sign in"
                    onPress={handleVerifyCode}
                    loading={isSubmitting}
                  />

                  <TextAction
                    testID={`${testID}-different-email`}
                    label="Use a different email"
                    onPress={handleUseDifferentEmail}
                  />
                </YStack>
              </YStack>
            )}
          </YStack>
        </ScrollView>
      </KeyboardAvoidingView>
    </YStack>
  )
}

/**
 * Sign In screen (Instrument class — DESIGN.md: "No play.").
 * Ground is `instrumentBackground`. Contains no `<SportBoard>`.
 * Two clean steps: `'email'` -> `'code'`.
 */
export function SignInScreen({
  sport = DEFAULT_SPORT,
  scheme = 'chalkboard',
  testID = 'sign-in-screen',
  ...rest
}: SignInScreenProps) {
  return (
    <SystemThemeProvider sport={sport} scheme={scheme}>
      <SignInScreenInner testID={testID} {...rest} />
    </SystemThemeProvider>
  )
}
