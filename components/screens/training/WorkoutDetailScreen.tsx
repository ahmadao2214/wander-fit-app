import React from 'react'
import { Platform, Pressable } from 'react-native'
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
import { ReorderableList } from './ReorderableList'
import { ListCard, MIN_TOUCH, TrainingScreen, ROW_PRESS } from './TrainingParts'
import type { LiftRow, WorkoutDetailData } from '../../../lib/workoutScreens'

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
      <Supporting numeric text="right" flex={1} testID={`${testID}-context`}>
        {context}
      </Supporting>
    </XStack>
  )
}

/** One row of a session: a title, a line under it, and a tabular value on the right. */
export function SessionRow({
  title,
  supporting,
  value,
  grip,
  selected = false,
  dragHandleProps,
  onPress,
  testID,
}: {
  title: string
  supporting: string
  value?: string
  grip: boolean
  selected?: boolean
  dragHandleProps?: Record<string, unknown>
  onPress?: () => void
  testID: string
}) {
  const roles = useSystemRoles()
  return (
    <ListCard selected={selected} testID={testID}>
      <XStack items="center" minH={MIN_TOUCH + 16}>
        {grip ? (
          <Pressable
            testID={`${testID}-grip`}
            accessibilityRole="button"
            accessibilityLabel={`Reorder ${title}`}
            accessibilityHint="Drag to reorder"
            {...dragHandleProps}
            style={{
              minWidth: 40,
              minHeight: MIN_TOUCH + 16,
              alignItems: 'center',
              justifyContent: 'center',
              paddingLeft: 12,
              paddingRight: 4,
              cursor: Platform.OS === 'web' ? 'grab' : 'auto',
            }}
          >
            <YStack aria-hidden pointerEvents="none">
              <GripVertical size={16} color={roles.words} />
            </YStack>
          </Pressable>
        ) : null}
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={value ? `${title}, ${value}, ${supporting}` : `${title}, ${supporting}`}
          style={{ ...ROW_PRESS, flex: 1, minHeight: MIN_TOUCH + 16, justifyContent: 'center' }}
        >
          <XStack pl={grip ? '$2' : '$4'} pr="$4" py="$2" gap="$3" items="center" pointerEvents="none">
            <YStack flex={1} gap="$0.5">
              <Body fontWeight="600">{title}</Body>
              {supporting ? <Supporting numeric>{supporting}</Supporting> : null}
            </YStack>
            {value ? (
              <SectionTitle numeric accessibilityRole="text" fontWeight="700" shrink={0} testID={`${testID}-value`}>
                {value}
              </SectionTitle>
            ) : null}
            <YStack aria-hidden>
              <ChevronRight size={18} color={roles.words} />
            </YStack>
          </XStack>
        </Pressable>
      </XStack>
    </ListCard>
  )
}

export interface WorkoutDetailScreenProps {
  sport?: Sport | string
  scheme?: Scheme
  data: WorkoutDetailData
  /** Show the grips and the reorder hint. The lifts can be dragged into a new order. */
  reorderable?: boolean
  /** Called when an athlete drags a lift from `fromIndex` to `toIndex`. */
  onReorder?: (fromIndex: number, toIndex: number) => void
  /** The start request is in flight. */
  starting?: boolean
  onBack?: () => void
  onOpenLift?: (lift: LiftRow) => void
  onStartWorkout?: () => void
  /** The text action under the notice. */
  onNoticeAction?: () => void
  testID?: string
}

function WorkoutDetailInner({
  sport,
  scheme,
  data,
  reorderable = false,
  onReorder,
  starting = false,
  onBack,
  onOpenLift,
  onStartWorkout,
  onNoticeAction,
  testID,
}: Required<Pick<WorkoutDetailScreenProps, 'sport' | 'scheme' | 'testID'>> &
  Omit<WorkoutDetailScreenProps, 'sport' | 'scheme' | 'testID'>) {
  const meta = reorderable && data.lifts.length > 1 ? `${data.meta} · Hold grip to reorder` : data.meta
  return (
    <TrainingScreen
      sport={sport}
      scheme={scheme}
      ground="instrument"
      testID={testID}
      footer={
        data.primaryLabel ? (
          <ActionButton
            label={data.primaryLabel}
            onPress={onStartWorkout}
            loading={starting}
            sport={sport}
            scheme={scheme}
            testID={`${testID}-primary`}
          />
        ) : undefined
      }
    >
      <YStack gap="$2">
        <DetailTopBar context={data.context} onBack={onBack} testID={testID} />
        <Display testID={`${testID}-title`}>
          {data.name}
        </Display>
        {meta ? (
          <Body numeric testID={`${testID}-meta`}>
            {meta}
          </Body>
        ) : null}
        {data.equipment ? (
          <XStack gap="$2" items="baseline" flexWrap="wrap">
            <Supporting>Equipment</Supporting>
            <Supporting opacity={1} fontWeight="600" flex={1}>
              {data.equipment}
            </Supporting>
          </XStack>
        ) : null}
      </YStack>

      {data.notice ? (
        <ListCard testID={`${testID}-notice`}>
          <YStack px="$4" py="$3" gap="$1">
            <Body>{data.notice.text}</Body>
            {data.notice.actionLabel ? (
              <XStack>
                <TextAction
                  label={data.notice.actionLabel}
                  onPress={onNoticeAction}
                  testID={`${testID}-notice-action`}
                />
              </XStack>
            ) : null}
          </YStack>
        </ListCard>
      ) : null}

      <YStack gap="$2" testID={`${testID}-session`}>
        <Overline>Session</Overline>
        {data.warmup ? (
          <SessionRow title="Warmup" supporting={data.warmup.summary} grip={false} testID={`${testID}-warmup`} />
        ) : null}
        <ReorderableList
          items={data.lifts}
          keyExtractor={(lift) => lift.id}
          enabled={reorderable}
          onReorder={onReorder}
          testID={`${testID}-lifts`}
          renderItem={({ item: lift, isDragging, isDropTarget, dragHandleProps }) => (
            <SessionRow
              title={lift.name}
              supporting={lift.note}
              value={lift.prescription}
              grip={reorderable}
              selected={isDragging || isDropTarget}
              dragHandleProps={dragHandleProps}
              onPress={() => onOpenLift?.(lift)}
              testID={`${testID}-lift-${lift.id}`}
            />
          )}
        />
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
