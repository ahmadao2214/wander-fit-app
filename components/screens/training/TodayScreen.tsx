import React from 'react'
import { XStack, YStack } from 'tamagui'
import { formatWorkoutClock } from '../../../hooks/useSessionClock'
import { DEFAULT_SPORT, resolveSportSlug, type Scheme, type Sport } from '../../../lib/sportTokens'
import { pregameTicker } from '../../../lib/today'
import type {
  CheckInData,
  ScorebugData,
  TodayWorkoutData,
  UpNextData,
} from '../../../lib/trainingScreens'
import {
  ActionButton,
  Body,
  Overline,
  Supporting,
  SystemThemeProvider,
  TextAction,
  type SystemTabId,
} from '../../system'
import { DoneWord, TrainingScreen } from './TrainingParts'
import { ScheduleRows, Scoreboard, type ReadoutCell } from './TodayScoreboard'
import { WarmupSheet, type WarmupSheetData } from './WorkoutDetailSheets'

export interface TodayScreenProps {
  sport?: Sport | string
  scheme?: Scheme
  /** "Wednesday, Nov 25" */
  dateLabel: string
  /** Null when there is no program yet. */
  scorebug: ScorebugData | null
  /** Null on a rest day. */
  workout: TodayWorkoutData | null
  upNext: UpNextData | null
  /** The next two sessions (the first is `upNext`): the schedule under the board. */
  upcoming?: readonly UpNextData[]
  /** A finished phase waiting on the check-in. */
  checkIn?: CheckInData | null
  /** Start Workout is starting the session: the button shows it and takes no second press. */
  starting?: boolean
  /**
   * Whether today's workout is already done, or its phase open, is still
   * loading: Start Workout waits (disabled) so it can't start a redo or a
   * locked workout.
   */
  startPending?: boolean
  /**
   * Today's workout is in a locked phase: the board reads PREVIEW, this reason
   * (the workout detail's notice) takes the ticker, and the one button opens
   * the workout to preview it.
   */
  locked?: { text: string; actionLabel?: string } | null
  /** The warm-up, opened over Today from the board's warm-up row. Reading only. */
  warmupSheet?: { open: boolean; data: WarmupSheetData | null; onClose?: () => void } | null
  /** Start Workout: starts the session and opens it. */
  onStartWorkout?: () => void
  /** The board's title row, and View Workout once done: the workout detail. */
  onOpenWorkout?: () => void
  /** The warm-up row on the board: opens the warm-up sheet. */
  onOpenWarmup?: () => void
  /** A row of the schedule under the board; Up next is the first. */
  onOpenUpNext?: (templateId?: string) => void
  onOpenCheckIn?: () => void
  /** No program yet: start the setup. */
  onGetStarted?: () => void
  onSelectTab?: (tab: SystemTabId) => void
  testID?: string
}

/**
 * Header shared by Today and Today in progress: one row, the date on the left
 * and the plan week on the right, both Overline (the week tabular). It reads
 * as one heading, "Wednesday, Nov 25, week 4", and it is the screen's only
 * heading. With no program yet the week is absent and the date stays where it
 * is. No screen title; the tab bar already says Today.
 */
export function TodayHeader({
  dateLabel,
  scorebug,
  testID,
}: {
  dateLabel: string
  scorebug: ScorebugData | null
  testID: string
}) {
  const week = scorebug ? `Week ${scorebug.week}` : null
  return (
    // One id on both Today screens: the Maestro flows wait for it, in progress or not.
    <XStack
      testID="today-heading"
      accessible
      accessibilityRole="header"
      accessibilityLabel={week ? `${dateLabel}, ${week.toLowerCase()}` : dateLabel}
      items="center"
      justify="space-between"
      gap="$3"
    >
      <Overline testID={`${testID}-date`} shrink={1}>
        {dateLabel}
      </Overline>
      {week ? (
        <Overline numeric testID={`${testID}-week`} shrink={0}>
          {week}
        </Overline>
      ) : null}
    </XStack>
  )
}

function exercisesWord(n: number): string {
  return n === 1 ? 'exercise' : 'exercises'
}

