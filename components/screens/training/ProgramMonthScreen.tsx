import React from 'react'
import { Pressable } from 'react-native'
import { Check, ChevronRight } from '@tamagui/lucide-icons'
import { View, XStack, YStack } from 'tamagui'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import {
  Body,
  Caption,
  Divider,
  SectionTitle,
  Supporting,
  SystemThemeProvider,
  TextAction,
  useSystemRoles,
  type SystemTabId,
} from '../../system'
import { ListCard, MIN_TOUCH, TrainingScreen, ROW_PRESS } from './TrainingParts'
import { PeriodNavigator, ScheduleTopBar, type ScheduleView } from './ProgramWeekScheduleScreen'
import { SAMPLE_MONTH, SAMPLE_WORKOUT, WEEKDAY_LETTERS, WEEKDAY_NAMES } from './trainingSample'

const CELL_HEIGHT = 60
const CELL_WIDTH = `${100 / 7}%` as const
const TODAY_RING = 36

type Cell = { date: number; weekday: number } | null

function monthWeeks(): Cell[][] {
  const cells: Cell[] = []
  for (let i = 0; i < SAMPLE_MONTH.firstWeekday; i++) cells.push(null)
  for (let date = 1; date <= SAMPLE_MONTH.days; date++) {
    cells.push({ date, weekday: (SAMPLE_MONTH.firstWeekday + date - 1) % 7 })
  }
  while (cells.length % 7 !== 0) cells.push(null)
  const weeks: Cell[][] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

function DayCell({ cell, testID }: { cell: Cell; testID: string }) {
  const roles = useSystemRoles()
  if (!cell) return <YStack width={CELL_WIDTH} minH={CELL_HEIGHT} />

  const { date, weekday } = cell
  const isToday = date === SAMPLE_MONTH.today
  const isDone = SAMPLE_MONTH.done.includes(date)
  const upcoming = SAMPLE_MONTH.upcoming[date]
  const status = isToday ? 'Today' : isDone ? 'Done' : upcoming ? upcoming : null
  const label = `${WEEKDAY_NAMES[weekday]}, Nov ${date}${status ? `, ${status}` : ''}`

  return (
    <YStack
      width={CELL_WIDTH}
      minH={CELL_HEIGHT}
      items="center"
      pt="$1"
      gap="$0.5"
      testID={`${testID}-date-${date}`}
      accessible
      accessibilityLabel={label}
    >
      <YStack
        width={TODAY_RING}
        height={TODAY_RING}
        rounded={TODAY_RING / 2}
        borderWidth={isToday ? 2 : 0}
        borderColor={roles.marker}
        items="center"
        justify="center"
      >
        <Body numeric fontWeight={isToday || upcoming ? '700' : '400'}>
          {String(date)}
        </Body>
      </YStack>
      {isToday ? (
        <View aria-hidden width={5} height={5} rounded={3} bg={roles.marker} />
      ) : isDone ? (
        <YStack aria-hidden>
          <Check size={12} color={roles.words} />
        </YStack>
      ) : upcoming ? (
        <Caption text="center" testID={`${testID}-upcoming-${date}`}>
          {upcoming}
        </Caption>
      ) : null}
    </YStack>
  )
}

export interface ProgramMonthScreenProps {
  sport?: Sport | string
  scheme?: Scheme
  onBack?: () => void
  onChangeView?: (view: ScheduleView) => void
  onOpenWorkout?: () => void
  onReschedule?: () => void
  onSelectTab?: (tab: SystemTabId) => void
  testID?: string
}

function ProgramMonthInner({
  sport,
  scheme,
  onBack,
  onChangeView,
  onOpenWorkout,
  onReschedule,
  onSelectTab,
  testID,
}: Required<Pick<ProgramMonthScreenProps, 'sport' | 'scheme' | 'testID'>> &
  Omit<ProgramMonthScreenProps, 'sport' | 'scheme' | 'testID'>) {
  const roles = useSystemRoles()
  const weeks = monthWeeks()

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
        <ScheduleTopBar view="month" onChangeView={onChangeView} onBack={onBack} testID={testID} />
        <PeriodNavigator
          title={SAMPLE_MONTH.label}
          supporting={SAMPLE_MONTH.phaseLabel}
          unit="month"
          testID={testID}
        />
      </YStack>

      <YStack testID={`${testID}-grid`}>
        <XStack pb="$2" aria-hidden>
          {WEEKDAY_LETTERS.map((letter, index) => (
            <Caption key={`${letter}-${index}`} width={CELL_WIDTH} text="center" testID={`${testID}-weekday-${index}`}>
              {letter}
            </Caption>
          ))}
        </XStack>
        {weeks.map((week, row) => (
          <YStack key={row}>
            {row > 0 ? <Divider sport={sport} scheme={scheme} /> : null}
            <XStack pt="$1.5">
              {week.map((cell, column) => (
                <DayCell key={cell ? cell.date : `empty-${row}-${column}`} cell={cell} testID={testID} />
              ))}
            </XStack>
          </YStack>
        ))}
      </YStack>

      <ListCard testID={`${testID}-selected-day`}>
        <YStack px="$4" pt="$3" pb="$1" gap="$1">
          <Caption numeric>{`${SAMPLE_WORKOUT.shortDateLabel} · Today`}</Caption>
          <Pressable
            onPress={onOpenWorkout}
            accessibilityRole="button"
            accessibilityLabel={`${SAMPLE_WORKOUT.name}, 45 min, 5 exercises. Open workout.`}
            style={{ ...ROW_PRESS, minHeight: MIN_TOUCH }}
          >
            <XStack items="center" gap="$3" pointerEvents="none">
              <YStack flex={1} gap="$0.5">
                <SectionTitle accessibilityRole="text">{SAMPLE_WORKOUT.name}</SectionTitle>
                <Supporting numeric>45 min · 5 exercises</Supporting>
              </YStack>
              <YStack aria-hidden>
                <ChevronRight size={18} color={roles.words} />
              </YStack>
            </XStack>
          </Pressable>
          <Divider sport={sport} scheme={scheme} />
          <TextAction label="Reschedule" onPress={onReschedule} testID={`${testID}-reschedule`} />
        </YStack>
      </ListCard>
    </TrainingScreen>
  )
}

/**
 * Program month view (Instrument). No play. November 2026 with done days in
 * the words, today ringed in `marker`, and the selected day's workout.
 */
export function ProgramMonthScreen({
  sport = DEFAULT_SPORT,
  scheme = 'chalkboard',
  testID = 'program-month',
  ...rest
}: ProgramMonthScreenProps) {
  return (
    <SystemThemeProvider sport={sport} scheme={scheme}>
      <ProgramMonthInner sport={sport} scheme={scheme} testID={testID} {...rest} />
    </SystemThemeProvider>
  )
}
