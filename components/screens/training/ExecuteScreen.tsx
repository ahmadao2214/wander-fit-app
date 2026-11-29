import React, { type ReactNode } from 'react'
import { Pressable } from 'react-native'
import { ArrowRight, Check, Circle } from '@tamagui/lucide-icons'
import { View, XStack, YStack } from 'tamagui'
import { RADIUS_ROLES } from '../../../lib/spaceScale'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import {
  ActionButton,
  Body,
  Caption,
  Display,
  GRAB_OPACITY,
  Overline,
  Supporting,
  SystemThemeProvider,
  TextAction,
  Title,
  hexWithAlpha,
  useSystemRoles,
} from '../../system'
import { ListCard, MIN_TOUCH, TrainingScreen, ROW_PRESS } from './TrainingParts'
import { SAMPLE_LIFTS, prescriptionWithLoad } from './trainingSample'

/** Set 2 of 4 of the Back Squat is the set in hand. */
export const EXECUTE_SAMPLE = {
  lift: SAMPLE_LIFTS[0],
  next: SAMPLE_LIFTS[1],
  setIndex: 2,
  setCount: 4,
  reps: 6,
  loadValue: 135,
  loadUnit: 'lb',
  position: '1 of 5 · Build',
  restElapsed: '1:14',
  restTotal: '2:00',
  /** 74 s of 120 s. */
  restFraction: 74 / 120,
} as const

export interface ExecuteViewProps {
  sport: Sport | string
  scheme: Scheme
  onExit?: () => void
  onOpenQueue?: () => void
  onEditLoad?: () => void
  onSkipRest?: () => void
  onLogSet?: () => void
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
  unit?: string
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

function SetTracker({ testID }: { testID: string }) {
  const roles = useSystemRoles()
  const { setCount, setIndex, reps, loadValue, loadUnit } = EXECUTE_SAMPLE
  return (
    <YStack gap="$1" testID={`${testID}-sets`}>
      {Array.from({ length: setCount }, (_, i) => {
        const number = i + 1
        const isDone = number < setIndex
        const isCurrent = number === setIndex
        const Glyph = isDone ? Check : isCurrent ? ArrowRight : Circle
        const status = isDone ? 'Done' : isCurrent ? 'Current' : 'Up next'
        return (
          <XStack
            key={number}
            testID={`${testID}-set-${number}`}
            minH={MIN_TOUCH}
            px="$3"
            gap="$3"
            items="center"
            rounded={RADIUS_ROLES.container}
            borderWidth={isCurrent ? 2 : 0}
            borderColor={isCurrent ? roles.marker : 'transparent'}
            accessible
            accessibilityLabel={`Set ${number}, ${reps} reps, ${loadValue} ${loadUnit}, ${status}`}
          >
            <YStack aria-hidden width={18} items="center">
              <Glyph size={isCurrent ? 18 : 14} color={isCurrent ? roles.marker : roles.words} />
            </YStack>
            <Body numeric width={64} fontWeight={isCurrent ? '700' : '400'}>{`Set ${number}`}</Body>
            <Body numeric width={72} fontWeight={isCurrent ? '700' : '400'}>{`${reps} reps`}</Body>
            <Body numeric flex={1} fontWeight={isCurrent ? '700' : '400'}>
              {`${loadValue} ${loadUnit}`}
            </Body>
            {isDone ? <Body testID={`${testID}-set-${number}-done`}>Done</Body> : null}
          </XStack>
        )
      })}
    </YStack>
  )
}

function RestTimer({ onSkip, testID }: { onSkip?: () => void; testID: string }) {
  const roles = useSystemRoles()
  return (
    <ListCard testID={`${testID}-rest`}>
      <YStack px="$4" pt="$2" pb="$3" gap="$1">
        <XStack items="center" justify="space-between">
          <XStack items="baseline" gap="$2">
            <Supporting>Rest</Supporting>
            <Title numeric testID={`${testID}-rest-elapsed`}>
              {EXECUTE_SAMPLE.restElapsed}
            </Title>
            <Supporting numeric>{`of ${EXECUTE_SAMPLE.restTotal}`}</Supporting>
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
          <View height={4} width={`${Math.round(EXECUTE_SAMPLE.restFraction * 100)}%`} bg={roles.words} />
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
  onExit,
  onOpenQueue,
  onEditLoad,
  onSkipRest,
  onLogSet,
  overlay,
  hiddenFromAccessibility,
  testID,
}: ExecuteViewProps) {
  const { lift, next, setIndex, setCount, reps, loadValue, loadUnit, position } = EXECUTE_SAMPLE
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
          label="Log Set"
          onPress={onLogSet}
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
              {position}
            </Supporting>
            <TextAction
              label="Queue"
              accessibilityLabel="Open exercise queue"
              onPress={onOpenQueue}
              testID={`${testID}-queue`}
            />
          </XStack>
        </XStack>
        <Display testID={`${testID}-title`}>
          {lift.name}
        </Display>
        <Body numeric fontWeight="600" testID={`${testID}-set`}>
          {`Set ${setIndex} of ${setCount}`}
        </Body>
      </YStack>

      <XStack gap="$3">
        <MetricCard value={String(reps)} label="reps" testID={`${testID}-reps`} />
        <MetricCard
          value={String(loadValue)}
          unit={loadUnit}
          label="load · tap to edit"
          onPress={onEditLoad}
          testID={`${testID}-load`}
        />
      </XStack>

      <SetTracker testID={testID} />

      <RestTimer onSkip={onSkipRest} testID={testID} />

      <XStack items="center" gap="$2" testID={`${testID}-next`}>
        <Overline>Next</Overline>
        <Body flex={1} fontWeight="600">
          {next.name}
        </Body>
        <Caption numeric>{prescriptionWithLoad(next)}</Caption>
      </XStack>
    </TrainingScreen>
  )
}

export interface ExecuteScreenProps extends Partial<Omit<ExecuteViewProps, 'overlay' | 'hiddenFromAccessibility'>> {
  sport?: Sport | string
  scheme?: Scheme
}

/**
 * Execute (Instrument). The lift, the set, the reps, the load. No court.
 * One filled button: Log Set.
 */
export function ExecuteScreen({
  sport = DEFAULT_SPORT,
  scheme = 'chalkboard',
  testID = 'execute',
  ...rest
}: ExecuteScreenProps) {
  return (
    <SystemThemeProvider sport={sport} scheme={scheme}>
      <ExecuteView sport={sport} scheme={scheme} testID={testID} {...rest} />
    </SystemThemeProvider>
  )
}
