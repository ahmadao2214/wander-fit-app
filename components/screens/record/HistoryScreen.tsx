import React from 'react'
import { Check } from '@tamagui/lucide-icons'
import { XStack, YStack } from 'tamagui'
import type { Scheme, Sport } from '../../../lib/sportTokens'
import {
  Body,
  Overline,
  Supporting,
  SurfaceCard,
  useSystemRoles,
  type SystemTabId,
} from '../../system'
import { RecordShell } from './RecordShell'

export interface HistorySession {
  id: string
  /** Descriptive template name, no day numbers (AGENTS.md). */
  name: string
  /** e.g. `Wed, Nov 25` */
  dateLabel: string
  minutes: number
  /** Phase word: Build, Train, or Sharpen. Words only, no fill. */
  phase: 'Build' | 'Train' | 'Sharpen'
}

export interface HistoryWeek {
  /** e.g. `This week` */
  label: string
  sessions: readonly HistorySession[]
}

/** The Figma sample: three sessions a week, the latest Wed, Nov 25 · 45 min · Build. */
export const SAMPLE_HISTORY_WEEKS: readonly HistoryWeek[] = [
  {
    label: 'This week',
    sessions: [
      { id: 's6', name: 'Lower Body Foundation', dateLabel: 'Wed, Nov 25', minutes: 45, phase: 'Build' },
      { id: 's5', name: 'Upper Push/Pull', dateLabel: 'Tue, Nov 24', minutes: 40, phase: 'Build' },
      { id: 's4', name: 'Power & Conditioning', dateLabel: 'Mon, Nov 23', minutes: 35, phase: 'Build' },
    ],
  },
  {
    label: 'Last week',
    sessions: [
      { id: 's3', name: 'Lower Body Foundation', dateLabel: 'Sat, Nov 21', minutes: 44, phase: 'Build' },
      { id: 's2', name: 'Power & Conditioning', dateLabel: 'Fri, Nov 20', minutes: 35, phase: 'Build' },
      { id: 's1', name: 'Upper Push/Pull', dateLabel: 'Wed, Nov 18', minutes: 41, phase: 'Build' },
    ],
  },
]

export function sessionMeta(session: HistorySession): string {
  return `${session.dateLabel} · ${session.minutes} min · ${session.phase}`
}

export interface HistoryScreenProps {
  sport: Sport | string
  scheme: Scheme
  weeks?: readonly HistoryWeek[]
  onSelectTab?: (tab: SystemTabId) => void
  testID?: string
}

function SessionRow({
  sport,
  scheme,
  session,
  testID,
}: {
  sport: Sport | string
  scheme: Scheme
  session: HistorySession
  testID: string
}) {
  const roles = useSystemRoles()
  return (
    <SurfaceCard sport={sport} scheme={scheme} testID={testID}>
      <XStack items="center" gap="$3">
        <YStack flex={1} shrink={1} gap="$1">
          <Body fontWeight="600" testID={`${testID}-name`}>
            {session.name}
          </Body>
          <Supporting numeric testID={`${testID}-meta`}>
            {sessionMeta(session)}
          </Supporting>
        </YStack>
        {/* Status is not a colour role: done is the word Done in the words colour. */}
        <XStack items="center" gap="$1.5" shrink={0}>
          <YStack accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden>
            <Check size={16} color={roles.words} />
          </YStack>
          <Body fontWeight="600" testID={`${testID}-status`}>
            Done
          </Body>
        </XStack>
      </XStack>
    </SurfaceCard>
  )
}

/**
 * History (DESIGN.md: Instrument). Completed sessions grouped by week.
 * No play. Done is the word in the words colour, not a green chip.
 */
export function HistoryScreen({
  sport,
  scheme,
  weeks = SAMPLE_HISTORY_WEEKS,
  onSelectTab,
  testID = 'history',
}: HistoryScreenProps) {
  const total = weeks.reduce((sum, week) => sum + week.sessions.length, 0)

  return (
    <RecordShell
      sport={sport}
      scheme={scheme}
      title="History"
      supporting={`${total} ${total === 1 ? 'workout' : 'workouts'} logged`}
      activeTab="history"
      onSelectTab={onSelectTab}
      testID={testID}
    >
      {weeks.map((week, weekIndex) => (
        <YStack key={week.label} gap="$2" testID={`${testID}-week-${weekIndex}`}>
          <Overline>{week.label}</Overline>
          <YStack gap="$2.5">
            {week.sessions.map((session) => (
              <SessionRow
                key={session.id}
                sport={sport}
                scheme={scheme}
                session={session}
                testID={`${testID}-session-${session.id}`}
              />
            ))}
          </YStack>
        </YStack>
      ))}
    </RecordShell>
  )
}
