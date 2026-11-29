import React from 'react'
import { ArrowRight, Check, Circle } from '@tamagui/lucide-icons'
import { XStack, YStack } from 'tamagui'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import type { PausedLift, ScorebugData } from '../../../lib/trainingScreens'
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

const STATUS_WORD: Record<PausedLift['status'], string> = {
  done: 'Done',
  next: 'Next',
  later: 'Up later',
}

export interface TodayPausedScreenProps {
  sport?: Sport | string
  scheme?: Scheme
  /** "Wednesday, Nov 25" */
  dateLabel: string
  scorebug: ScorebugData | null
  workoutName: string
  /** Lifts logged before the pause. */
  doneCount: number
  /** Lifts in the session. */
  total: number
  elapsedMinutes: number
  /** The session's lifts in order. The first one not done is next. */
  lifts: readonly PausedLift[]
  /** True while Resume or Discard is in flight. */
  busy?: boolean
  onResumeWorkout?: () => void
  onDiscardWorkout?: () => void
  onOpenProgram?: () => void
  onSelectTab?: (tab: SystemTabId) => void
  testID?: string
}

function TodayPausedInner({
  sport,
  scheme,
  dateLabel,
  scorebug,
  workoutName,
  doneCount,
  total,
  elapsedMinutes,
  lifts,
  busy = false,
  onResumeWorkout,
  onDiscardWorkout,
  onOpenProgram,
  onSelectTab,
  testID,
}: Required<Pick<TodayPausedScreenProps, 'sport' | 'scheme' | 'testID'>> &
  Omit<TodayPausedScreenProps, 'sport' | 'scheme' | 'testID'>) {
  const roles = useSystemRoles()
  const next = lifts.find((lift) => lift.status === 'next')
  const progress = `${doneCount} of ${total} ${total === 1 ? 'exercise' : 'exercises'} · ${elapsedMinutes} min elapsed`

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

      <ListCard testID={`${testID}-paused-card`}>
        <YStack p="$4" gap="$3">
          <YStack gap="$1">
            <Overline testID={`${testID}-paused-label`}>In progress · Paused</Overline>
            <SectionTitle>{workoutName}</SectionTitle>
            <Supporting numeric testID={`${testID}-progress`}>
              {progress}
            </Supporting>
          </YStack>

          {total > 0 ? <ProgressSegments total={total} filled={doneCount} /> : null}

          {next ? (
            <YStack gap="$0.5" testID={`${testID}-next`}>
              <Overline>Next</Overline>
              <Body fontWeight="600">{next.name}</Body>
              <Supporting numeric>{next.load ? `${next.prescription} · ${next.load}` : next.prescription}</Supporting>
            </YStack>
          ) : null}

          <YStack gap="$1">
            <ActionButton
              label="Resume Workout"
              onPress={onResumeWorkout}
              disabled={busy}
              sport={sport}
              scheme={scheme}
              testID={`${testID}-primary`}
            />
            <TextAction
              label="Discard workout"
              onPress={onDiscardWorkout}
              disabled={busy}
              sport={sport}
              scheme={scheme}
              testID={`${testID}-discard`}
            />
          </YStack>
        </YStack>
      </ListCard>

      {lifts.length > 0 ? (
        <YStack gap="$2">
          <Overline>{"Today's session"}</Overline>
          <ListCard testID={`${testID}-session-list`}>
            {lifts.map((lift, index) => {
              const isDone = lift.status === 'done'
              const isNext = lift.status === 'next'
              const Glyph = isDone ? Check : isNext ? ArrowRight : Circle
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
                    accessibilityLabel={`${lift.name}, ${lift.prescription}, ${STATUS_WORD[lift.status]}`}
                  >
                    <YStack aria-hidden width={18} items="center">
                      <Glyph size={isNext ? 18 : 16} color={isNext ? roles.marker : roles.words} />
                    </YStack>
                    <Body flex={1} fontWeight={isNext ? '700' : '400'}>
                      {lift.name}
                    </Body>
                    <Body numeric fontWeight={isNext ? '700' : '400'}>
                      {isDone ? `${lift.prescription} · Done` : lift.prescription}
                    </Body>
                  </XStack>
                </YStack>
              )
            })}
          </ListCard>
        </YStack>
      ) : null}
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
