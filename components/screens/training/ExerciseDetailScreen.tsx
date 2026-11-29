import React from 'react'
import { XStack, YStack } from 'tamagui'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import {
  ActionButton,
  Body,
  Caption,
  Display,
  Divider,
  Overline,
  Supporting,
  SystemThemeProvider,
  TextAction,
  Title,
} from '../../system'
import { ListCard, TrainingScreen } from './TrainingParts'
import { DetailTopBar } from './WorkoutDetailScreen'
import { SAMPLE_LIFTS, SAMPLE_WORKOUT, prescriptionOf } from './trainingSample'

const CUES = ['Brace core before descending', 'Knees track over toes', 'Drive through mid-foot'] as const

export interface ExerciseDetailScreenProps {
  sport?: Sport | string
  scheme?: Scheme
  onBack?: () => void
  onWatchDemo?: () => void
  onStartLift?: () => void
  testID?: string
}

function ExerciseDetailInner({
  sport,
  scheme,
  onBack,
  onWatchDemo,
  onStartLift,
  testID,
}: Required<Pick<ExerciseDetailScreenProps, 'sport' | 'scheme' | 'testID'>> &
  Omit<ExerciseDetailScreenProps, 'sport' | 'scheme' | 'testID'>) {
  const lift = SAMPLE_LIFTS[0]

  return (
    <TrainingScreen
      sport={sport}
      scheme={scheme}
      ground="instrument"
      testID={testID}
      footer={
        <ActionButton
          label={`Start ${lift.name}`}
          onPress={onStartLift}
          sport={sport}
          scheme={scheme}
          testID={`${testID}-primary`}
        />
      }
    >
      <YStack gap="$2">
        <DetailTopBar context={SAMPLE_WORKOUT.name} onBack={onBack} testID={testID} />
        <Display testID={`${testID}-title`}>
          {lift.name}
        </Display>
        <Supporting>Primary lower body · Barbell</Supporting>
      </YStack>

      <ListCard testID={`${testID}-demo`}>
        <YStack p="$4" gap="$2">
          <XStack justify="space-between" items="center">
            <Caption numeric>Form demo · 0:24</Caption>
            <Caption>Side view</Caption>
          </XStack>
          <Divider sport={sport} scheme={scheme} />
          <TextAction label="Watch form demo" onPress={onWatchDemo} testID={`${testID}-watch`} />
        </YStack>
      </ListCard>

      <ListCard testID={`${testID}-prescription`}>
        <YStack p="$4" gap="$1">
          <Overline>Prescription</Overline>
          <Title
            numeric
            testID={`${testID}-prescription-value`}
            accessibilityLabel={`${lift.sets} sets of ${lift.reps} reps at ${lift.load}`}
          >
            {`${prescriptionOf(lift)} @ ${lift.load}`}
          </Title>
          <Supporting numeric>Rest 2:00 · Tempo 3-1-1-0 · 75% of 180 lb 1RM</Supporting>
        </YStack>
      </ListCard>

      <ListCard testID={`${testID}-cues`}>
        <YStack p="$4" gap="$1.5">
          <Overline>Coaching cues</Overline>
          {CUES.map((cue) => (
            <XStack key={cue} gap="$2" items="flex-start">
              <Body aria-hidden>·</Body>
              <Body flex={1}>{cue}</Body>
            </XStack>
          ))}
        </YStack>
      </ListCard>
    </TrainingScreen>
  )
}

/**
 * Exercise detail (Instrument). One lift: sets, reps, load. No play.
 */
export function ExerciseDetailScreen({
  sport = DEFAULT_SPORT,
  scheme = 'chalkboard',
  testID = 'exercise-detail',
  ...rest
}: ExerciseDetailScreenProps) {
  return (
    <SystemThemeProvider sport={sport} scheme={scheme}>
      <ExerciseDetailInner sport={sport} scheme={scheme} testID={testID} {...rest} />
    </SystemThemeProvider>
  )
}
