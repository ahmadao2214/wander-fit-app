import React from 'react'
import { Pressable } from 'react-native'
import { ChevronRight } from '@tamagui/lucide-icons'
import { XStack, YStack } from 'tamagui'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import type {
  CheckInData,
  ScorebugData,
  TodayWorkoutData,
  UpNextData,
} from '../../../lib/trainingScreens'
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
  TextAction,
  Title,
  useSystemRoles,
  type SystemTabId,
} from '../../system'
import { DoneWord, ListCard, MIN_TOUCH, ProgressSegments, TrainingScreen, ROW_PRESS } from './TrainingParts'

/** Lifts listed in full on the card; the rest go on the "+N more" line. */
const PREVIEW_LIFTS = 2

export interface TodayScreenProps {
  sport?: Sport | string
  scheme?: Scheme
  /** "Wednesday, Nov 25" */
  dateLabel: string
  /** Null when there is no program yet. */
  scorebug: ScorebugData | null
  /** Null on a rest day. */
  workout: TodayWorkoutData | null
  upNext: UpNextData | null
  /** A finished phase waiting on the check-in. */
  checkIn?: CheckInData | null
  onStartWorkout?: () => void
  onOpenWorkout?: () => void
  onOpenProgram?: () => void
  onOpenUpNext?: () => void
  onOpenCheckIn?: () => void
  /** No program yet: start the setup. */
  onGetStarted?: () => void
  onSelectTab?: (tab: SystemTabId) => void
  testID?: string
}

/** Header shared by Today and Today paused: the Display, the date, and the scorebug. */
export function TodayHeader({
  sport,
  scheme,
  dateLabel,
  scorebug,
  onOpenProgram,
  testID,
}: {
  sport: Sport | string
  scheme: Scheme
  dateLabel: string
  scorebug: ScorebugData | null
  onOpenProgram?: () => void
  testID: string
}) {
  return (
    // One id on both Today screens: the Maestro flows wait for it, paused or not.
    <YStack gap="$3" testID="today-heading">
      <YStack gap="$0.5">
        <Display testID={`${testID}-title`}>Today</Display>
        <Supporting testID={`${testID}-date`}>{dateLabel}</Supporting>
      </YStack>
      {scorebug ? (
        <Scorebug
          sport={sport}
          scheme={scheme}
          week={scorebug.week}
          phase={scorebug.phase}
          phaseStep={scorebug.phaseStep}
          phaseOf={scorebug.phaseOf}
          season={scorebug.season}
          surface="instrument"
          onPress={onOpenProgram}
          testID={`${testID}-scorebug`}
        />
      ) : null}
    </YStack>
  )
}

function WorkoutCard({
  sport,
  scheme,
  workout,
  onStartWorkout,
  onOpenWorkout,
  testID,
}: {
  sport: Sport | string
  scheme: Scheme
  workout: TodayWorkoutData
  onStartWorkout?: () => void
  onOpenWorkout?: () => void
  testID: string
}) {
  const roles = useSystemRoles()
  const preview = workout.lifts.slice(0, PREVIEW_LIFTS)
  const rest = workout.lifts.slice(PREVIEW_LIFTS)

  return (
    <ListCard testID={`${testID}-workout-card`}>
      <YStack p="$4" gap="$3">
        <Pressable
          onPress={onOpenWorkout}
          accessibilityRole="button"
          accessibilityLabel={`${workout.name}, ${workout.weekLabel}${workout.done ? ', Done' : ''}. Open workout.`}
          style={{ ...ROW_PRESS, minHeight: MIN_TOUCH }}
        >
          <XStack items="center" justify="space-between" gap="$3" pointerEvents="none">
            <YStack flex={1} gap="$0.5">
              <SectionTitle testID={`${testID}-workout-name`}>{workout.name}</SectionTitle>
              <Supporting numeric>{workout.weekLabel}</Supporting>
            </YStack>
            {workout.done ? <DoneWord testID={`${testID}-workout-done`} /> : null}
            <YStack aria-hidden>
              <ChevronRight size={20} color={roles.words} />
            </YStack>
          </XStack>
        </Pressable>

        <ProgressSegments
          total={workout.segments.total}
          filled={workout.segments.filled}
          current={workout.segments.current}
        />

        <XStack gap="$6" testID={`${testID}-workout-stats`}>
          {workout.minutes !== null ? (
            <YStack>
              <Title numeric testID={`${testID}-minutes`}>
                {String(workout.minutes)}
              </Title>
              <Supporting>min</Supporting>
            </YStack>
          ) : null}
          <YStack>
            <Title numeric testID={`${testID}-exercises`}>
              {String(workout.exerciseCount)}
            </Title>
            <Supporting>{workout.exerciseCount === 1 ? 'exercise' : 'exercises'}</Supporting>
          </YStack>
        </XStack>

        {preview.length > 0 ? (
          <>
            <Divider sport={sport} scheme={scheme} />
            <YStack gap="$1.5">
              {preview.map((lift) => (
                <XStack key={lift.id} justify="space-between" gap="$3">
                  <Body flex={1}>{lift.name}</Body>
                  <Body numeric>{lift.prescription}</Body>
                </XStack>
              ))}
              {rest.length > 0 ? (
                <Caption testID={`${testID}-more`}>
                  {`+${rest.length} more · ${rest.map((lift) => lift.shortName).join(', ')}`}
                </Caption>
              ) : null}
            </YStack>
          </>
        ) : null}

        {workout.done ? (
          <ActionButton
            label="View Workout"
            onPress={onOpenWorkout}
            sport={sport}
            scheme={scheme}
            testID={`${testID}-primary`}
          />
        ) : (
          <ActionButton
            label="Start Workout"
            onPress={onStartWorkout}
            sport={sport}
            scheme={scheme}
            testID={`${testID}-primary`}
          />
        )}
      </YStack>
    </ListCard>
  )
}

