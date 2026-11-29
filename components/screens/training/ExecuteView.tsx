import React, { type ReactNode } from 'react'
import { Pressable } from 'react-native'
import { ArrowRight, Check, ChevronRight, Circle } from '@tamagui/lucide-icons'
import { View, XStack, YStack } from 'tamagui'
import { RADIUS_ROLES } from '../../../lib/spaceScale'
import type { Scheme, Sport } from '../../../lib/sportTokens'
import type { ExecuteData, ExecuteSetRow } from '../../../lib/workoutScreens'
import {
  ActionButton,
  Body,
  Caption,
  Display,
  GRAB_OPACITY,
  Overline,
  Supporting,
  TextAction,
  Title,
  hexWithAlpha,
  useSystemRoles,
} from '../../system'
import { ListCard, MIN_TOUCH, TrainingScreen, ROW_PRESS } from './TrainingParts'

export interface ExecuteViewProps {
  sport: Sport | string
  scheme: Scheme
  data: ExecuteData
  onExit?: () => void
  onOpenQueue?: () => void
  /** Tap lift title to open form cues & exercise instructions. */
  onOpenLiftInfo?: () => void
  /** The load card: edit the set in hand before it is logged. */
  onEditLoad?: () => void
  /** A set row: edit that set. Rows are plain text when this is left out. */
  onEditSet?: (setNumber: number) => void
  onSkipRest?: () => void
  /** The filled button: Log Set, then Next Exercise or Finish Workout. */
  onPrimary?: () => void
  /** The Next row: move on without logging the sets that are left. */
  onNext?: () => void
  /** The filled button's request is in flight. */
  busy?: boolean
  /** Drawn over Execute: a scrim with a drawer or dialog. */
  overlay?: ReactNode
  /** Hide Execute from assistive tech while an overlay holds focus. */
  hiddenFromAccessibility?: boolean
  testID: string
}

function MetricCard({
  value,
  unit,
  label,
  onPress,
  testID,
}: {
  value: string
  unit?: string | null
  label: string
  onPress?: () => void
  testID: string
}) {
  const content = (
    <YStack p="$4" gap="$1" minH={96} justify="space-between" pointerEvents={onPress ? 'none' : 'auto'}>
      <XStack items="baseline" gap="$1">
        <Title numeric testID={`${testID}-value`}>
          {value}
        </Title>
        {unit ? <Body>{unit}</Body> : null}
      </XStack>
      <Supporting>{label}</Supporting>
    </YStack>
  )
  return (
    <YStack flex={1}>
      <ListCard testID={testID}>
        {onPress ? (
          <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={`${value} ${unit ?? ''} ${label}`.replace(/\s+/g, ' ').trim()}
            style={ROW_PRESS}
          >
            {content}
          </Pressable>
        ) : (
          content
        )}
      </ListCard>
    </YStack>
  )
}

const SET_STATUS: Record<ExecuteSetRow['state'], string> = {
  done: 'Done',
  current: 'Current',
  upcoming: 'Up next',
  skipped: 'Skipped',
}

function SetTracker({
  sets,
  onEditSet,
  testID,
}: {
  sets: readonly ExecuteSetRow[]
  onEditSet?: (setNumber: number) => void
  testID: string
}) {
  const roles = useSystemRoles()
  return (
    <YStack gap="$1" testID={`${testID}-sets`}>
      {sets.map((set) => {
        const isDone = set.state === 'done'
        const isCurrent = set.state === 'current'
        const Glyph = isDone ? Check : isCurrent ? ArrowRight : Circle
        const weight = isCurrent ? '700' : '400'
        const label = `Set ${set.number}, ${set.reps}, ${set.load}, ${SET_STATUS[set.state]}`
        const row = (
          <XStack
            testID={`${testID}-set-${set.number}`}
            minH={MIN_TOUCH}
            px="$3"
            gap="$3"
            items="center"
            rounded={RADIUS_ROLES.container}
            borderWidth={isCurrent ? 2 : 0}
            borderColor={isCurrent ? roles.marker : 'transparent'}
            accessible={!onEditSet}
            accessibilityLabel={onEditSet ? undefined : label}
            pointerEvents={onEditSet ? 'none' : 'auto'}
          >
            <YStack aria-hidden width={18} items="center">
              <Glyph size={isCurrent ? 18 : 14} color={isCurrent ? roles.marker : roles.words} />
            </YStack>
            <Body numeric width={64} fontWeight={weight}>{`Set ${set.number}`}</Body>
            <Body numeric minW={72} fontWeight={weight}>
              {set.reps}
            </Body>
            <Body numeric flex={1} fontWeight={weight}>
              {set.load}
            </Body>
            {isDone ? <Body testID={`${testID}-set-${set.number}-done`}>Done</Body> : null}
            {set.state === 'skipped' ? <Body>Skipped</Body> : null}
          </XStack>
        )
        return onEditSet ? (
          <Pressable
            key={set.number}
            testID={`${testID}-set-${set.number}-edit`}
            onPress={() => onEditSet(set.number)}
            accessibilityRole="button"
            accessibilityLabel={`${label}. Edit set.`}
            style={ROW_PRESS}
          >
            {row}
          </Pressable>
        ) : (
          <React.Fragment key={set.number}>{row}</React.Fragment>
        )
      })}
    </YStack>
  )
}

