import React from 'react'
import { Pressable } from 'react-native'
import { Check, ChevronRight } from '@tamagui/lucide-icons'
import { View, XStack, YStack } from 'tamagui'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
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
import { SAMPLE_SCOREBUG } from './trainingSample'

const DONE_WEEKS = [1, 2, 3] as const

export interface ProgramScreenProps {
  sport?: Sport | string
  scheme?: Scheme
  onViewWeekSchedule?: () => void
  onOpenCurrentWeek?: () => void
  onSelectTab?: (tab: SystemTabId) => void
  testID?: string
}

function ProgramInner({
  sport,
  scheme,
  onViewWeekSchedule,
  onOpenCurrentWeek,
  onSelectTab,
  testID,
}: Required<Pick<ProgramScreenProps, 'sport' | 'scheme' | 'testID'>> &
  Omit<ProgramScreenProps, 'sport' | 'scheme' | 'testID'>) {
  const roles = useSystemRoles()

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
        <Display testID={`${testID}-title`}>
          Program
        </Display>
        <Scorebug
          sport={sport}
          scheme={scheme}
          week={SAMPLE_SCOREBUG.week}
          phase={SAMPLE_SCOREBUG.phase}
          phaseStep={SAMPLE_SCOREBUG.phaseStep}
          phaseOf={SAMPLE_SCOREBUG.phaseOf}
          season={SAMPLE_SCOREBUG.season}
          surface="board"
          testID={`${testID}-scorebug`}
        />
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
          <Overline>Build phase · Weeks 1–4</Overline>
          <TextAction
            label="View week schedule"
            onPress={onViewWeekSchedule}
            sport={sport}
            scheme={scheme}
            testID={`${testID}-view-week`}
          />
        </XStack>

        <ListCard surface="board" testID={`${testID}-weeks-done`}>
          {DONE_WEEKS.map((week, index) => (
            <YStack key={week}>
              {index > 0 ? <Divider sport={sport} scheme={scheme} inset={16} /> : null}
              <XStack
                testID={`${testID}-week-${week}`}
                minH={44}
                px="$4"
                gap="$3"
                items="center"
                accessible
                accessibilityLabel={`Week ${week}, Done`}
              >
                <YStack aria-hidden>
                  <Check size={16} color={roles.words} />
                </YStack>
                <Body flex={1} numeric>{`Week ${week}`}</Body>
                <Body>Done</Body>
              </XStack>
            </YStack>
          ))}
        </ListCard>

        <ListCard surface="board" testID={`${testID}-week-current`}>
          <Pressable
            onPress={onOpenCurrentWeek}
            accessibilityRole="button"
            accessibilityLabel="Week 4, Current, 5 sessions"
            style={{ ...ROW_PRESS, minHeight: MIN_TOUCH + 8, justifyContent: 'center' }}
          >
            <XStack px="$4" gap="$3" items="center" pointerEvents="none">
              <View aria-hidden width={10} height={10} rounded={5} bg={roles.marker} />
              <Body flex={1} fontWeight="700" numeric>
                Week 4
              </Body>
              <Supporting numeric>Current · 5 sessions</Supporting>
              <YStack aria-hidden>
                <ChevronRight size={18} color={roles.words} />
              </YStack>
            </XStack>
          </Pressable>
        </ListCard>
      </YStack>
    </TrainingScreen>
  )
}

/**
 * Program (Board). The play already drawn on `boardSurface`, the scorebug,
 * and weeks 1–4 in the words. No calendar on the play.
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
