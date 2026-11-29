import React from 'react'
import * as WebBrowser from 'expo-web-browser'
import { PublicOnlyRoute } from '../../components/AuthGuard'
import { SignInScreen } from '../../components/screens/onboarding/SignInScreen'
import { useEmailCodeSignIn } from '../../hooks/useEmailCodeSignIn'

// Completes a pending web OAuth popup (Apple on Save plan) when the app loads.
// This line lived here before the redesign; it stays so that behaviour does not change.
WebBrowser.maybeCompleteAuthSession()

export default function SignInPage() {
  const { error, isSubmitting, sendCode, verifyCode, buildPlanInstead } = useEmailCodeSignIn()

  return (
    <PublicOnlyRoute>
      <SignInScreen
        testID="sign-in"
        initialError={error}
        isSubmitting={isSubmitting}
        onSendCode={sendCode}
        onVerifyCode={verifyCode}
        onBuildPlanInstead={buildPlanInstead}
      />
    </PublicOnlyRoute>
  )
}