/** The workout's readouts: PRE-GAME and PREVIEW count it; FINAL says what it took. */
function workoutCells(workout: TodayWorkoutData, testID: string): ReadoutCell[] {
  const final = workout.done ? workout.final : null
  if (final) {
    return [
      ...(final.durationSeconds
        ? [
            {
              title: 'Time',
              value: formatWorkoutClock(final.durationSeconds),
              label: `Time, ${Math.round(final.durationSeconds / 60)} minutes`,
              testID: `${testID}-final-time`,
            },
          ]
        : []),
      {
        title: final.exercisesTotal === 1 ? 'Exercise' : 'Exercises',
        value: `${final.exercisesDone}/${final.exercisesTotal}`,
        label: `${final.exercisesDone} of ${final.exercisesTotal} ${exercisesWord(final.exercisesTotal)} done`,
        testID: `${testID}-exercises`,
      },
    ]
  }
  return [
    {
      title: workout.exerciseCount === 1 ? 'Exercise' : 'Exercises',
      value: String(workout.exerciseCount),
      label: `${workout.exerciseCount} ${exercisesWord(workout.exerciseCount)}`,
      testID: `${testID}-exercises`,
    },
    ...(workout.minutes !== null
      ? [
          {
            title: 'Minutes',
            value: String(workout.minutes),
            label: `About ${workout.minutes} minutes`,
            testID: `${testID}-minutes`,
          },
        ]
      : []),
  ]
}

/** OFF DAY's readouts: the next session's date and its size. */
function offDayCells(next: UpNextData | undefined, testID: string): ReadoutCell[] {
  if (!next) return []
  return [
    {
      title: `Next · ${next.dayShort}`,
      value: String(next.date),
      label: `Next session ${next.dayName} the ${next.date}`,
      testID: `${testID}-next-date`,
    },
    ...(next.exerciseCount
      ? [
          {
            title: next.exerciseCount === 1 ? 'Exercise' : 'Exercises',
            value: String(next.exerciseCount),
            label: `${next.exerciseCount} ${exercisesWord(next.exerciseCount)}`,
            testID: `${testID}-next-exercises`,
          },
        ]
      : []),
  ]
}

