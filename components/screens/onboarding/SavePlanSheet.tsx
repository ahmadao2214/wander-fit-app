import React, { useEffect, useState } from 'react'
import { Platform, Pressable } from 'react-native'
import { Input, YStack } from 'tamagui'
import { RADIUS_ROLES, SPACE } from '../../../lib/spaceScale'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import { TYPE_SCALE } from '../../../lib/typeScale'
import {
  ActionButton,
  Body,
  Divider,
  MUTED_OPACITY,
  Supporting,
  SystemSheet,
  SystemThemeProvider,
  TextAction,
  hexWithAlpha,
  useSystemRoles,
} from '../../system'
import { ACTION_BUTTON_HEIGHT, ACTION_BUTTON_RADIUS } from '../../system/Button'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateEmail(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return 'Enter your email address to save your plan.'
  if (!EMAIL_PATTERN.test(trimmed)) return 'Enter a valid email address.'
  return null
}

export interface SavePlanSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  sport?: Sport | string
  scheme?: Scheme
  initialEmail?: string
  initialError?: string
  isSubmitting?: boolean
  onContinueWithGoogle?: () => void
  onContinueWithApple?: () => void
  onSubmitEmail?: (email: string) => void
  testID?: string
}

function HairlineAuthButton({
  label,
  onPress,
  disabled,
  testID,
}: {
  label: string
  onPress?: () => void
  disabled?: boolean
  testID: string
}) {
  const roles = useSystemRoles()
  const borderColor = hexWithAlpha(roles.words, MUTED_OPACITY)

  return (
    <Pressable
      testID={testID}
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      aria-disabled={Boolean(disabled)}
      style={({ pressed }) => ({
        width: '100%',
        minHeight: ACTION_BUTTON_HEIGHT,
        borderRadius: ACTION_BUTTON_RADIUS,
        borderWidth: 1,
        borderColor: String(borderColor),
        backgroundColor: 'transparent',
        paddingHorizontal: SPACE[4],
        justifyContent: 'center',
        alignItems: 'center',
        opacity: disabled ? 0.5 : pressed ? MUTED_OPACITY : 1,
        cursor: Platform.OS === 'web' && !disabled ? 'pointer' : 'auto',
      })}
    >
      <Body fontWeight="600" color="words" selectable={false}>
        {label}
      </Body>
    </Pressable>
  )
}

function SavePlanSheetInner({
  open,
  onOpenChange,
  sport,
  scheme,
  initialEmail = '',
  initialError = '',
  isSubmitting = false,
  onContinueWithGoogle,
  onContinueWithApple,
  onSubmitEmail,
  testID,
}: Required<Pick<SavePlanSheetProps, 'open' | 'onOpenChange' | 'sport' | 'scheme' | 'testID'>> &
  Omit<SavePlanSheetProps, 'open' | 'onOpenChange' | 'sport' | 'scheme' | 'testID'>) {
  const roles = useSystemRoles()
  const hairlineColor = hexWithAlpha(roles.words, MUTED_OPACITY)
  const [email, setEmail] = useState(initialEmail)
  const [error, setError] = useState(initialError)

  useEffect(() => {
    setEmail(initialEmail)
  }, [initialEmail])

  useEffect(() => {
    setError(initialError)
  }, [initialError])

  const handleSubmit = () => {
    const validationError = validateEmail(email)
    if (validationError) {
      setError(validationError)
      return
    }
    setError('')
    onSubmitEmail?.(email.trim())
  }

  return (
    <SystemSheet
      open={open}
      onOpenChange={onOpenChange}
      sport={sport}
      scheme={scheme}
      title="Save your plan"
      snapPoints={[65]}
      keyboardSnapPoints={[88]}
      testID={testID}
      headerAction={
        <TextAction
          testID={`${testID}-close`}
          label="Close"
          onPress={() => onOpenChange(false)}
          accessibilityLabel="Close save plan sheet"
        />
      }
    >
      <YStack gap="$4">
        <Supporting testID={`${testID}-supporting`}>
          Keep your training play synced across devices.
        </Supporting>

        {/* Hairline outline auth choices — never a second filled button */}
        <YStack gap="$3">
          <HairlineAuthButton
            testID={`${testID}-google`}
            label="Continue with Google"
            onPress={onContinueWithGoogle}
            disabled={isSubmitting}
          />
          <HairlineAuthButton
            testID={`${testID}-apple`}
            label="Continue with Apple"
            onPress={onContinueWithApple}
            disabled={isSubmitting}
          />
        </YStack>

        <Divider sport={sport} scheme={scheme} testID={`${testID}-divider`} />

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
              onSubmitEditing={handleSubmit}
              focusStyle={{ borderColor: roles.marker, borderWidth: 2 }}
            />
            {error ? (
              <Supporting
                testID={`${testID}-email-error`}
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
            testID={`${testID}-submit`}
            label="Continue with email"
            onPress={handleSubmit}
            loading={isSubmitting}
          />
        </YStack>
      </YStack>
    </SystemSheet>
  )
}

/**
 * Save Plan sheet (Instrument sheet via `<SystemSheet>`).
 * Inherits modal dialog semantics, Tab focus containment, Escape dismissal + focus
 * restore, native keyboard snap elevation, and reduced-motion direct animation.
 */
export function SavePlanSheet({
  sport = DEFAULT_SPORT,
  scheme = 'chalkboard',
  testID = 'save-plan-sheet',
  ...rest
}: SavePlanSheetProps) {
  return (
    <SystemThemeProvider sport={sport} scheme={scheme}>
      <SavePlanSheetInner sport={sport} scheme={scheme} testID={testID} {...rest} />
    </SystemThemeProvider>
  )
}
