import React from 'react'
import { Pressable } from 'react-native'
import { ChevronLeft, ChevronRight, GripVertical } from '@tamagui/lucide-icons'
import { XStack, YStack } from 'tamagui'
import { RADIUS_ROLES } from '../../../lib/spaceScale'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import {
  Body,
  Caption,
  DIVIDER_OPACITY,
  Display,
  Divider,
  SectionTitle,
  Supporting,
  SystemThemeProvider,
  TextAction,
  hexWithAlpha,
  useSystemRoles,
  type SystemTabId,
} from '../../system'
import {
  MONTH_NO_FREE_DAY,
  type ScheduleDay,
  type WeekScheduleData,
} from '../../../lib/trainingScreens'
import {
  DoneWord,
  IconControl,
  ListCard,
  MIN_TOUCH,
  ROW_PRESS,
  Segmented,
  TrainingScreen,
} from './TrainingParts'

/** The helper line, and the one shown while a workout is picked up. */
export const WEEK_HELPER = 'Tap Move, then a free day this week.'
export const WEEK_MOVING_HELPER = 'Tap a free day this week to move it.'
/** While a workout is picked up and no day of the week from today on is free. */
export const WEEK_NO_FREE_DAY = MONTH_NO_FREE_DAY

export type ScheduleView = 'week' | 'month'

const VIEW_OPTIONS = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
] as const

/** Back to the Program board, and the Week | Month segments. */
export function ScheduleTopBar({
  view,
  onChangeView,
  onBack,
  testID,
}: {
  view: ScheduleView
  onChangeView?: (view: ScheduleView) => void
  onBack?: () => void
  testID: string
}) {
  return (
    <XStack items="center" justify="space-between" gap="$3">
      {/* Back, not a screen title: the tab bar already says Program. */}
      <TextAction
        label="Back"
        accessibilityLabel="Back to Program board"
        onPress={onBack}
        testID={`${testID}-back`}
      />
      <YStack minW={168} shrink={0}>
        <Segmented
          options={VIEW_OPTIONS}
          value={view}
          onChange={onChangeView}
          label="Schedule view"
          fitContent
          testID={`${testID}-view`}
        />
      </YStack>
    </XStack>
  )
}

/** Previous / next arrows around the period's Display and its supporting line. */
export function PeriodNavigator({
  title,
  supporting,
  unit,
  onPrevious,
  onNext,
  testID,
}: {
  title: string
  supporting: string
  unit: 'week' | 'month'
  onPrevious?: () => void
  onNext?: () => void
  testID: string
}) {
  const roles = useSystemRoles()
  return (
    <XStack items="center" justify="space-between" testID={`${testID}-navigator`}>
      <IconControl label={`Previous ${unit}`} onPress={onPrevious} testID={`${testID}-previous`}>
        <ChevronLeft size={22} color={roles.words} />
      </IconControl>
      <YStack items="center" flex={1}>
        <Display numeric text="center" testID={`${testID}-title`}>
          {title}
        </Display>
        <Supporting numeric testID={`${testID}-supporting`}>
          {supporting}
        </Supporting>
      </YStack>
      <IconControl label={`Next ${unit}`} onPress={onNext} testID={`${testID}-next`}>
        <ChevronRight size={22} color={roles.words} />
      </IconControl>
    </XStack>
  )
}

function DayLabel({ day, date, isToday }: { day: string; date: number; isToday: boolean }) {
  const color = isToday ? 'marker' : 'words'
  return (
    <YStack width={40} items="center" pt="$2" aria-hidden>
      <Caption color={color} opacity={isToday ? 1 : undefined} fontWeight={isToday ? '700' : '400'}>
        {day}
      </Caption>
      <SectionTitle numeric color={color} accessibilityRole="text" fontWeight="700">
        {String(date)}
      </SectionTitle>
    </YStack>
  )
}