function TodayInner({
  sport,
  scheme,
  dateLabel,
  scorebug,
  workout,
  upNext,
  checkIn,
  onStartWorkout,
  onOpenWorkout,
  onOpenProgram,
  onOpenUpNext,
  onOpenCheckIn,
  onGetStarted,
  onSelectTab,
  testID,
}: Required<Pick<TodayScreenProps, 'sport' | 'scheme' | 'testID'>> &
  Omit<TodayScreenProps, 'sport' | 'scheme' | 'testID'>) {
  const roles = useSystemRoles()

  return (
    <TrainingScreen
      sport={sport}
      scheme={scheme}
      ground="instrument"
      activeTab="today"
      onSelectTab={onSelectTab}
      testID={testID}
    >
      <TodayHeader
        sport={sport}
        scheme={scheme}
        dateLabel={dateLabel}
        scorebug={scorebug}
        onOpenProgram={onOpenProgram}
        testID={testID}
      />

      {!scorebug ? (
        <ListCard testID={`${testID}-setup`}>
          <YStack p="$4" gap="$3">
            <YStack gap="$1">
              <SectionTitle>Complete your setup</SectionTitle>
              <Supporting>Answer a few questions and your plan shows up here.</Supporting>
            </YStack>
            <ActionButton
              label="Get Started"
              onPress={onGetStarted}
              sport={sport}
              scheme={scheme}
              testID={`${testID}-primary`}
            />
          </YStack>
        </ListCard>
      ) : null}

      {scorebug && checkIn ? (
        <ListCard testID={`${testID}-check-in`}>
          <YStack px="$4" pt="$3" pb="$1" gap="$0.5">
            <Body fontWeight="600">{`Your ${checkIn.phase} block is over`}</Body>
            <Supporting>{"Check in to choose what's next"}</Supporting>
            <TextAction label="Check in" onPress={onOpenCheckIn} testID={`${testID}-check-in-action`} />
          </YStack>
        </ListCard>
      ) : null}

      {scorebug && workout ? (
        <WorkoutCard
          sport={sport}
          scheme={scheme}
          workout={workout}
          onStartWorkout={onStartWorkout}
          onOpenWorkout={onOpenWorkout}
          testID={testID}
        />
      ) : null}

      {scorebug && !workout ? (
        <ListCard testID={`${testID}-rest`}>
          <YStack p="$4" gap="$0.5">
            <SectionTitle>Rest day</SectionTitle>
            <Supporting>No session today. Recover and come back for the next one.</Supporting>
          </YStack>
        </ListCard>
      ) : null}

      {upNext ? (
        <YStack gap="$2">
          <Overline>Up next</Overline>
          <ListCard testID={`${testID}-up-next`}>
            <Pressable
              onPress={onOpenUpNext}
              accessibilityRole="button"
              accessibilityLabel={`Up next: ${upNext.dayName} ${upNext.date}, ${upNext.name}${
                upNext.meta ? `, ${upNext.meta}` : ''
              }`}
              style={{ ...ROW_PRESS, minHeight: 64, justifyContent: 'center' }}
            >
              <XStack px="$4" py="$2.5" gap="$4" items="center" pointerEvents="none">
                <YStack items="center" minW={32}>
                  <Caption>{upNext.dayShort}</Caption>
                  <SectionTitle numeric accessibilityRole="text">
                    {String(upNext.date)}
                  </SectionTitle>
                </YStack>
                <YStack flex={1} gap="$0.5">
                  <Body fontWeight="600">{upNext.name}</Body>
                  {upNext.meta ? <Supporting numeric>{upNext.meta}</Supporting> : null}
                </YStack>
                <YStack aria-hidden>
                  <ChevronRight size={20} color={roles.words} />
                </YStack>
              </XStack>
            </Pressable>
          </ListCard>
        </YStack>
      ) : null}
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
