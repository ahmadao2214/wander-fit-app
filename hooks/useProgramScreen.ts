import { useCallback, useEffect, useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { useFocusEffect, useRouter } from 'expo-router'
import { api } from '../convex/_generated/api'
import { useAuth } from './useAuth'
import { useCurrentDate } from './useCurrentDate'
import { ATHLETE_TAB_ROUTES, type AthleteTabId } from '../lib/athleteTabs'
import {
  consumeProgramReturn,
  isProgramWorkoutOpen,
  onProgramWorkoutLeft,
  openWorkoutFromProgram,
} from '../lib/programReturn'
import { resolveSportSlug, type SportSlug } from '../lib/sportTokens'
import type { Phase } from '../types'
import {
  calendarWeekOffset,
  monthScheduleFrom,
  planWeekSchedule,
  programFrom,
  programNotice,
  weekScheduleFrom,
  type MonthScheduleData,
  type ProgramData,
  type ScheduleDay,
  type WeekScheduleData,
} from '../lib/trainingScreens'

export type ProgramView = 'board' | 'week' | 'month'

export interface ProgramActions {
  /** The week card's "Week schedule", by plan week: opens that week's schedule. */
  onOpenWeekSchedule: (planWeek: number) => void
  /** A session row on the week card: opens its workout. */
  onOpenSession: (templateId: string) => void
  /** The season slider moved to another plan week. */
  onShowWeek: (planWeek: number) => void
  onBack: () => void
  onChangeView: (view: 'week' | 'month') => void
  onPreviousWeek: () => void
  onNextWeek: () => void
  onPreviousMonth: () => void
  onNextMonth: () => void
  onSelectMonthDate: (date: number) => void
  onMoveWorkout: (day: ScheduleDay) => void
  onDropOnDay: (day: ScheduleDay) => void
  onCancelMove: () => void
  onOpenWorkout: (day: ScheduleDay) => void
  onOpenMonthWorkout: () => void
  onReschedule: () => void
  /** While a month workout is picked up: a free date was tapped. */
  onDropOnMonthDate: (date: number) => void
  onCancelMonthMove: () => void
  onSelectTab: (tab: AthleteTabId) => void
}

export type ProgramScreenModel =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'no-program' }
  | {
      status: 'ready'
      sport: SportSlug
      view: ProgramView
      board: ProgramData
      /** The plan week the slider and its card show: the athlete's own unless scrubbed. */
      shownWeek: number
      week: WeekScheduleData
      month: MonthScheduleData
      actions: ProgramActions
    }

/** The welcome visit's route params, set once by the First Run's save. */
export interface ProgramWelcome {
  welcome: boolean
  kept: boolean
  next?: string
}

/**
 * Program's props from the program state and the full program calendar the
 * old Program tab loaded. The board, the week schedule, and the month are one
 * route; which one shows is local state.
 */