function DayRow({
  entry,
  onMove,
  onOpen,
  onDrop,
  testID,
}: {
  entry: ScheduleDay
  onMove?: () => void
  onOpen?: () => void
  onDrop?: () => void
  testID: string
}) {
  const roles = useSystemRoles()
  const rowID = `${testID}-day-${entry.date}`
  const isToday = entry.kind === 'session' && entry.status === 'today'

  if (entry.kind === 'rest') {
    return (
      <XStack
        gap="$2"
        testID={rowID}
        accessible
        accessibilityLabel={`${entry.day} ${entry.date}, Rest`}
      >
        <DayLabel day={entry.day} date={entry.date} isToday={false} />
        <YStack flex={1} minH={MIN_TOUCH} justify="center" gap="$2">
          <Supporting>Rest</Supporting>
          <Divider sport={roles.sport} scheme={roles.scheme} />
        </YStack>
      </XStack>
    )
  }

  if (entry.kind === 'drop') {
    return (
      <XStack gap="$2" testID={rowID}>
        <DayLabel day={entry.day} date={entry.date} isToday={false} />
        <Pressable
          onPress={onDrop}
          disabled={!onDrop}
          accessibilityRole="button"
          accessibilityLabel={entry.hint}
          testID={`${rowID}-drop`}
          style={{ ...ROW_PRESS, flex: 1 }}
        >
          <YStack
            flex={1}
            minH={64}
            px="$3"
            rounded={RADIUS_ROLES.container}
            borderWidth={1}
            borderStyle="dashed"
            borderColor={hexWithAlpha(roles.words, DIVIDER_OPACITY)}
            items="center"
            justify="center"
            pointerEvents="none"
          >
            <Supporting text="center" testID={`${rowID}-hint`}>
              {entry.hint}
            </Supporting>
          </YStack>
        </Pressable>
      </XStack>
    )
  }

  const canMove = entry.status !== 'done' && entry.canMove !== false
  return (
    <XStack gap="$2" testID={rowID}>
      <DayLabel day={entry.day} date={entry.date} isToday={isToday} />
      <YStack flex={1}>
        <ListCard selected={isToday}>
          <XStack minH={64} pl="$3" pr={canMove ? '$2' : '$3'} py="$2" gap="$2" items="center">
            {canMove ? (
              <YStack aria-hidden>
                <GripVertical size={16} color={roles.words} />
              </YStack>
            ) : null}
            <Pressable
              onPress={onOpen}
              disabled={!onOpen}
              accessibilityRole="button"
              accessibilityLabel={`${entry.day} ${entry.date}, ${entry.name}, ${entry.meta}${
                entry.status === 'done' ? ', Done' : isToday ? ', Today' : ''
              }`}
              style={{ ...ROW_PRESS, flex: 1, minHeight: MIN_TOUCH, justifyContent: 'center' }}
            >
              <YStack gap="$0.5" pointerEvents="none">
                <Body fontWeight="600">{entry.name}</Body>
                <Supporting numeric>{entry.meta}</Supporting>
                {isToday ? (
                  <Caption color="marker" opacity={1} fontWeight="700" testID={`${rowID}-today`}>
                    Today
                  </Caption>
                ) : null}
              </YStack>
            </Pressable>
            {entry.status === 'done' ? (
              <DoneWord testID={`${rowID}-done`} />
            ) : canMove ? (
              <TextAction label="Move" onPress={onMove} testID={`${rowID}-move`} />
            ) : (
              <Pressable
                onPress={onOpen}
                accessibilityRole="button"
                accessibilityLabel={`Open ${entry.name}`}
                style={{
                  minWidth: MIN_TOUCH,
                  minHeight: MIN_TOUCH,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <YStack aria-hidden pointerEvents="none">
                  <ChevronRight size={18} color={roles.words} />
                </YStack>
              </Pressable>
            )}
          </XStack>
        </ListCard>
      </YStack>
    </XStack>
  )
}

export interface ProgramWeekScheduleScreenProps extends WeekScheduleData {
  sport?: Sport | string
  scheme?: Scheme
  onBack?: () => void
  onChangeView?: (view: ScheduleView) => void
  onPreviousWeek?: () => void
  onNextWeek?: () => void
  /** Pick up a session to move it. */
  onMoveWorkout?: (day: ScheduleDay) => void
  /** Put the picked-up session on this free day. */
  onDropOnDay?: (day: ScheduleDay) => void
  onCancelMove?: () => void
  onOpenWorkout?: (day: ScheduleDay) => void
  onSelectTab?: (tab: SystemTabId) => void
  testID?: string
}

function ProgramWeekScheduleInner({
  sport,
  scheme,
  title,
  supporting,
  days,
  moving = false,
  noFreeDay = false,
  onBack,
  onChangeView,
  onPreviousWeek,
  onNextWeek,
  onMoveWorkout,
  onDropOnDay,
  onCancelMove,
  onOpenWorkout,
  onSelectTab,
  testID,
}: Required<Pick<ProgramWeekScheduleScreenProps, 'sport' | 'scheme' | 'testID'>> &
  Omit<ProgramWeekScheduleScreenProps, 'sport' | 'scheme' | 'testID'>) {
  return (
    <TrainingScreen
      sport={sport}
      scheme={scheme}
      ground="instrument"
      activeTab="program"
      onSelectTab={onSelectTab}
      testID={testID}
    >
      <YStack gap="$3">
        <ScheduleTopBar view="week" onChangeView={onChangeView} onBack={onBack} testID={testID} />
        <PeriodNavigator
          title={title}
          supporting={supporting}
          unit="week"
          onPrevious={onPreviousWeek}
          onNext={onNextWeek}
          testID={testID}
        />
        <XStack items="center" justify="space-between" gap="$3">
          <Caption flex={1} testID={`${testID}-helper`}>
            {moving ? (noFreeDay ? WEEK_NO_FREE_DAY : WEEK_MOVING_HELPER) : WEEK_HELPER}
          </Caption>
          {moving ? (
            <TextAction label="Cancel" onPress={onCancelMove} testID={`${testID}-cancel-move`} />
          ) : null}
        </XStack>
      </YStack>

      <YStack gap="$2" testID={`${testID}-days`}>
        {days.map((entry) => (
          <DayRow
            key={entry.key}
            entry={entry}
            onMove={onMoveWorkout ? () => onMoveWorkout(entry) : undefined}
            onOpen={onOpenWorkout ? () => onOpenWorkout(entry) : undefined}
            onDrop={onDropOnDay ? () => onDropOnDay(entry) : undefined}
            testID={testID}
          />
        ))}
      </YStack>
    </TrainingScreen>
  )
}

/**
 * Program week schedule (Instrument). No play. The calendar week, Sunday to
 * Saturday. Today's session can be picked up with Move and put on a free day.
 */
export function ProgramWeekScheduleScreen({
  sport = DEFAULT_SPORT,
  scheme = 'chalkboard',
  testID = 'program-week',
  ...rest
}: ProgramWeekScheduleScreenProps) {
  return (
    <SystemThemeProvider sport={sport} scheme={scheme}>
      <ProgramWeekScheduleInner sport={sport} scheme={scheme} testID={testID} {...rest} />
    </SystemThemeProvider>
  )
}
