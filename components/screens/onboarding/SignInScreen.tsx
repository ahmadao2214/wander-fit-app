import React, { useEffect, useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, type TextStyle } from 'react-native'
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
const TABULAR_NUMS_STYLE: TextStyle = { fontVariant: ['tabular-nums'] }

function validateEmail(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return 'Enter your email address to continue.'
  if (!EMAIL_PATTERN.test(trimmed)) return 'Enter a valid email address.'
  return null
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
  initialError?: string
  isSubmitting?: boolean
  onSendCode?: (email: string) => void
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
  const [error, setError] = useState(initialError)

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
    setError(initialError)
  }, [initialError])

  const handleSendCode = () => {
    const validationError = validateEmail(email)
    if (validationError) {
      setError(validationError)
      return
    }
    const trimmed = email.trim()
    setEmail(trimmed)
    setError('')
    onSendCode?.(trimmed)
    setStep('code')
  }

  const handleVerifyCode = () => {
    const validationError = validateCode(code)
    if (validationError) {
      setError(validationError)
      return
    }
    const digits = code.replace(/\D/g, '')
    setError('')
    onVerifyCode?.({ email: email.trim(), code: digits })
  }

  const handleUseDifferentEmail = () => {
    setStep('email')
    setCode('')
    setError('')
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
                        if (error) setError('')
                      }}
                      onSubmitEditing={handleSendCode}
                      focusStyle={{ borderColor: roles.marker, borderWidth: 2 }}
                    />
                    {error ? (
                      <Supporting
                        testID={`${testID}-error`}
                        opacity={1}
                        color="words"
                        accessibilityLiveRegion="polite"
                        role="alert"
                      >
                        {error}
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
                    label="Build a plan instead"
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
                    <Input
                      testID={`${testID}-code-input`}
                      minH={48}
                      px="$3"
                      rounded={RADIUS_ROLES.control}
                      borderWidth={1}
                      borderColor={hairlineColor}
                      bg={roles.instrumentBackground}
                      color={roles.words}
                      placeholderTextColor={hairlineColor}
                      placeholder="000000"
                      keyboardType="number-pad"
                      maxLength={6}
                      returnKeyType="done"
                      accessibilityLabel="Verification code"
                      fontFamily="$body"
                      fontSize={TYPE_SCALE.body.size}
                      style={TABULAR_NUMS_STYLE}
                      value={code}
                      onChangeText={(next) => {
                        setCode(next.replace(/\D/g, '').slice(0, 6))
                        if (error) setError('')
                      }}
                      onSubmitEditing={handleVerifyCode}
                      focusStyle={{ borderColor: roles.marker, borderWidth: 2 }}
                    />
                    {error ? (
                      <Supporting
                        testID={`${testID}-error`}
                        opacity={1}
                        color="words"
                        accessibilityLiveRegion="polite"
                        role="alert"
                      >
                        {error}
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
