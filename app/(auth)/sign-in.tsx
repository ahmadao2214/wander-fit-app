import React from 'react'
import * as WebBrowser from 'expo-web-browser'
import { PublicOnlyRoute } from '../../components/AuthGuard'
import { SignInScreen } from '../../components/screens/onboarding/SignInScreen'
import { useEmailCodeSignIn } from '../../hooks/useEmailCodeSignIn'
import { useSportScheme } from '../../hooks/useSportScheme'

// Completes a pending web OAuth popup (Google/Apple) when the app loads.
// This line lived here before the redesign; it stays so that behaviour does not change.
WebBrowser.maybeCompleteAuthSession()

export default function SignInPage() {
  const scheme = useSportScheme()
  const { error, isSubmitting, sendCode, verifyCode, resendCode, continueWithGoogle, buildPlanInstead } =
    useEmailCodeSignIn()

  return (
    <PublicOnlyRoute>
      <SignInScreen
        testID="sign-in"
        scheme={scheme}
        initialError={error}
        isSubmitting={isSubmitting}
        onSendCode={sendCode}
        onVerifyCode={verifyCode}
        onResendCode={resendCode}
        onContinueWithGoogle={continueWithGoogle}
        onBuildPlanInstead={buildPlanInstead}
      />
    </PublicOnlyRoute>
  )
}
