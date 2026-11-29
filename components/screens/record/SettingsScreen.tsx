import React from 'react'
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

export interface SettingsScreenProps {
  sport: Sport | string
  scheme: Scheme
  /** Sample connector address. A real build derives this from its Convex URL. */
  connectorAddress?: string
  analyticsOn?: boolean
  onOpenRow?: (row: SettingsRowId) => void
  onCopyAddress?: () => void
  onDeleteAccount?: () => void
  onBack?: () => void
  testID?: string
}

/**
 * App settings, in the arrangement the app already ships. Privacy, the Claude
 * connector, support and legal, then delete. No theme picker, no promo, no
 * filled button. Delete stays a row of words.
 */
export function SettingsScreen({
  sport,
  scheme,
  connectorAddress = 'https://example.convex.site/mcp',
  analyticsOn = true,
  onOpenRow,
  onCopyAddress,
  onDeleteAccount,
  onBack,
  testID = 'settings',
}: SettingsScreenProps) {
  const open = (row: SettingsRowId) => () => onOpenRow?.(row)

  return (
    <RecordShell
      sport={sport}
      scheme={scheme}
      title="App settings"
      onBack={onBack}
      testID={testID}
    >
      <RecordGroup sport={sport} scheme={scheme} label="Privacy" testID={`${testID}-privacy-group`}>
        <RecordRow
          label="Share anonymous usage analytics"
          value={analyticsOn ? 'On' : 'Off'}
          onPress={open('analytics')}
          testID={`${testID}-analytics`}
        />
      </RecordGroup>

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
              <Body fontWeight="600" testID={`${testID}-address`}>
                {connectorAddress}
              </Body>
              <TextAction label="Copy" onPress={onCopyAddress} testID={`${testID}-copy`} />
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
    </RecordShell>
  )
}
