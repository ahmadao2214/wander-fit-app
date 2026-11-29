import React, { useState } from 'react'
import { Check } from '@tamagui/lucide-icons'
import { XStack, YStack } from 'tamagui'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import {
  Body,
  Display,
  Supporting,
  SystemThemeProvider,
  TextAction,
  useSystemRoles,
} from '../../system'
import { ListCard, Segmented, TrainingScreen } from './TrainingParts'
import { DetailTopBar } from './WorkoutDetailScreen'
import { SAMPLE_LIFTS, SAMPLE_WORKOUT } from './trainingSample'

type ReviewTab = 'review' | 'preview'

const REVIEW_OPTIONS = [
  { value: 'review', label: 'Review' },
  { value: 'preview', label: 'Preview' },
] as const

export interface WorkoutReviewScreenProps {
  sport?: Sport | string
  scheme?: Scheme
  onBack?: () => void
  onDoAgain?: () => void
  testID?: string
}

function WorkoutReviewInner({
  sport,
  scheme,
  onBack,
  onDoAgain,
  testID,
}: Required<Pick<WorkoutReviewScreenProps, 'sport' | 'scheme' | 'testID'>> &
  Omit<WorkoutReviewScreenProps, 'sport' | 'scheme' | 'testID'>) {
  const roles = useSystemRoles()
  const [tab, setTab] = useState<ReviewTab>('review')

  return (
    <TrainingScreen sport={sport} scheme={scheme} ground="instrument" testID={testID}>
      <YStack gap="$2">
        <DetailTopBar context={`${SAMPLE_WORKOUT.shortDateLabel} · Done`} onBack={onBack} testID={testID} />
        <Display testID={`${testID}-title`}>
          {SAMPLE_WORKOUT.name}
        </Display>
        <Body numeric>45 min · 16 sets logged</Body>
      </YStack>

      <Segmented
        options={REVIEW_OPTIONS}
        value={tab}
        onChange={setTab}
        label="Workout view"
        testID={`${testID}-tabs`}
      />

      <YStack gap="$2" testID={`${testID}-lifts`}>
        {SAMPLE_LIFTS.map((lift) => (
          <ListCard key={lift.id} testID={`${testID}-lift-${lift.id}`}>
            <XStack
              minH={68}
              px="$4"
              py="$2.5"
              gap="$3"
              items="center"
              accessible
              accessibilityLabel={`${lift.shortName}, ${lift.logged}, ${lift.sets} of ${lift.sets} sets, Done`}
            >
              <YStack aria-hidden>
                <Check size={18} color={roles.words} />
              </YStack>
              <YStack flex={1} gap="$0.5">
                <Body fontWeight="600">{lift.shortName}</Body>
                <Supporting numeric>{lift.logged}</Supporting>
              </YStack>
              <YStack items="flex-end" gap="$0.5">
                <Body fontWeight="600" testID={`${testID}-lift-${lift.id}-status`}>
                  Done
                </Body>
                <Supporting numeric>{`${lift.sets}/${lift.sets} sets`}</Supporting>
              </YStack>
            </XStack>
          </ListCard>
        ))}
      </YStack>

      <TextAction label="Do workout again" onPress={onDoAgain} testID={`${testID}-again`} />
    </TrainingScreen>
  )
}

/**
 * Workout detail, completed review (Instrument). No play. Each lift reads
 * Done in the words colour; the only action is text.
 */
export function WorkoutReviewScreen({
  sport = DEFAULT_SPORT,
  scheme = 'chalkboard',
  testID = 'workout-review',
  ...rest
}: WorkoutReviewScreenProps) {
  return (
    <SystemThemeProvider sport={sport} scheme={scheme}>
      <WorkoutReviewInner sport={sport} scheme={scheme} testID={testID} {...rest} />
    </SystemThemeProvider>
  )
}
