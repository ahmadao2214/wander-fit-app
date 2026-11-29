import React from 'react'
import { ArrowRight, Check, Circle } from '@tamagui/lucide-icons'
import { XStack, YStack } from 'tamagui'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import {
  ActionButton,
  Body,
  Divider,
  Overline,
  SectionTitle,
  Supporting,
  SystemThemeProvider,
  TextAction,
  useSystemRoles,
  type SystemTabId,
} from '../../system'
import { TodayHeader } from './TodayScreen'
import { ListCard, ProgressSegments, TrainingScreen } from './TrainingParts'
import { SAMPLE_LIFTS, SAMPLE_WORKOUT, prescriptionOf } from './trainingSample'

/** Lifts logged before the pause. The next lift is the one after them. */
const DONE_COUNT = 2

export interface TodayPausedScreenProps {
  sport?: Sport | string
  scheme?: Scheme
  onResumeWorkout?: () => void
  onDiscardWorkout?: () => void
  onOpenProgram?: () => void
  onSelectTab?: (tab: SystemTabId) => void
  testID?: string
}

function TodayPausedInner({
  sport,
  scheme,
  onResumeWorkout,
  onDiscardWorkout,
  onOpenProgram,
  onSelectTab,
  testID,
}: Required<Pick<TodayPausedScreenProps, 'sport' | 'scheme' | 'testID'>> &
  Omit<TodayPausedScreenProps, 'sport' | 'scheme' | 'testID'>) {
  const roles = useSystemRoles()
  const next = SAMPLE_LIFTS[DONE_COUNT]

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

      <ListCard testID={`${testID}-paused-card`}>
        <YStack p="$4" gap="$3">
          <YStack gap="$1">
            <Overline testID={`${testID}-paused-label`}>In progress · Paused</Overline>
            <SectionTitle>{SAMPLE_WORKOUT.name}</SectionTitle>
            <Supporting numeric testID={`${testID}-progress`}>
              {`${DONE_COUNT} of ${SAMPLE_WORKOUT.exerciseCount} exercises · 18 min elapsed`}
            </Supporting>
          </YStack>

          <ProgressSegments total={SAMPLE_WORKOUT.exerciseCount} filled={DONE_COUNT} />

          <YStack gap="$0.5" testID={`${testID}-next`}>
            <Overline>Next</Overline>
            <Body fontWeight="600">{next.name}</Body>
            <Supporting numeric>{`${prescriptionOf(next)} · ${next.load} each side`}</Supporting>
          </YStack>

          <YStack gap="$1">
            <ActionButton
              label="Resume Workout"
              onPress={onResumeWorkout}
              sport={sport}
              scheme={scheme}
              testID={`${testID}-primary`}
            />
            <TextAction
              label="Discard workout"
              onPress={onDiscardWorkout}
              sport={sport}
              scheme={scheme}
              testID={`${testID}-discard`}
            />
          </YStack>
        </YStack>
      </ListCard>

      <YStack gap="$2">
        <Overline>{"Today's session"}</Overline>
        <ListCard testID={`${testID}-session-list`}>
          {SAMPLE_LIFTS.map((lift, index) => {
            const isDone = index < DONE_COUNT
            const isNext = index === DONE_COUNT
            const Glyph = isDone ? Check : isNext ? ArrowRight : Circle
            const status = isDone ? 'Done' : isNext ? 'Next' : 'Up later'
            return (
              <YStack key={lift.id}>
                {index > 0 ? <Divider sport={sport} scheme={scheme} inset={16} /> : null}
                <XStack
                  testID={`${testID}-session-${lift.id}`}
                  minH={44}
                  px="$4"
                  py="$2"
                  gap="$3"
                  items="center"
                  accessible
                  accessibilityLabel={`${lift.name}, ${prescriptionOf(lift)}, ${status}`}
                >
                  <YStack aria-hidden width={18} items="center">
                    <Glyph size={isNext ? 18 : 16} color={isNext ? roles.marker : roles.words} />
                  </YStack>
                  <Body flex={1} fontWeight={isNext ? '700' : '400'}>
                    {lift.name}
                  </Body>
                  <Body numeric fontWeight={isNext ? '700' : '400'}>
                    {isDone ? `${prescriptionOf(lift)} · Done` : prescriptionOf(lift)}
                  </Body>
                </XStack>
              </YStack>
            )
          })}
        </ListCard>
      </YStack>
    </TrainingScreen>
  )
}

/**
 * Today with a paused session (Instrument). No play. The one filled button
 * resumes; discarding is a text action.
 */
export function TodayPausedScreen({
  sport = DEFAULT_SPORT,
  scheme = 'chalkboard',
  testID = 'today-paused',
  ...rest
}: TodayPausedScreenProps) {
  return (
    <SystemThemeProvider sport={sport} scheme={scheme}>
      <TodayPausedInner sport={sport} scheme={scheme} testID={testID} {...rest} />
    </SystemThemeProvider>
  )
}