function TodayInner({
  sport,
  scheme,
  dateLabel,
  scorebug,
  workout,
  upNext,
  upcoming,
  checkIn,
  starting = false,
  startPending = false,
  locked = null,
  onStartWorkout,
  onOpenWorkout,
  onOpenWarmup,
  onOpenUpNext,
  onOpenCheckIn,
  onGetStarted,
  onSelectTab,
  hiddenFromAccessibility = false,
  testID,
}: Required<Pick<TodayScreenProps, 'sport' | 'scheme' | 'testID'>> &
  Omit<TodayScreenProps, 'sport' | 'scheme' | 'testID' | 'warmupSheet'> & {
    hiddenFromAccessibility?: boolean
  }) {
  const schedule = upcoming ?? (upNext ? [upNext] : [])
  const isLocked = Boolean(workout && !workout.done && locked)
  const status = !scorebug
    ? 'setup'
    : !workout
      ? 'off'
      : workout.done
        ? 'final'
        : isLocked
          ? 'preview'
          : 'pregame'

  let board: React.ReactNode = null
  let action: React.ReactNode = null
  if (!scorebug) {
    board = (
      <Scoreboard
        status="setup"
        title="Complete your setup"
        note="Answer a few questions and your plan shows up here."
        cells={[]}
        cue={status}
        testID={`${testID}-setup`}
        idPrefix={testID}
      />
    )
    action = (
      <ActionButton label="Get Started" onPress={onGetStarted} sport={sport} scheme={scheme} testID={`${testID}-primary`} />
    )
  } else if (workout) {
    const ticker =
      status === 'preview' && locked
        ? { key: 'Locked', text: locked.text, testID: `${testID}-locked-text` }
        : status === 'pregame'
          ? (() => {
              const t = pregameTicker(resolveSportSlug(sport), workout.firstLift)
              return t ? { ...t, testID: `${testID}-ticker` } : null
            })()
          : null
    board = (
      <Scoreboard
        status={status}
        title={workout.name}
        onOpenTitle={onOpenWorkout}
        titleDisabled={starting}
        titleLabel={`${workout.name}${workout.done ? ', Done' : ''}. Open workout.`}
        titleAccessory={workout.done ? <DoneWord testID={`${testID}-workout-done`} /> : null}
        cells={workoutCells(workout, testID)}
        ticker={ticker}
        warmup={
          status === 'pregame' && workout.warmup && onOpenWarmup
            ? { summary: workout.warmup, onPress: starting ? undefined : onOpenWarmup }
            : null
        }
        cue={status}
        testID={`${testID}-workout-card`}
        idPrefix={testID}
      />
    )
    action =
      workout.done || isLocked ? (
        <YStack gap="$1" testID={isLocked ? `${testID}-locked` : undefined}>
          <ActionButton label="View Workout" onPress={onOpenWorkout} sport={sport} scheme={scheme} testID={`${testID}-primary`} />
          {isLocked && locked?.actionLabel && onOpenCheckIn ? (
            <TextAction label={locked.actionLabel} onPress={onOpenCheckIn} testID={`${testID}-locked-action`} />
          ) : null}
        </YStack>
      ) : (
        <ActionButton
          label="Start Workout"
          onPress={onStartWorkout}
          loading={starting}
          loadingLabel="Starting…"
          disabled={startPending}
          sport={sport}
          scheme={scheme}
          testID={`${testID}-primary`}
        />
      )
  } else {
    board = (
      <Scoreboard
        status="off"
        title="Rest day"
        note="No session today. Recover and come back for the next one."
        cells={offDayCells(schedule[0], testID)}
        // The next session sits on the board and opens its workout; the list
        // under the board then starts at the session after it.
        ticker={
          schedule[0]
            ? {
                key: 'Next',
                text: schedule[0].name,
                sub: schedule[0].meta.split(' · ').find((part) => /\bmin\b/.test(part)) ?? null,
                testID: `${testID}-up-next`,
                onPress: () => onOpenUpNext?.(schedule[0].templateId),
                accessibilityLabel: `Up next: ${schedule[0].dayName} ${schedule[0].date}, ${schedule[0].name}, ${schedule[0].meta}`,
              }
            : null
        }
        cue={status}
        testID={`${testID}-rest`}
        idPrefix={testID}
      />
    )
  }

  return (
    <TrainingScreen
      sport={sport}
      scheme={scheme}
      ground="instrument"
      activeTab="today"
      onSelectTab={onSelectTab}
      hiddenFromAccessibility={hiddenFromAccessibility}
      testID={testID}
    >
      <TodayHeader dateLabel={dateLabel} scorebug={scorebug} testID={testID} />

      {scorebug && checkIn ? (
        <YStack testID={`${testID}-check-in`} gap="$0.5">
          <Body fontWeight="600">{`Your ${checkIn.phase} block is over`}</Body>
          <Supporting>{"Check in to choose what's next"}</Supporting>
          <TextAction label="Check in" onPress={onOpenCheckIn} testID={`${testID}-check-in-action`} />
        </YStack>
      ) : null}

      {board}

      {/* The one action is there from the first frame: only the board makes an entrance. */}
      {action}

      {scorebug ? (
        <ScheduleRows
          upcoming={schedule}
          onOpen={onOpenUpNext}
          idPrefix={testID}
          shownOnBoard={status === 'off' ? 1 : 0}
        />
      ) : null}
    </TrainingScreen>
  )
}

/**
 * Today (Instrument): the date row, then the scoreboard (DESIGN.md, "The Today
 * scoreboard") and the one filled button. PRE-GAME before the session, FINAL
 * once it's logged, OFF DAY on a rest day, PREVIEW for a locked phase, and the
 * setup board before there is a program. The board's title row opens the
 * workout; its warm-up row opens the warm-up in a sheet over Today.
 */
export function TodayScreen({
  sport = DEFAULT_SPORT,
  scheme = 'chalkboard',
  testID = 'today',
  warmupSheet,
  ...rest
}: TodayScreenProps) {
  return (
    <SystemThemeProvider sport={sport} scheme={scheme}>
      <YStack flex={1}>
        <TodayInner
          sport={sport}
          scheme={scheme}
          testID={testID}
          hiddenFromAccessibility={Boolean(warmupSheet?.open)}
          {...rest}
        />
        {warmupSheet ? (
          <WarmupSheet
            sport={sport}
            scheme={scheme}
            open={warmupSheet.open}
            data={warmupSheet.data}
            onClose={warmupSheet.onClose}
            testID={`${testID}-warmup-sheet`}
          />
        ) : null}
      </YStack>
    </SystemThemeProvider>
  )
}
