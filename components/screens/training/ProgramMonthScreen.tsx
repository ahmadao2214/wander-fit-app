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
import type { MonthScheduleData } from '../../../lib/trainingScreens'
import { PeriodNavigator, ScheduleTopBar, type ScheduleView } from './ProgramWeekScheduleScreen'

const WEEKDAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const
const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const

const CELL_HEIGHT = 60
const CELL_WIDTH = `${100 / 7}%` as const
const TODAY_RING = 36

type Cell = { date: number; weekday: number } | null

function monthWeeks(month: Pick<MonthScheduleData, 'firstWeekday' | 'days'>): Cell[][] {
  const cells: Cell[] = []
  for (let i = 0; i < month.firstWeekday; i++) cells.push(null)
  for (let date = 1; date <= month.days; date++) {
    cells.push({ date, weekday: (month.firstWeekday + date - 1) % 7 })
  }
  while (cells.length % 7 !== 0) cells.push(null)
  const weeks: Cell[][] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

function DayCell({ cell, month, testID }: { cell: Cell; month: MonthScheduleData; testID: string }) {
  const roles = useSystemRoles()
  if (!cell) return <YStack width={CELL_WIDTH} minH={CELL_HEIGHT} />

  const { date, weekday } = cell
  const isToday = date === month.today
  const isDone = month.done.includes(date)
  const upcoming = month.upcoming[date]
  const status = isToday ? 'Today' : isDone ? 'Done' : upcoming ? upcoming : null
  const label = `${WEEKDAY_NAMES[weekday]}, ${month.monthShort} ${date}${status ? `, ${status}` : ''}`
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

export interface ProgramMonthScreenProps extends MonthScheduleData {
  sport?: Sport | string
  scheme?: Scheme
  onBack?: () => void
  onChangeView?: (view: ScheduleView) => void
  onPreviousMonth?: () => void
  onNextMonth?: () => void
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
  onPreviousMonth,
  onNextMonth,
  onOpenWorkout,
  onReschedule,
  onSelectTab,
  testID,
  ...month
}: Required<Pick<ProgramMonthScreenProps, 'sport' | 'scheme' | 'testID'>> &
  Omit<ProgramMonthScreenProps, 'sport' | 'scheme' | 'testID'>) {
  const roles = useSystemRoles()
  const weeks = monthWeeks(month)
  const selected = month.selected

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
          title={month.label}
          supporting={month.phaseLabel}
          unit="month"
          onPrevious={onPreviousMonth}
          onNext={onNextMonth}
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
                <DayCell
                  key={cell ? cell.date : `empty-${row}-${column}`}
                  cell={cell}
                  month={month}
                  testID={testID}
                />
              ))}
            </XStack>
          </YStack>
        ))}
      </YStack>

      {selected ? (
        <ListCard testID={`${testID}-selected-day`}>
          <YStack px="$4" pt="$3" pb="$1" gap="$1">
            <Caption numeric>{selected.label}</Caption>
            <Pressable
              onPress={onOpenWorkout}
              accessibilityRole="button"
              accessibilityLabel={`${selected.name}${selected.meta ? `, ${selected.meta.replace(' · ', ', ')}` : ''}. Open workout.`}
              style={{ ...ROW_PRESS, minHeight: MIN_TOUCH }}
            >
              <XStack items="center" gap="$3" pointerEvents="none">
                <YStack flex={1} gap="$0.5">
                  <SectionTitle accessibilityRole="text">{selected.name}</SectionTitle>
                  {selected.meta ? <Supporting numeric>{selected.meta}</Supporting> : null}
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
      ) : null}
    </TrainingScreen>
  )
}

/**
 * Program month view (Instrument). No play. The month with done days in the
 * words, today ringed in `marker`, and the selected day's workout.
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
