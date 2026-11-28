import React from 'react'
import { resolveSportSlug, type Scheme, type Sport } from '../../../lib/sportTokens'
import { SPORT_DISPLAY_NAMES } from '../onboarding/FirstRunSportScreen'
import { TextAction } from '../../system'
import { RecordGroup, RecordRow } from './RecordRow'
import { RecordShell } from './RecordShell'

export type SettingsRowId =
  | 'theme'
  | 'sport'
  | 'first-game'
  | 'training-days'
  | 'units'
  | 'notifications'
  | 'season-pass'

export interface SettingsScreenProps {
  sport: Sport | string
  scheme: Scheme
  /** e.g. `Feb 12`, or `No set season`. */
  firstGameLabel?: string
  daysPerWeek?: number
  units?: 'lb' | 'kg'
  notificationsOn?: boolean
  onOpenRow?: (row: SettingsRowId) => void
  onDeleteAccount?: () => void
  onBack?: () => void
  testID?: string
}

const SCHEME_NAMES: Record<Scheme, string> = {
  chalkboard: 'Chalkboard',
  whiteboard: 'Whiteboard',
}

/**
 * Settings (DESIGN.md: Instrument). Grouped rows. No promo banner, no
 * filled button. The account action stays text. No play.
 */
export function SettingsScreen({
  sport,
  scheme,
  firstGameLabel = 'Feb 12',
  daysPerWeek = 3,
  units = 'lb',
  notificationsOn = true,
  onOpenRow,
  onDeleteAccount,
  onBack,
  testID = 'settings',
}: SettingsScreenProps) {
  const open = (row: SettingsRowId) => () => onOpenRow?.(row)

  return (
    <RecordShell sport={sport} scheme={scheme} title="Settings" onBack={onBack} testID={testID}>
      <RecordGroup sport={sport} scheme={scheme} label="Appearance" testID={`${testID}-appearance`}>
        <RecordRow label="Theme" value={SCHEME_NAMES[scheme]} onPress={open('theme')} testID={`${testID}-theme`} />
      </RecordGroup>

      <RecordGroup sport={sport} scheme={scheme} label="Training" testID={`${testID}-training`}>
        <RecordRow
          label="Sport"
          value={SPORT_DISPLAY_NAMES[resolveSportSlug(sport)]}
          onPress={open('sport')}
          testID={`${testID}-sport`}
        />
        <RecordRow
          label="First game"
          value={firstGameLabel}
          numericValue
          onPress={open('first-game')}
          testID={`${testID}-first-game`}
        />
        <RecordRow
          label="Training days"
          value={`${daysPerWeek} a week`}
          numericValue
          onPress={open('training-days')}
          testID={`${testID}-training-days`}
        />
        <RecordRow label="Units" value={units} onPress={open('units')} testID={`${testID}-units`} />
      </RecordGroup>

      <RecordGroup sport={sport} scheme={scheme} label="Account" testID={`${testID}-account`}>
        <RecordRow
          label="Notifications"
          value={notificationsOn ? 'On' : 'Off'}
          onPress={open('notifications')}
          testID={`${testID}-notifications`}
        />
        <RecordRow
          label="Season Pass"
          value="Manage"
          onPress={open('season-pass')}
          testID={`${testID}-season-pass`}
        />
      </RecordGroup>

      <TextAction
        label="Delete account"
        onPress={onDeleteAccount}
        testID={`${testID}-delete-account`}
      />
    </RecordShell>
  )
}
