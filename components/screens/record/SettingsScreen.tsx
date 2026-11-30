import React, { type ReactNode } from 'react'
import { Text } from 'react-native'
import { FileText, HeartPulse, LifeBuoy, Shield, Trash2 } from '@tamagui/lucide-icons'
import { XStack, YStack } from 'tamagui'
import type { Scheme, Sport } from '../../../lib/sportTokens'
import { Body, SectionTitle, Supporting, SurfaceCard, TextAction } from '../../system'
import { RecordGroup, RecordRow } from './RecordRow'
import { RecordShell } from './RecordShell'

export type SettingsRowId = 'support' | 'privacy' | 'terms' | 'disclaimer' | 'analytics' | 'delete'

const CLAUDE_STEPS = [
  'On claude.ai or the Claude desktop app, open Settings, then Connectors, and add a custom connector.',
  'Name it AsraFit and paste the address above.',
  'Select Connect and sign in with the same account you use in this app.',
  'Open Claude on this phone and ask what today is. A change to a day waits for you to accept it.',
] as const

export const ANALYTICS_ON_COPY = 'Helps us make workouts better. Never includes your name or email.'
export const ANALYTICS_OFF_COPY = "Off. AsraFit doesn't send usage data from this account."
const REPLAY_COPY =
  'Records masked layout interactions on web to spot UI bugs. All text and inputs are masked, and Profile, Settings, and Intake are never recorded.'

export interface SettingsReplayRow {
  on: boolean
  disabled?: boolean
  onToggle: (next: boolean) => void
}

export interface SettingsScreenProps {
  sport: Sport | string
  scheme: Scheme
  /**
   * The Claude connector address. A real build derives it from its Convex
   * URL; `null` says the build has none. Defaults to a sample for stories.
   */
  connectorAddress?: string | null
  /** The address action: "Copy" (web), "Copied", or "Share" (native). */
  copyLabel?: string
  copyAccessibilityLabel?: string
  /** Read by screen readers after a copy. Set (even to '') to mount the live region. */
  copyStatus?: string
  onCopyAddress?: () => void
  /** Hides the Privacy group (no signed-in athlete). */
  showPrivacy?: boolean
  analyticsOn?: boolean
  /** Flips analytics. Without it, the row calls `onOpenRow('analytics')`. */
  onToggleAnalytics?: (next: boolean) => void
  /** The adult web replay switch, shown only when the gate allows it. */
  replay?: SettingsReplayRow | null
  /** A preference is saving: the switches wait. */
  privacySaving?: boolean
  privacyError?: string | null
  onOpenRow?: (row: SettingsRowId) => void
  /** Hides the Account group (no signed-in athlete). */
  showAccount?: boolean
  onDeleteAccount?: () => void
  onBack?: () => void
  /** Rendered after the screen (the disclaimer and delete sheets). */
  overlay?: ReactNode
  testID?: string
}

/**
 * App settings, in the arrangement the app already ships. Privacy, the Claude
 * connector, support and legal, then delete. No theme picker, no promo, no
 * filled button. Delete stays a row of words. Sign out lives on Profile.
 */
