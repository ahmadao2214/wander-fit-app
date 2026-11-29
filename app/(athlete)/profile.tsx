import { Platform } from 'react-native'
import { useRouter } from 'expo-router'
import { MaxSheet } from '../../components/screens/record/MaxSheet'
import { ProfileScreen } from '../../components/screens/record/ProfileScreen'
import { RecordLoadingScreen } from '../../components/screens/record/RecordLoadingScreen'
import { useSignOut, useSignOutFollow } from '../../components/SignOutButton'
import { useProfileScreen } from '../../hooks/useProfileScreen'

/**
 * Profile tab: the athlete's facts, the three core-lift maxes (each opens the
 * Max sheet), Training Science, and Sign out.
 *
 * Feedback and App settings are in the story but have no logic on this
 * branch, so ProfileScreen leaves those groups off (no handler passed).
 * `hostTabBar`: the tab layout still draws the tab bar until slice 3 swaps it.
 */
export default function ProfilePage() {
  const router = useRouter()
  const screen = useProfileScreen()
  const signOut = useSignOut()
  // The Maestro sign-in flow opens /profile#sign-out and needs the control in view
  useSignOutFollow(() =>
    Platform.OS === 'web' ? document.querySelector<HTMLElement>('[data-testid="profile-sign-out"]') : null,
  )

  if (!screen.profile) {
    return <RecordLoadingScreen sport={screen.sport} scheme={screen.scheme} testID="profile-loading" />
  }

  const { sheet } = screen

  return (
    <ProfileScreen
      sport={screen.sport}
      scheme={screen.scheme}
      hostTabBar
      profile={screen.profile}
      maxes={screen.maxes}
      onEditMax={screen.editMax}
      onOpenTrainingScience={() => router.push('/(athlete)/training-science')}
      onSignOut={signOut}
      overlay={
        sheet ? (
          <MaxSheet
            open={sheet.open}
            onOpenChange={(open) => {
              if (!open) screen.closeSheet()
            }}
            sport={screen.sport}
            scheme={screen.scheme}
            lift={sheet.lift}
            value={sheet.value}
            onChangeValue={screen.setDraft}
            onSave={screen.saveMax}
            lastTestedLabel={sheet.lastTestedLabel}
            saving={sheet.saving}
            error={sheet.error}
          />
        ) : null
      }
    />
  )
}
