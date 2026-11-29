import React from 'react'
import { Pressable } from 'react-native'
import { ChevronRight, GripVertical } from '@tamagui/lucide-icons'
import { XStack, YStack } from 'tamagui'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import {
  ActionButton,
  Body,
  Display,
  Overline,
  SectionTitle,
  Supporting,
  SystemThemeProvider,
  TextAction,
  useSystemRoles,
} from '../../system'
import { ListCard, MIN_TOUCH, TrainingScreen, ROW_PRESS } from './TrainingParts'
import { SAMPLE_LIFTS, SAMPLE_WORKOUT, prescriptionOf, type SampleLift } from './trainingSample'

/** Back, then the context line on the right. Shared by the detail screens. */
export function DetailTopBar({
  context,
  onBack,
  backLabel = 'Back',
  testID,
}: {
  context: string
  onBack?: () => void
  backLabel?: string
  testID: string
}) {
  return (
    <XStack items="center" justify="space-between" gap="$3">
      <TextAction label={backLabel} onPress={onBack} testID={`${testID}-back`} />
      <Supporting numeric text="right" testID={`${testID}-context`}>
        {context}
      </Supporting>
    </XStack>
  )
}

function SessionRow({
  title,
  supporting,
  value,
  grip,
  onPress,
  testID,
}: {
  title: string
  supporting: string
  value?: string
  grip: boolean
  onPress?: () => void
  testID: string
}) {
  const roles = useSystemRoles()
  return (
    <ListCard testID={testID}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={value ? `${title}, ${value}, ${supporting}` : `${title}, ${supporting}`}
        style={{ ...ROW_PRESS, minHeight: MIN_TOUCH + 16, justifyContent: 'center' }}
      >
        <XStack px="$4" py="$2" gap="$3" items="center" pointerEvents="none">
          {grip ? (
            <YStack aria-hidden>
              <GripVertical size={16} color={roles.words} />
            </YStack>
          ) : null}
          <YStack flex={1} gap="$0.5">
            <Body fontWeight="600">{title}</Body>
            <Supporting numeric>{supporting}</Supporting>
          </YStack>
          {value ? (
            <SectionTitle numeric accessibilityRole="text" fontWeight="700" testID={`${testID}-value`}>
              {value}
            </SectionTitle>
          ) : null}
          <YStack aria-hidden>
            <ChevronRight size={18} color={roles.words} />
          </YStack>
        </XStack>
      </Pressable>
    </ListCard>
  )
}

export interface WorkoutDetailScreenProps {
  sport?: Sport | string
  scheme?: Scheme
  onBack?: () => void
  onOpenLift?: (lift: SampleLift) => void
  onStartWorkout?: () => void
  testID?: string
}

function WorkoutDetailInner({
  sport,
  scheme,
  onBack,
  onOpenLift,
  onStartWorkout,
  testID,
}: Required<Pick<WorkoutDetailScreenProps, 'sport' | 'scheme' | 'testID'>> &
  Omit<WorkoutDetailScreenProps, 'sport' | 'scheme' | 'testID'>) {
  return (
    <TrainingScreen
      sport={sport}
      scheme={scheme}
      ground="instrument"
      testID={testID}
      footer={
        <ActionButton
          label="Start Workout"
          onPress={onStartWorkout}
          sport={sport}
          scheme={scheme}
          testID={`${testID}-primary`}
        />
      }
    >
      <YStack gap="$2">
        <DetailTopBar context="Build · Week 4 of 4" onBack={onBack} testID={testID} />
        <Display testID={`${testID}-title`}>
          {SAMPLE_WORKOUT.name}
        </Display>
        <Body numeric>45 min · 5 exercises · Hold grip to reorder</Body>
        <XStack gap="$2" items="baseline" flexWrap="wrap">
          <Supporting>Equipment</Supporting>
          <Supporting opacity={1} fontWeight="600">
            {SAMPLE_WORKOUT.equipment}
          </Supporting>
        </XStack>
      </YStack>

      <YStack gap="$2" testID={`${testID}-session`}>
        <Overline>Session</Overline>
        <SessionRow
          title="Warmup"
          supporting="4 steps · 3 min 30 s"
          grip={false}
          testID={`${testID}-warmup`}
        />
        {SAMPLE_LIFTS.map((lift) => (
          <SessionRow
            key={lift.id}
            title={lift.name}
            supporting={lift.loadNote}
            value={prescriptionOf(lift)}
            grip
            onPress={() => onOpenLift?.(lift)}
            testID={`${testID}-lift-${lift.id}`}
          />
        ))}
      </YStack>
    </TrainingScreen>
  )
}

/**
 * Workout detail (Instrument). The session's lifts. No play. One filled
 * button: Start Workout.
 */
export function WorkoutDetailScreen({
  sport = DEFAULT_SPORT,
  scheme = 'chalkboard',
  testID = 'workout-detail',
  ...rest
}: WorkoutDetailScreenProps) {
  return (
    <SystemThemeProvider sport={sport} scheme={scheme}>
      <WorkoutDetailInner sport={sport} scheme={scheme} testID={testID} {...rest} />
    </SystemThemeProvider>
  )
}
