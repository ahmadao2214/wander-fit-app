import React from 'react'
import { Pressable } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ArrowRight, Check, GripVertical } from '@tamagui/lucide-icons'
import { XStack, YStack } from 'tamagui'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import {
  Body,
  Caption,
  DIVIDER_OPACITY,
  SectionTitle,
  Supporting,
  SystemThemeProvider,
  TextAction,
  hexWithAlpha,
  useSystemRoles,
} from '../../system'
import { EXECUTE_SAMPLE, ExecuteView } from './ExecuteScreen'
import { ListCard, MIN_TOUCH, Scrim, ROW_PRESS } from './TrainingParts'
import { SAMPLE_LIFTS, prescriptionOf, prescriptionWithLoad } from './trainingSample'

type QueueEntry = {
  id: string
  name: string
  meta: string
  state: 'done' | 'current' | 'upcoming'
}

const QUEUE: readonly QueueEntry[] = [
  { id: 'warmup', name: 'Warmup', meta: 'Done', state: 'done' },
  ...SAMPLE_LIFTS.map((lift, index): QueueEntry =>
    index === 0
      ? {
          id: lift.id,
          name: lift.shortName,
          meta: `Current · Set ${EXECUTE_SAMPLE.setIndex} of ${EXECUTE_SAMPLE.setCount} · ${prescriptionOf(lift)}`,
          state: 'current',
        }
      : { id: lift.id, name: lift.shortName, meta: prescriptionWithLoad(lift), state: 'upcoming' },
  ),
]

export interface ExecuteQueueScreenProps {
  sport?: Sport | string
  scheme?: Scheme
  onClose?: () => void
  onJump?: (id: string) => void
  testID?: string
}

function QueueDrawer({
  onClose,
  onJump,
  testID,
}: Pick<ExecuteQueueScreenProps, 'onClose' | 'onJump'> & { testID: string }) {
  const insets = useSafeAreaInsets()
  const roles = useSystemRoles()
  const done = QUEUE.filter((entry) => entry.state === 'done').length
  const exercises = SAMPLE_LIFTS.length

  return (
    <YStack
      testID={`${testID}-drawer`}
      role="dialog"
      aria-modal
      aria-label="Workout queue"
      accessibilityViewIsModal
      position="absolute"
      t={0}
      r={0}
      b={0}
      width="85%"
      bg={roles.instrumentBackground}
      borderLeftWidth={1}
      borderColor={hexWithAlpha(roles.words, DIVIDER_OPACITY)}
      pt={insets.top + 12}
      pb={insets.bottom + 16}
      px="$4"
      gap="$3"
    >
      <XStack items="flex-start" justify="space-between" gap="$3">
        <YStack flex={1} gap="$0.5" pt="$2">
          <SectionTitle testID={`${testID}-drawer-title`}>Workout queue</SectionTitle>
          <Supporting numeric>{`${done} of ${exercises} done`}</Supporting>
        </YStack>
        <TextAction label="Close" accessibilityLabel="Close queue" onPress={onClose} testID={`${testID}-close`} />
      </XStack>
      <Caption>Tap to jump · Drag a handle to reorder what is next</Caption>

      <YStack gap="$2" testID={`${testID}-list`}>
        {QUEUE.map((entry) => {
          const isCurrent = entry.state === 'current'
          const Glyph = entry.state === 'done' ? Check : isCurrent ? ArrowRight : GripVertical
          return (
            <ListCard key={entry.id} selected={isCurrent} testID={`${testID}-card-${entry.id}`}>
              <Pressable
                testID={`${testID}-item-${entry.id}`}
                onPress={() => onJump?.(entry.id)}
                accessibilityRole="button"
                accessibilityLabel={`${entry.name}, ${entry.meta}`}
                style={{ ...ROW_PRESS, minHeight: MIN_TOUCH + 12, justifyContent: 'center' }}
              >
                <XStack px="$3" py="$2" gap="$3" items="center" pointerEvents="none">
                  <YStack aria-hidden width={18} items="center">
                    <Glyph size={isCurrent ? 18 : 16} color={isCurrent ? roles.marker : roles.words} />
                  </YStack>
                  <YStack flex={1} gap="$0.5">
                    <Body fontWeight={isCurrent ? '700' : '600'}>{entry.name}</Body>
                    <Supporting numeric>{entry.meta}</Supporting>
                  </YStack>
                </XStack>
              </Pressable>
            </ListCard>
          )
        })}
      </YStack>
    </YStack>
  )
}

function ExecuteQueueInner({
  sport,
  scheme,
  onClose,
  onJump,
  testID,
}: Required<Pick<ExecuteQueueScreenProps, 'sport' | 'scheme' | 'testID'>> &
  Omit<ExecuteQueueScreenProps, 'sport' | 'scheme' | 'testID'>) {
  return (
    <ExecuteView
      sport={sport}
      scheme={scheme}
      testID={testID}
      hiddenFromAccessibility
      overlay={
        <>
          <Scrim testID={`${testID}-scrim`} />
          <QueueDrawer onClose={onClose} onJump={onJump} testID={testID} />
        </>
      }
    />
  )
}

/**
 * Execute with the exercise queue drawer open (Instrument). No court. The
 * drawer sits on `instrumentBackground` over the scrim.
 */
export function ExecuteQueueScreen({
  sport = DEFAULT_SPORT,
  scheme = 'chalkboard',
  testID = 'execute-queue',
  ...rest
}: ExecuteQueueScreenProps) {
  return (
    <SystemThemeProvider sport={sport} scheme={scheme}>
      <ExecuteQueueInner sport={sport} scheme={scheme} testID={testID} {...rest} />
    </SystemThemeProvider>
  )
}