function RestTimer({
  rest,
  onSkip,
  testID,
}: {
  rest: NonNullable<ExecuteData['rest']>
  onSkip?: () => void
  testID: string
}) {
  const roles = useSystemRoles()
  const percent = Math.round(Math.max(0, Math.min(1, rest.fraction)) * 100)
  return (
    <ListCard testID={`${testID}-rest`}>
      <YStack px="$4" pt="$2" pb="$3" gap="$1">
        <XStack items="center" justify="space-between">
          <XStack items="baseline" gap="$2">
            <Supporting>Rest</Supporting>
            <Title numeric testID={`${testID}-rest-elapsed`}>
              {rest.elapsed}
            </Title>
            <Supporting numeric>{`of ${rest.total}`}</Supporting>
          </XStack>
          <TextAction label="Skip" accessibilityLabel="Skip rest" onPress={onSkip} testID={`${testID}-skip-rest`} />
        </XStack>
        <View
          aria-hidden
          height={4}
          rounded={2}
          bg={hexWithAlpha(roles.words, GRAB_OPACITY / 2)}
          overflow="hidden"
        >
          <View height={4} width={`${percent}%`} bg={roles.words} />
        </View>
      </YStack>
    </ListCard>
  )
}

/**
 * The Execute layout, without its theme provider, so the queue drawer, the
 * pause dialog, and the set edit sheet can draw over it.
 */
export function ExecuteView({
  sport,
  scheme,
  data,
  onExit,
  onOpenQueue,
  onOpenLiftInfo,
  onEditLoad,
  onEditSet,
  onSkipRest,
  onPrimary,
  onNext,
  busy = false,
  overlay,
  hiddenFromAccessibility,
  testID,
}: ExecuteViewProps) {
  const roles = useSystemRoles()
  const { next } = data
  const nextRow = next ? (
    <XStack items="center" gap="$2" minH={onNext ? MIN_TOUCH : undefined} pointerEvents={onNext ? 'none' : 'auto'}>
      <Overline>Next</Overline>
      <Body flex={1} fontWeight="600">
        {next.name}
      </Body>
      {next.prescription ? (
        <Caption numeric shrink={0}>
          {next.prescription}
        </Caption>
      ) : null}
    </XStack>
  ) : null

  return (
    <TrainingScreen
      sport={sport}
      scheme={scheme}
      ground="instrument"
      overlay={overlay}
      hiddenFromAccessibility={hiddenFromAccessibility}
      testID={testID}
      footer={
        <ActionButton
          label={data.primaryLabel}
          onPress={onPrimary}
          loading={busy}
          sport={sport}
          scheme={scheme}
          testID={`${testID}-primary`}
        />
      }
    >
      <YStack gap="$1">
        <XStack items="center" justify="space-between" gap="$3">
          <TextAction label="Exit" accessibilityLabel="Exit workout" onPress={onExit} testID={`${testID}-exit`} />
          <XStack items="center" gap="$3">
            <Supporting numeric testID={`${testID}-position`}>
              {data.position}
            </Supporting>
            <TextAction
              label="Queue"
              accessibilityLabel="Open exercise queue"
              onPress={onOpenQueue}
              testID={`${testID}-queue`}
            />
          </XStack>
        </XStack>
        {onOpenLiftInfo ? (
          <Pressable
            testID={`${testID}-title-button`}
            onPress={onOpenLiftInfo}
            accessibilityRole="button"
            accessibilityLabel={`${data.liftName}. View instructions and form cues.`}
            style={ROW_PRESS}
          >
            <XStack items="center" gap="$2" pointerEvents="none">
              <YStack flex={1}>
                <Display testID={`${testID}-title`}>{data.liftName}</Display>
              </YStack>
              <YStack aria-hidden>
                <ChevronRight size={20} color={roles.words} />
              </YStack>
            </XStack>
          </Pressable>
        ) : (
          <Display testID={`${testID}-title`}>{data.liftName}</Display>
        )}
        <Body numeric fontWeight="600" testID={`${testID}-set`}>
          {data.setLabel}
        </Body>
      </YStack>

      <XStack gap="$3">
        <MetricCard value={data.reps.value} label={data.reps.label} testID={`${testID}-reps`} />
        <MetricCard
          value={data.load.value}
          unit={data.load.unit}
          label={data.load.label}
          onPress={onEditLoad}
          testID={`${testID}-load`}
        />
      </XStack>

      <SetTracker sets={data.sets} onEditSet={onEditSet} testID={testID} />

      {data.rest ? <RestTimer rest={data.rest} onSkip={onSkipRest} testID={testID} /> : null}

      {nextRow ? (
        onNext ? (
          <Pressable
            testID={`${testID}-next`}
            onPress={onNext}
            accessibilityRole="button"
            accessibilityLabel={`Next: ${next?.name}`}
            style={ROW_PRESS}
          >
            {nextRow}
          </Pressable>
        ) : (
          <YStack testID={`${testID}-next`}>{nextRow}</YStack>
        )
      ) : null}
    </TrainingScreen>
  )
}
