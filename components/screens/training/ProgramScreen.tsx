import React from 'react'
import { Pressable } from 'react-native'
import { Check, ChevronRight } from '@tamagui/lucide-icons'
import { View, XStack, YStack } from 'tamagui'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import type { ProgramWeekRow, ScorebugData } from '../../../lib/trainingScreens'
import { SportBoard } from '../../board/SportBoard'
import {
  Body,
  Display,
  Divider,
  Overline,
  Scorebug,
  Supporting,
  SystemThemeProvider,
  TextAction,
  useSystemRoles,
  type SystemTabId,
} from '../../system'
import { ListCard, MIN_TOUCH, TrainingScreen, ROW_PRESS } from './TrainingParts'

export interface ProgramScreenProps {
  sport?: Sport | string
  scheme?: Scheme
  scorebug: ScorebugData
  /** "Build phase · Weeks 1–4" */
  phaseLabel: string
  /** The current phase's weeks, in order. */
  weeks: readonly ProgramWeekRow[]
  /** A one-off line under the scorebug, such as the welcome visit's "Up next". */
  notice?: string | null
  onViewWeekSchedule?: () => void
  onOpenCurrentWeek?: () => void
  onSelectTab?: (tab: SystemTabId) => void
  testID?: string
}

function sessionsWord(count: number): string {
  return `${count} ${count === 1 ? 'session' : 'sessions'}`
}

/** Plain rows in the words: done weeks with a check, later weeks with their count. */
function WeekRows({
  rows,
  sport,
  scheme,
  testID,
  cardTestID,
}: {
  rows: readonly ProgramWeekRow[]
  sport: Sport | string
  scheme: Scheme
  testID: string
  cardTestID: string
}) {
  const roles = useSystemRoles()
  if (rows.length === 0) return null
  return (
    <ListCard surface="board" testID={cardTestID}>
      {rows.map((row, index) => {
        const done = row.status === 'done'
        return (
          <YStack key={row.week}>
            {index > 0 ? <Divider sport={sport} scheme={scheme} inset={16} /> : null}
            <XStack
              testID={`${testID}-week-${row.week}`}
              minH={44}
              px="$4"
              gap="$3"
              items="center"
              accessible
              accessibilityLabel={`Week ${row.week}, ${done ? 'Done' : sessionsWord(row.sessions)}`}
            >
              <YStack aria-hidden width={16} items="center">
                {done ? <Check size={16} color={roles.words} /> : null}
              </YStack>
              <Body flex={1} numeric>{`Week ${row.week}`}</Body>
              {done ? <Body>Done</Body> : <Supporting numeric>{sessionsWord(row.sessions)}</Supporting>}
            </XStack>
          </YStack>
        )
      })}
    </ListCard>
  )
}

function ProgramInner({
  sport,
  scheme,
  scorebug,
  phaseLabel,
  weeks,
  notice,
  onViewWeekSchedule,
  onOpenCurrentWeek,
  onSelectTab,
  testID,
}: Required<Pick<ProgramScreenProps, 'sport' | 'scheme' | 'testID'>> &
  Omit<ProgramScreenProps, 'sport' | 'scheme' | 'testID'>) {
  const roles = useSystemRoles()
  const done = weeks.filter((row) => row.status === 'done')
  const current = weeks.find((row) => row.status === 'current')
  const later = weeks.filter((row) => row.status === 'upcoming')

  return (
    <TrainingScreen
      sport={sport}
      scheme={scheme}
      ground="board"
      activeTab="program"
      onSelectTab={onSelectTab}
      testID={testID}
    >
      <YStack gap="$3">
        <Display testID={`${testID}-title`}>Program</Display>
        <Scorebug
          sport={sport}
          scheme={scheme}
          week={scorebug.week}
          phase={scorebug.phase}
          phaseStep={scorebug.phaseStep}
          phaseOf={scorebug.phaseOf}
          season={scorebug.season}
          surface="board"
          testID={`${testID}-scorebug`}
        />
        {notice ? <Supporting testID={`${testID}-notice`}>{notice}</Supporting> : null}
      </YStack>

      {/* The play, already drawn. No calendar on it. */}
      <SportBoard
        sport={sport}
        scheme={scheme}
        variant="program"
        testID={`${testID}-board`}
        style={{ width: '100%', height: 296 }}
      />

      <YStack gap="$2">
        <XStack items="center" justify="space-between" gap="$3">
          <Overline flex={1}>{phaseLabel}</Overline>
          <TextAction
            label="View week schedule"
            onPress={onViewWeekSchedule}
            sport={sport}
            scheme={scheme}
            testID={`${testID}-view-week`}
          />
        </XStack>

        <WeekRows rows={done} sport={sport} scheme={scheme} testID={testID} cardTestID={`${testID}-weeks-done`} />

        {current ? (
          <ListCard surface="board" testID={`${testID}-week-current`}>
            <Pressable
              onPress={onOpenCurrentWeek}
              accessibilityRole="button"
              accessibilityLabel={`Week ${current.week}, Current, ${sessionsWord(current.sessions)}`}
              style={{ ...ROW_PRESS, minHeight: MIN_TOUCH + 8, justifyContent: 'center' }}
            >
              <XStack px="$4" gap="$3" items="center" pointerEvents="none">
                <View aria-hidden width={10} height={10} rounded={5} bg={roles.marker} />
                <Body flex={1} fontWeight="700" numeric>
                  {`Week ${current.week}`}
                </Body>
                <Supporting numeric>{`Current · ${sessionsWord(current.sessions)}`}</Supporting>
                <YStack aria-hidden>
                  <ChevronRight size={18} color={roles.words} />
                </YStack>
              </XStack>
            </Pressable>
          </ListCard>
        ) : null}

        <WeekRows rows={later} sport={sport} scheme={scheme} testID={testID} cardTestID={`${testID}-weeks-later`} />
      </YStack>
    </TrainingScreen>
  )
}

/**
 * Program (Board). The play already drawn on `boardSurface`, the scorebug,
 * and the phase's weeks in the words. No calendar on the play.
 */
export function ProgramScreen({
  sport = DEFAULT_SPORT,
  scheme = 'chalkboard',
  testID = 'program',
  ...rest
}: ProgramScreenProps) {
  return (
    <SystemThemeProvider sport={sport} scheme={scheme}>
      <ProgramInner sport={sport} scheme={scheme} testID={testID} {...rest} />
    </SystemThemeProvider>
  )
}
