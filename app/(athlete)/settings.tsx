import { useEffect, useRef, useState } from 'react'
import { Platform, Share } from 'react-native'
import { useRouter } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { mcpAddress } from '../../lib/mcpAddress'
import { useAuth } from '../../hooks/useAuth'
import { useAthleteTheme } from '../../hooks/useAthleteTheme'
import { useTelemetryPreferences } from '../../hooks/useTelemetryPreferences'
import { ReplayExcludedSurface } from '../../components/ReplayExcludedSurface'
import { HealthDisclaimerSheet } from '../../components/settings/HealthDisclaimerSheet'
import { DeleteAccountSheet } from '../../components/settings/DeleteAccountSheet'
import { SettingsScreen, type SettingsRowId } from '../../components/screens/record/SettingsScreen'
import { LEGAL_URLS } from '../../lib/legal'
import type { AthleteAgeGroup } from '../../lib/sessionReplayGate'

function openLink(url: string) {
  WebBrowser.openBrowserAsync(url).catch((error) => {
    console.error('Failed to open link:', error)
  })
}

/**
 * Copies the address on web. Native has no clipboard module in this build,
 * so it opens the share sheet, which offers Copy.
 */
function useAddressAction(address: string | null) {
  const isWeb = Platform.OS === 'web'
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const onPress = async () => {
    if (!address) return
    try {
      if (isWeb) {
        await navigator.clipboard.writeText(address)
        setCopied(true)
        if (timer.current) clearTimeout(timer.current)
        timer.current = setTimeout(() => setCopied(false), 2000)
      } else {
        await Share.share({ message: address })
      }
    } catch (error) {
      console.error('Failed to copy the connector address:', error)
    }
  }

  return {
    label: isWeb ? (copied ? 'Copied' : 'Copy') : 'Share',
    accessibilityLabel: isWeb ? 'Copy connector address' : 'Share connector address',
    status: isWeb ? (copied ? 'Connector address copied' : '') : undefined,
    onPress,
  }
}

/**
 * App settings: the record SettingsScreen with the live behaviours. Privacy
 * preferences, the Claude connector address from this build's Convex URL,
 * support and legal links, the disclaimer, and delete account. Sign out is on
 * Profile.
 */
export default function AthleteSettingsScreen() {
  const address = mcpAddress(process.env.EXPO_PUBLIC_CONVEX_URL)
  const router = useRouter()
  const { user, hasCompletedIntake } = useAuth()
  const { sport, scheme, program } = useAthleteTheme()
  const telemetry = useTelemetryPreferences({
    analyticsOptOut: user?.analyticsOptOut === true,
    sessionReplayOptIn: user?.sessionReplayOptIn === true,
    hasCompletedIntake,
    ageGroup: (program?.ageGroup ?? undefined) as AthleteAgeGroup | undefined,
  })
  const addressAction = useAddressAction(address)
  const [disclaimerOpen, setDisclaimerOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const onOpenRow = (row: SettingsRowId) => {
    if (row === 'support') openLink(LEGAL_URLS.support)
    else if (row === 'privacy') openLink(LEGAL_URLS.privacy)
    else if (row === 'terms') openLink(LEGAL_URLS.terms)
    else if (row === 'disclaimer') setDisclaimerOpen(true)
  }

  return (
    <ReplayExcludedSurface>
      <SettingsScreen
        sport={sport}
        scheme={scheme}
        connectorAddress={address}
        copyLabel={addressAction.label}
        copyAccessibilityLabel={addressAction.accessibilityLabel}
        copyStatus={addressAction.status}
        onCopyAddress={addressAction.onPress}
        showPrivacy={Boolean(user)}
        analyticsOn={telemetry.analyticsOn}
        onToggleAnalytics={telemetry.setAnalytics}
        replay={telemetry.replay}
        privacySaving={telemetry.saving}
        privacyError={telemetry.error}
        onOpenRow={onOpenRow}
        showAccount={Boolean(user)}
        onDeleteAccount={() => setDeleteOpen(true)}
        // Explicit route: on web, back() can leave the app or land on Today
        onBack={() => router.navigate('/(athlete)/profile')}
        overlay={
          <>
            <HealthDisclaimerSheet open={disclaimerOpen} onOpenChange={setDisclaimerOpen} />
            {user ? <DeleteAccountSheet open={deleteOpen} onOpenChange={setDeleteOpen} /> : null}
          </>
        }
      />
    </ReplayExcludedSurface>
  )
}
