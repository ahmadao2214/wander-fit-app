import React from 'react'
import { Pressable, ScrollView } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ArrowRight, Check, GripVertical } from '@tamagui/lucide-icons'
import { XStack, YStack } from 'tamagui'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import type { ExecuteData, ExecuteQueueData } from '../../../lib/workoutScreens'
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
import { ExecuteView } from './ExecuteView'
import { ListCard, MIN_TOUCH, Scrim, ROW_PRESS } from './TrainingParts'

export interface ExecuteQueueOverlayProps {
  data: ExecuteQueueData
  /** Upcoming lifts can be dragged into a new order: show the grips and the hint. */
  reorderable?: boolean
  onClose?: () => void
  onJump?: (id: string) => void
  testID: string
}

function QueueDrawer({ data, reorderable = false, onClose, onJump, testID }: ExecuteQueueOverlayProps) {
  const insets = useSafeAreaInsets()
  const roles = useSystemRoles()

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
      px="$4"
      gap="$3"
    >
      <XStack items="flex-start" justify="space-between" gap="$3">
        <YStack flex={1} gap="$0.5" pt="$2">
          <SectionTitle testID={`${testID}-drawer-title`}>Workout queue</SectionTitle>
          <Supporting numeric>{data.summary}</Supporting>
        </YStack>
        <TextAction label="Close" accessibilityLabel="Close queue" onPress={onClose} testID={`${testID}-close`} />
      </XStack>
      <Caption>{reorderable ? 'Tap to jump · Drag a handle to reorder what is next' : 'Tap to jump'}</Caption>

      {/* A long workout scrolls inside the drawer */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
        showsVerticalScrollIndicator={false}
      >
        <YStack gap="$2" testID={`${testID}-list`}>
          {data.entries.map((entry) => {
            const isCurrent = entry.state === 'current'
            const Glyph = entry.state === 'done' ? Check : isCurrent ? ArrowRight : reorderable ? GripVertical : null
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
                      {Glyph ? (
                        <Glyph size={isCurrent ? 18 : 16} color={isCurrent ? roles.marker : roles.words} />
                      ) : null}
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
      </ScrollView>
    </YStack>
  )
}

/** The queue drawer over its scrim, to draw over Execute. */
export function ExecuteQueueOverlay(props: ExecuteQueueOverlayProps) {
  return (
    <>
      <Scrim testID={`${props.testID}-scrim`} />
      <QueueDrawer {...props} />
    </>
  )
}

export interface ExecuteQueueScreenProps extends Omit<ExecuteQueueOverlayProps, 'testID'> {
  sport?: Sport | string
  scheme?: Scheme
  /** Execute, beneath the drawer. */
  execute: ExecuteData
  testID?: string
}

/**
 * Execute with the exercise queue drawer open (Instrument). No court. The
 * drawer sits on `instrumentBackground` over the scrim.
 */
export function ExecuteQueueScreen({
  sport = DEFAULT_SPORT,
  scheme = 'chalkboard',
  testID = 'execute-queue',
  execute,
  ...queue
}: ExecuteQueueScreenProps) {
  return (
    <SystemThemeProvider sport={sport} scheme={scheme}>
      <ExecuteView
        sport={sport}
        scheme={scheme}
        data={execute}
        testID={testID}
        hiddenFromAccessibility
        overlay={<ExecuteQueueOverlay {...queue} testID={testID} />}
      />
    </SystemThemeProvider>
  )
}
