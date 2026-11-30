import React, { useState } from 'react'
import { Check } from '@tamagui/lucide-icons'
import { XStack, YStack } from 'tamagui'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import type { WorkoutReviewData } from '../../../lib/workoutScreens'
import {
  Body,
  Display,
  SectionTitle,
  Supporting,
  SystemThemeProvider,
  TextAction,
  useSystemRoles,
} from '../../system'
import { DetailTopBar, ListCard, Segmented, TrainingScreen } from './TrainingParts'

type ReviewTab = 'review' | 'preview'

const REVIEW_OPTIONS = [
  { value: 'review', label: 'Review' },
  { value: 'preview', label: 'Preview' },
] as const

export interface WorkoutReviewScreenProps {
  sport?: Sport | string
  scheme?: Scheme
  data: WorkoutReviewData
  onBack?: () => void
  /** Left out when the workout can't be done again (a locked phase). */
  onDoAgain?: () => void
  testID?: string
}

function WorkoutReviewInner({
  sport,
  scheme,
  data,
  onBack,
  onDoAgain,
  testID,
}: Required<Pick<WorkoutReviewScreenProps, 'sport' | 'scheme' | 'testID'>> &
  Omit<WorkoutReviewScreenProps, 'sport' | 'scheme' | 'testID'>) {
  const roles = useSystemRoles()
  const [tab, setTab] = useState<ReviewTab>('review')
  const hasPreview = data.preview.length > 0

  return (
    <TrainingScreen sport={sport} scheme={scheme} ground="instrument" testID={testID}>
      <YStack gap="$2">
        <DetailTopBar context={data.context} onBack={onBack} testID={testID} />
        <Display testID={`${testID}-title`}>{data.name}</Display>
        <Body numeric>{data.meta}</Body>
      </YStack>

      {/* No Preview when the workout is gone: a past session's log still opens */}
      {hasPreview ? (
        <Segmented
          options={REVIEW_OPTIONS}
          value={tab}
          onChange={setTab}
          label="Workout view"
          testID={`${testID}-tabs`}
        />
      ) : null}

      {tab === 'review' || !hasPreview ? (
        <YStack gap="$2" testID={`${testID}-lifts`}>
          {data.lifts.map((lift) => {
            const done = lift.status === 'Done'
            return (
              <ListCard key={lift.id} testID={`${testID}-lift-${lift.id}`}>
                <XStack
                  minH={68}
                  px="$4"
                  py="$2.5"
                  gap="$3"
                  items="center"
                  accessible
                  accessibilityLabel={`${lift.name}, ${lift.logged}, ${lift.sets}, ${lift.status}`}
                >
                  {/* The tick marks a finished lift; the word carries the status either way */}
                  <YStack aria-hidden width={18} opacity={done ? 1 : 0}>
                    <Check size={18} color={roles.words} />
                  </YStack>
                  <YStack flex={1} gap="$0.5">
                    <Body fontWeight="600">{lift.name}</Body>
                    <Supporting numeric>{lift.logged}</Supporting>
                  </YStack>
                  <YStack items="flex-end" gap="$0.5" shrink={0}>
                    <Body fontWeight="600" testID={`${testID}-lift-${lift.id}-status`}>
                      {lift.status}
                    </Body>
                    <Supporting numeric>{lift.sets}</Supporting>
                  </YStack>
                </XStack>
              </ListCard>
            )
          })}
        </YStack>
      ) : (
        <YStack gap="$2" testID={`${testID}-preview`}>
          {data.preview.map((lift) => (
            <ListCard key={lift.id} testID={`${testID}-preview-${lift.id}`}>
              <XStack
                minH={60}
                px="$4"
                py="$2"
                gap="$3"
                items="center"
                accessible
                accessibilityLabel={`${lift.name}, ${lift.prescription}, ${lift.note}`}
              >
                <YStack flex={1} gap="$0.5">
                  <Body fontWeight="600">{lift.name}</Body>
                  <Supporting numeric>{lift.note}</Supporting>
                </YStack>
                <SectionTitle numeric accessibilityRole="text" fontWeight="700" shrink={0}>
                  {lift.prescription}
                </SectionTitle>
              </XStack>
            </ListCard>
          ))}
        </YStack>
      )}

      {onDoAgain ? (
        <TextAction label="Do workout again" onPress={onDoAgain} testID={`${testID}-again`} />
      ) : null}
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