export function SettingsScreen({
  sport,
  scheme,
  connectorAddress = 'https://example.convex.site/mcp',
  copyLabel = 'Copy',
  copyAccessibilityLabel,
  copyStatus,
  onCopyAddress,
  showPrivacy = true,
  analyticsOn = true,
  onToggleAnalytics,
  replay = null,
  privacySaving = false,
  privacyError = null,
  onOpenRow,
  showAccount = true,
  onDeleteAccount,
  onBack,
  overlay,
  testID = 'settings',
}: SettingsScreenProps) {
  const open = (row: SettingsRowId) => () => onOpenRow?.(row)
  const toggleAnalytics = onToggleAnalytics
    ? () => onToggleAnalytics(!analyticsOn)
    : open('analytics')

  return (
    <RecordShell
      sport={sport}
      scheme={scheme}
      title="App settings"
      onBack={onBack}
      overlay={overlay}
      testID={testID}
    >
      {showPrivacy ? (
        <YStack gap="$2">
          <RecordGroup sport={sport} scheme={scheme} label="Privacy" testID={`${testID}-privacy-group`}>
            <RecordRow
              label="Share anonymous usage analytics"
              supporting={analyticsOn ? ANALYTICS_ON_COPY : ANALYTICS_OFF_COPY}
              value={analyticsOn ? 'On' : 'Off'}
              checked={analyticsOn}
              disabled={privacySaving}
              onPress={toggleAnalytics}
              testID={`${testID}-analytics`}
            />
            {replay ? (
              <RecordRow
                label="Help test with masked screen replays"
                supporting={REPLAY_COPY}
                value={replay.on ? 'On' : 'Off'}
                checked={replay.on}
                disabled={privacySaving || replay.disabled}
                onPress={() => replay.onToggle(!replay.on)}
                testID={`${testID}-replay`}
              />
            ) : null}
          </RecordGroup>
          {privacyError ? (
            <Supporting role="alert" testID={`${testID}-privacy-error`}>
              {privacyError}
            </Supporting>
          ) : null}
        </YStack>
      ) : null}

      <YStack gap="$3" testID={`${testID}-claude`}>
        <YStack gap="$1">
          <SectionTitle>Use with Claude</SectionTitle>
          <Supporting>
            Claude can read your program and, after you accept, reorder today’s exercises or swap
            two days. Logging sets stays in this app.
          </Supporting>
        </YStack>
        <SurfaceCard sport={sport} scheme={scheme} testID={`${testID}-connector`}>
          <YStack gap="$4">
            <YStack gap="$1">
              <Supporting>Connector address</Supporting>
              {connectorAddress ? (
                <>
                  <Body fontWeight="600" selectable testID={`${testID}-address`}>
                    {connectorAddress}
                  </Body>
                  <TextAction
                    label={copyLabel}
                    accessibilityLabel={copyAccessibilityLabel}
                    onPress={onCopyAddress}
                    testID={`${testID}-copy`}
                  />
                  {copyStatus !== undefined ? (
                    // Mounted before the copy so screen readers pick up the change
                    <Text role="status" testID={`${testID}-copy-status`} style={SR_ONLY}>
                      {copyStatus}
                    </Text>
                  ) : null}
                </>
              ) : (
                <Body testID={`${testID}-no-address`}>This build has no connector address.</Body>
              )}
            </YStack>
            <YStack gap="$3">
              {CLAUDE_STEPS.map((step, index) => (
                <XStack key={step} gap="$3" items="flex-start" testID={`${testID}-step-${index + 1}`}>
                  <Supporting numeric shrink={0}>{String(index + 1)}</Supporting>
                  <Body flex={1}>{step}</Body>
                </XStack>
              ))}
            </YStack>
          </YStack>
        </SurfaceCard>
      </YStack>

      <RecordGroup sport={sport} scheme={scheme} label="Support & legal" testID={`${testID}-legal`}>
        <RecordRow
          icon={LifeBuoy}
          label="Help & Support"
          external
          onPress={open('support')}
          testID={`${testID}-support`}
        />
        <RecordRow
          icon={Shield}
          label="Privacy Policy"
          external
          onPress={open('privacy')}
          testID={`${testID}-privacy`}
        />
        <RecordRow
          icon={FileText}
          label="Terms of Service"
          external
          onPress={open('terms')}
          testID={`${testID}-terms`}
        />
        <RecordRow
          icon={HeartPulse}
          label="Health & Fitness Disclaimer"
          onPress={open('disclaimer')}
          testID={`${testID}-disclaimer`}
        />
      </RecordGroup>

      {showAccount ? (
        <YStack gap="$2" testID={`${testID}-account`}>
          <RecordGroup sport={sport} scheme={scheme} label="Account" testID={`${testID}-account-rows`}>
            <RecordRow
              icon={Trash2}
              label="Delete account"
              onPress={onDeleteAccount}
              testID={`${testID}-delete-account`}
            />
          </RecordGroup>
          <Supporting>
            Deletes your program, workout history and 1RM maxes from AsraFit for good.
          </Supporting>
        </YStack>
      ) : null}
    </RecordShell>
  )
}

// Visually hidden, still read by screen readers
const SR_ONLY = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  opacity: 0,
} as const
