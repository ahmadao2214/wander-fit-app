import { useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { useRouter } from 'expo-router'
import { api } from '../convex/_generated/api'
import { useAuth } from './useAuth'
import { useCurrentDate } from './useCurrentDate'
import { ATHLETE_TAB_ROUTES, type AthleteTabId } from '../lib/athleteTabs'
import { resolveSportSlug, type SportSlug } from '../lib/sportTokens'
import {
  monthScheduleFrom,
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
  onViewWeekSchedule: () => void
  onOpenCurrentWeek: () => void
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
  const [monthOffset, setMonthOffset] = useState(0)
  const [selectedMonthDate, setSelectedMonthDate] = useState<number | null>(null)
  const [moving, setMoving] = useState<Extract<ScheduleDay, { kind: 'session' }> | null>(null)
  const [isMoving, setIsMoving] = useState(false)

  const signedIn = user ? {} : 'skip'
  const programState = useQuery(api.userPrograms.getCurrentProgramState, signedIn)
  const calendar = useQuery(api.workoutCalendar.getFullProgramCalendar, signedIn)
  // Only the welcome visit names the next workout.
  const upNext = useQuery(api.scheduleOverrides.getTodayWorkout, user && welcome && !kept ? {} : 'skip')
  const upNextSession = useQuery(
    api.gppWorkoutSessions.getSessionForTemplate,
    upNext ? { templateId: upNext._id } : 'skip',
  )
  const moveWorkoutToDate = useMutation(api.workoutCalendar.moveWorkoutToDate)

  if (authLoading) return { status: 'loading' }
  if (!user) return { status: 'signed-out' }
  if (programState === undefined || calendar === undefined) return { status: 'loading' }
  if (!programState || !calendar) return { status: 'no-program' }

  const calendarData = calendar.calendarData
  const weeksPerPhase = calendar.weeksPerPhase ?? programState.weeksPerPhase ?? 4
  const weekAnchor = new Date(now.getFullYear(), now.getMonth(), now.getDate() + weekOffset * 7)
  const monthAnchor = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1)
  const upNextName = upNext && upNextSession !== undefined && upNextSession?.status !== 'completed' ? upNext.name : null

  const board = programFrom({
    now,
    state: programState,
    calendar: calendarData,
    trainingDaysPerWeek: calendar.trainingDays.length,
    notice: programNotice({ welcome, kept, next, upNextName }),
  })
  const week = weekScheduleFrom({ calendar: calendarData, anchor: weekAnchor, today: now, weeksPerPhase, moving: !!moving })
  const month = monthScheduleFrom({
    calendar: calendarData,
    anchor: monthAnchor,
    today: now,
    phase: programState.phase,
    selectedDate: selectedMonthDate,
  })

  const openWeek = () => {
    setWeekOffset(0)
    setView('week')
  }
  const openTemplate = (templateId: string | undefined) => {
    if (templateId) router.push(`/(athlete)/workout/${templateId}`)
  }

  return {
    status: 'ready',
    sport: resolveSportSlug(programState.sportName),
    view,
    board,
    week,
    month,
    actions: {
      onViewWeekSchedule: openWeek,
      onOpenCurrentWeek: openWeek,
      onBack: () => {
        setMoving(null)
        setView('board')
      },
      onChangeView: (to) => {
        setMoving(null)
        setView(to)
      },
      onPreviousWeek: () => {
        setMoving(null)
        setWeekOffset((w) => w - 1)
      },
      onNextWeek: () => {
        setMoving(null)
        setWeekOffset((w) => w + 1)
      },
      onPreviousMonth: () => {
        setSelectedMonthDate(null)
        setMonthOffset((m) => m - 1)
      },
      onNextMonth: () => {
        setSelectedMonthDate(null)
        setMonthOffset((m) => m + 1)
      },
      onSelectMonthDate: (date) => setSelectedMonthDate(date),
      onMoveWorkout: (day) => {
        if (day.kind === 'session' && day.slot) setMoving(day)
      },
      onCancelMove: () => setMoving(null),
      onDropOnDay: async (day) => {
        const source = moving?.slot
        if (!source || day.kind !== 'drop' || !day.dateISO || isMoving) return
        setIsMoving(true)
        try {
          await moveWorkoutToDate({
            sourcePhase: source.phase,
            sourceWeek: source.week,
            sourceDay: source.day,
            targetDateISO: day.dateISO,
          })
        } catch (error) {
          console.error('Failed to move workout:', error)
        } finally {
          setIsMoving(false)
          setMoving(null)
        }
      },
      onOpenWorkout: (day) => openTemplate(day.kind === 'session' ? day.templateId : undefined),
      onOpenMonthWorkout: () => openTemplate(month.selected?.templateId),
      onReschedule: openWeek,
      onSelectTab: (tab) => {
        if (tab === 'program') {
          setMoving(null)
          setView('board')
          return
        }
        router.navigate(ATHLETE_TAB_ROUTES[tab] as never)
      },
    },
  }
}