export function useProgramScreen({ welcome, kept, next }: ProgramWelcome): ProgramScreenModel {
  const { user, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const now = useCurrentDate()
  const [view, setView] = useState<ProgramView>('board')
  const [weekOffset, setWeekOffset] = useState(0)
  // The week of its phase the Week view was opened for from the week card,
  // which labels it; null once the athlete steps to another week.
  const [openedPhaseWeek, setOpenedPhaseWeek] = useState<number | null>(null)
  const [monthOffset, setMonthOffset] = useState(0)
  const [selectedMonthDate, setSelectedMonthDate] = useState<number | null>(null)
  const [moving, setMoving] = useState<Extract<ScheduleDay, { kind: 'session' }> | null>(null)
  const [isMoving, setIsMoving] = useState(false)
  // The plan week the season slider is on; null is the athlete's own. Kept
  // here so Back from a week's schedule returns to the week it was opened
  // from. It holds only while the athlete's own week is the one it was
  // scrubbed from: when their week moves on, the slider comes home.
  const [scrubbed, setScrubbed] = useState<{ week: number; from: number } | null>(null)
  // Tabs stay mounted: leaving Program brings the slider home, so the next
  // visit (the tab, Today's scorebug) opens on the athlete's week. The one
  // exception is a workout opened from Program: Back from its detail finds
  // the same week, and nothing else does (see lib/programReturn.ts).
  useFocusEffect(
    useCallback(() => {
      if (!consumeProgramReturn()) setScrubbed(null)
      return () => {
        if (isProgramWorkoutOpen()) return
        setScrubbed(null)
      }
    }, [])
  )
  // Starting the workout ends the trip while Program is out of sight
  useEffect(() => onProgramWorkoutLeft(() => setScrubbed(null)), [])
  // The month's selected workout is picked up to move to another date.
  const [monthMoving, setMonthMoving] = useState(false)

  const signedIn = user ? {} : 'skip'
  const programState = useQuery(api.userPrograms.getCurrentProgramState, signedIn)
  const calendar = useQuery(api.workoutCalendar.getFullProgramCalendar, signedIn)
  // Only the welcome visit names the next workout.
  const upNext = useQuery(
    api.scheduleOverrides.getTodayWorkout,
    user && welcome && !kept ? {} : 'skip'
  )
  const upNextSession = useQuery(
    api.gppWorkoutSessions.getSessionForTemplate,
    upNext ? { templateId: upNext._id } : 'skip'
  )
  const moveWorkoutToDate = useMutation(api.workoutCalendar.moveWorkoutToDate)

  if (authLoading) return { status: 'loading' }
  if (!user) return { status: 'signed-out' }
  if (programState === undefined || calendar === undefined) return { status: 'loading' }
  if (!programState || !calendar) return { status: 'no-program' }

  const calendarData = calendar.calendarData
  // One count for the slider, its card and the Week schedule.
  const weeksPerPhase = calendar.weeksPerPhase ?? programState.weeksPerPhase ?? 4
  const weekAnchor = new Date(now.getFullYear(), now.getMonth(), now.getDate() + weekOffset * 7)
  const monthAnchor = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1)
  const upNextName =
    upNext && upNextSession !== undefined && upNextSession?.status !== 'completed'
      ? upNext.name
      : null

  const board = programFrom({
    now,
    state: programState,
    calendar: calendarData,
    notice: programNotice({ welcome, kept, next, upNextName }),
    unlockedPhases: calendar.unlockedPhases,
    weeksPerPhase,
  })
  const currentWeek = board.season.currentWeek
  const scrubbedWeek = scrubbed && scrubbed.from === currentWeek ? scrubbed.week : null
  const week = weekScheduleFrom({
    calendar: calendarData,
    anchor: weekAnchor,
    today: now,
    weeksPerPhase,
    moving: !!moving,
    phaseWeek: openedPhaseWeek,
  })
  const month = monthScheduleFrom({
    calendar: calendarData,
    anchor: monthAnchor,
    today: now,
    phase: programState.phase,
    selectedDate: selectedMonthDate,
    moving: monthMoving,
  })

  // A plan week, the athlete's own included, opens on the calendar week of
  // its first session not done yet (its first session when all are done):
  // a plan week that straddles two calendar weeks opens where its next
  // session is, and an athlete behind the calendar sees the week they are
  // on, not today's. A week with nothing on the calendar yet opens as many
  // weeks from now as it is from the athlete's own. The Week view is
  // labelled with the plan week it was opened for.
  const openPlanWeek = (planWeek: number) => {
    const { offset, phaseWeek } = planWeekSchedule({
      season: board.season,
      planWeek,
      calendar: calendarData,
      weeksPerPhase,
      today: now,
    })
    setMoving(null)
    setWeekOffset(offset)
    setOpenedPhaseWeek(phaseWeek)
    setView('week')
  }
  const moveTo = async (
    slot: { phase: Phase; week: number; day: number },
    targetDateISO: string
  ) => {
    setIsMoving(true)
    try {
      await moveWorkoutToDate({
        sourcePhase: slot.phase,
        sourceWeek: slot.week,
        sourceDay: slot.day,
        targetDateISO,
      })
      return true
    } catch (error) {
      console.warn('Failed to move workout:', error)
      return false
    } finally {
      setIsMoving(false)
    }
  }
  // Month to Week opens on the selected workout's week (or the shown month's
  // first week when nothing is selected), not on whichever week was last open.
  // A workout picked up on the month stays picked up there, so a week whose
  // free days fall in the next or previous month still takes the move.
  const openWeekFromMonth = () => {
    const anchor =
      month.selectedDate != null
        ? new Date(monthAnchor.getFullYear(), monthAnchor.getMonth(), month.selectedDate)
        : monthOffset !== 0
          ? monthAnchor
          : null
    if (!anchor) {
      setMoving(null)
      return
    }
    setWeekOffset(calendarWeekOffset(now, anchor))
    setOpenedPhaseWeek(null)
    const slot = month.moving ? month.selected?.slot : undefined
    const pickedUp = slot
      ? weekScheduleFrom({ calendar: calendarData, anchor, today: now, weeksPerPhase }).days.find(
          (day): day is Extract<ScheduleDay, { kind: 'session' }> =>
            day.kind === 'session' &&
            day.canMove !== false &&
            day.slot?.phase === slot.phase &&
            day.slot.week === slot.week &&
            day.slot.day === slot.day
        )
      : undefined
    setMoving(pickedUp ?? null)
  }
  const openTemplate = (templateId: string | undefined) => {
    // Back from the workout returns here (see workoutOriginTab), on the same week
    if (!templateId) return
    openWorkoutFromProgram()
    router.push(`/(athlete)/workout/${templateId}?from=program`)
  }

  return {
    status: 'ready',
    sport: resolveSportSlug(programState.sportName),
    view,
    board,
    shownWeek: scrubbedWeek ?? currentWeek,
    week,
    month,
    actions: {
      onOpenWeekSchedule: openPlanWeek,
      onOpenSession: openTemplate,
      onShowWeek: (planWeek) =>
        setScrubbed(planWeek === currentWeek ? null : { week: planWeek, from: currentWeek }),
      onBack: () => {
        setMoving(null)
        setMonthMoving(false)
        setView('board')
      },
      onChangeView: (to) => {
        if (to === 'week' && view === 'month') openWeekFromMonth()
        else setMoving(null)
        setMonthMoving(false)
        setView(to)
      },
      onPreviousWeek: () => {
        setMoving(null)
        setOpenedPhaseWeek(null)
        setWeekOffset((w) => w - 1)
      },
      onNextWeek: () => {
        setMoving(null)
        setOpenedPhaseWeek(null)
        setWeekOffset((w) => w + 1)
      },
      onPreviousMonth: () => {
        setSelectedMonthDate(null)
        setMonthMoving(false)
        setMonthOffset((m) => m - 1)
      },
      onNextMonth: () => {
        setSelectedMonthDate(null)
        setMonthMoving(false)
        setMonthOffset((m) => m + 1)
      },
      onSelectMonthDate: (date) => {
        setMonthMoving(false)
        setSelectedMonthDate(date)
      },
      onMoveWorkout: (day) => {
        // A locked or done session can't be picked up (the Week view shows no Move for it)
        if (day.kind === 'session' && day.slot && day.canMove !== false) setMoving(day)
      },
      onCancelMove: () => setMoving(null),
      onDropOnDay: async (day) => {
        const source = moving?.slot
        if (!source || day.kind !== 'drop' || !day.dateISO || isMoving) return
        await moveTo(source, day.dateISO)
        setMoving(null)
      },
      onOpenWorkout: (day) => openTemplate(day.kind === 'session' ? day.templateId : undefined),
      onOpenMonthWorkout: () => openTemplate(month.selected?.templateId),
      // The selected workout is picked up on the month itself; the free dates
      // from today on become the places it can go.
      onReschedule: () => {
        if (month.selected?.canMove) setMonthMoving(true)
      },
      onCancelMonthMove: () => setMonthMoving(false),
      onDropOnMonthDate: async (date) => {
        const slot = month.selected?.slot
        const target = month.dropDates?.[date]
        if (!monthMoving || !slot || !target || isMoving) return
        const moved = await moveTo(slot, target)
        setMonthMoving(false)
        if (moved) setSelectedMonthDate(date)
      },
      onSelectTab: (tab) => {
        if (tab === 'program') {
          setMoving(null)
          setMonthMoving(false)
          setScrubbed(null)
          setView('board')
          return
        }
        router.navigate(ATHLETE_TAB_ROUTES[tab] as never)
      },
    },
  }
}
