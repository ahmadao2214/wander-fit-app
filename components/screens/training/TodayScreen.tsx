import React from 'react'
import { Pressable } from 'react-native'
import { ChevronRight } from '@tamagui/lucide-icons'
import { XStack, YStack } from 'tamagui'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import {
  ActionButton,
  Body,
  Caption,
  Display,
  Divider,
  Overline,
  Scorebug,
  SectionTitle,
  Supporting,
  SystemThemeProvider,
  Title,
  useSystemRoles,
  type SystemTabId,
} from '../../system'
import { ListCard, MIN_TOUCH, ProgressSegments, TrainingScreen, ROW_PRESS } from './TrainingParts'
import {
  SAMPLE_LIFTS,
  SAMPLE_SCOREBUG,
  SAMPLE_UP_NEXT,
  SAMPLE_WORKOUT,
  prescriptionWithLoad,
} from './trainingSample'

export interface TodayScreenProps {
  sport?: Sport | string
  scheme?: Scheme
  onStartWorkout?: () => void
  onOpenWorkout?: () => void
  onOpenProgram?: () => void
  onOpenUpNext?: () => void
  onSelectTab?: (tab: SystemTabId) => void
  testID?: string
}

/** Header shared by Today and Today paused: the Display, the date, and the scorebug. */
export function TodayHeader({
  sport,
  scheme,
  onOpenProgram,
  testID,
}: {
  sport: Sport | string
  scheme: Scheme
  onOpenProgram?: () => void
  testID: string
}) {
  return (
    <YStack gap="$3">
      <YStack gap="$0.5">
        <Display testID={`${testID}-title`}>
          Today
        </Display>
        <Supporting testID={`${testID}-date`}>{SAMPLE_WORKOUT.dateLabel}</Supporting>
      </YStack>
      <Scorebug
        sport={sport}
        scheme={scheme}
        week={SAMPLE_SCOREBUG.week}
        phase={SAMPLE_SCOREBUG.phase}
        phaseStep={SAMPLE_SCOREBUG.phaseStep}
        phaseOf={SAMPLE_SCOREBUG.phaseOf}
        season={SAMPLE_SCOREBUG.season}
        surface="instrument"
        onPress={onOpenProgram}
        testID={`${testID}-scorebug`}
      />
    </YStack>
  )
}

function TodayInner({
  sport,
  scheme,
  onStartWorkout,
  onOpenWorkout,
  onOpenProgram,
  onOpenUpNext,
  onSelectTab,
  testID,
}: Required<Pick<TodayScreenProps, 'sport' | 'scheme' | 'testID'>> &
  Omit<TodayScreenProps, 'sport' | 'scheme' | 'testID'>) {
  const roles = useSystemRoles()
  const preview = SAMPLE_LIFTS.slice(0, 2)
  const rest = SAMPLE_LIFTS.slice(2)

  return (
    <TrainingScreen
      sport={sport}
      scheme={scheme}
      ground="instrument"
      activeTab="today"
      onSelectTab={onSelectTab}
      testID={testID}
    >
      <TodayHeader sport={sport} scheme={scheme} onOpenProgram={onOpenProgram} testID={testID} />

      <ListCard testID={`${testID}-workout-card`}>
        <YStack p="$4" gap="$3">
          <Pressable
            onPress={onOpenWorkout}
            accessibilityRole="button"
            accessibilityLabel={`${SAMPLE_WORKOUT.name}, ${SAMPLE_WORKOUT.weekLabel}. Open workout.`}
            style={{ ...ROW_PRESS, minHeight: MIN_TOUCH }}
          >
            <XStack items="center" justify="space-between" gap="$3" pointerEvents="none">
              <YStack flex={1} gap="$0.5">
                <SectionTitle testID={`${testID}-workout-name`}>{SAMPLE_WORKOUT.name}</SectionTitle>
                <Supporting numeric>{SAMPLE_WORKOUT.weekLabel}</Supporting>
              </YStack>
              <YStack aria-hidden>
                <ChevronRight size={20} color={roles.words} />
              </YStack>
            </XStack>
          </Pressable>

          <ProgressSegments total={4} filled={3} current={3} />

          <XStack gap="$6" testID={`${testID}-workout-stats`}>
            <YStack>
              <Title numeric testID={`${testID}-minutes`}>
                {String(SAMPLE_WORKOUT.minutes)}
              </Title>
              <Supporting>min</Supporting>
            </YStack>
            <YStack>
              <Title numeric testID={`${testID}-exercises`}>
                {String(SAMPLE_WORKOUT.exerciseCount)}
              </Title>
              <Supporting>exercises</Supporting>
            </YStack>
          </XStack>

          <Divider sport={sport} scheme={scheme} />

          <YStack gap="$1.5">
            {preview.map((lift) => (
              <XStack key={lift.id} justify="space-between" gap="$3">
                <Body>{lift.name}</Body>
                <Body numeric>{prescriptionWithLoad(lift)}</Body>
              </XStack>
            ))}
            <Caption testID={`${testID}-more`}>
              {`+${rest.length} more · ${rest.map((lift) => lift.shortName).join(', ')}`}
            </Caption>
          </YStack>

          <ActionButton
            label="Start Workout"
            onPress={onStartWorkout}
            sport={sport}
            scheme={scheme}
            testID={`${testID}-primary`}
          />
        </YStack>
      </ListCard>

      <YStack gap="$2">
        <Overline>Up next</Overline>
        <ListCard testID={`${testID}-up-next`}>
          <Pressable
            onPress={onOpenUpNext}
            accessibilityRole="button"
            accessibilityLabel={`Up next: Friday 27, ${SAMPLE_UP_NEXT.name}, ${SAMPLE_UP_NEXT.meta}`}
            style={{ ...ROW_PRESS, minHeight: 64, justifyContent: 'center' }}
          >
            <XStack px="$4" py="$2.5" gap="$4" items="center" pointerEvents="none">
              <YStack items="center" minW={32}>
                <Caption>{SAMPLE_UP_NEXT.dayShort}</Caption>
                <SectionTitle numeric accessibilityRole="text">
                  {String(SAMPLE_UP_NEXT.date)}
                </SectionTitle>
              </YStack>
              <YStack flex={1} gap="$0.5">
                <Body fontWeight="600">{SAMPLE_UP_NEXT.name}</Body>
                <Supporting numeric>{SAMPLE_UP_NEXT.meta}</Supporting>
              </YStack>
              <YStack aria-hidden>
                <ChevronRight size={20} color={roles.words} />
              </YStack>
            </XStack>
          </Pressable>
        </ListCard>
      </YStack>
    </TrainingScreen>
  )
}

/**
 * Today (Instrument). No play. The scorebug, today's session, and the one
 * filled button: Start Workout.
 */
export function TodayScreen({
  sport = DEFAULT_SPORT,
  scheme = 'chalkboard',
  testID = 'today',
  ...rest
}: TodayScreenProps) {
  return (
    <SystemThemeProvider sport={sport} scheme={scheme}>
      <TodayInner sport={sport} scheme={scheme} testID={testID} {...rest} />
    </SystemThemeProvider>
  )
}
