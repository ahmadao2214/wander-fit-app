import { useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { useRouter } from 'expo-router'
import { api } from '../convex/_generated/api'
import { useAuth } from './useAuth'
import { useCurrentDate } from './useCurrentDate'
import { ATHLETE_TAB_ROUTES, type AthleteTabId } from '../lib/athleteTabs'
import { resolveSportSlug, type SportSlug } from '../lib/sportTokens'
import { todayFrom, todayPausedFrom, type TodayData, type TodayPausedData } from '../lib/trainingScreens'

export interface TodayActions {
  onStartWorkout: () => void
  onOpenWorkout: () => void
  onOpenProgram: () => void
  onOpenUpNext: () => void
  onOpenCheckIn: () => void
  onGetStarted: () => void
  onSelectTab: (tab: AthleteTabId) => void
}

export interface TodayPausedActions {
  onResumeWorkout: () => void
  onDiscardWorkout: () => void
  onConfirmDiscard: () => void
  onKeepWorkout: () => void
  onOpenProgram: () => void
  onSelectTab: (tab: AthleteTabId) => void
}

export type TodayScreenModel =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'today'; sport: SportSlug; data: TodayData; actions: TodayActions }
  | {
      status: 'paused'
      sport: SportSlug
      data: TodayPausedData
      busy: boolean
      confirmingDiscard: boolean
      actions: TodayPausedActions
    }

/**
 * Today's props from the queries the Today route has always made: the program
 * state, today's workout and its session, a paused session, the check-in, and
 * the program calendar for Up next. A paused session comes first, whichever
 * day it is from.
 */
export function useTodayScreen(): TodayScreenModel {
  const { user, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const now = useCurrentDate()
  const [confirmingDiscard, setConfirmingDiscard] = useState(false)
  const [discarding, setDiscarding] = useState(false)

  const signedIn = user ? {} : 'skip'
  const programState = useQuery(api.userPrograms.getCurrentProgramState, signedIn)
  const todayWorkout = useQuery(api.scheduleOverrides.getTodayWorkout, signedIn)
  const reassessment = useQuery(api.userPrograms.getReassessmentStatus, signedIn)
  const activeSession = useQuery(api.gppWorkoutSessions.getCurrentSession, signedIn)
  const calendar = useQuery(api.workoutCalendar.getFullProgramCalendar, signedIn)
  const scaledTodayWorkout = useQuery(
    api.programTemplates.getWorkoutWithScaling,
    todayWorkout ? { templateId: todayWorkout._id } : 'skip',
  )
  const todaySession = useQuery(
    api.gppWorkoutSessions.getSessionForTemplate,
    todayWorkout ? { templateId: todayWorkout._id } : 'skip',
  )
  const abandonSession = useMutation(api.gppWorkoutSessions.abandonSession)

  if (authLoading) return { status: 'loading' }
  if (!user) return { status: 'signed-out' }
  if (programState === undefined || activeSession === undefined || todayWorkout === undefined) {
    return { status: 'loading' }
  }

  const resolvedTodayWorkout = scaledTodayWorkout ?? todayWorkout
  const sport = resolveSportSlug(programState?.sportName)
  const onSelectTab = (tab: AthleteTabId) => router.navigate(ATHLETE_TAB_ROUTES[tab] as never)
  const onOpenProgram = () => router.push('/(athlete)/program')

  if (programState && activeSession) {
    const session = activeSession
    return {
      status: 'paused',
      sport,
      data: todayPausedFrom({ now, state: programState, session, workout: resolvedTodayWorkout }),
      busy: discarding,
      confirmingDiscard,
      actions: {
        onResumeWorkout: () =>
          router.push({ pathname: '/(athlete)/workout/execute/[id]', params: { id: session._id } }),
        onDiscardWorkout: () => setConfirmingDiscard(true),
        onKeepWorkout: () => setConfirmingDiscard(false),
        onConfirmDiscard: async () => {
          setDiscarding(true)
          try {
            await abandonSession({ sessionId: session._id })
            setConfirmingDiscard(false)
          } catch (error) {
            console.error('Failed to discard workout:', error)
          } finally {
            setDiscarding(false)
          }
        },
        onOpenProgram,
        onSelectTab,
      },
    }
  }

  const data = todayFrom({
    now,
    state: programState,
    workout: resolvedTodayWorkout,
    todaySession,
    calendar: calendar?.calendarData,
    checkInPhase: reassessment?.reassessmentPending ? reassessment.pendingForPhase : null,
  })
  const openWorkout = () => {
    if (todayWorkout) router.push(`/(athlete)/workout/${todayWorkout._id}`)
  }

  return {
    status: 'today',
    sport,
    data,
    actions: {
      onStartWorkout: openWorkout,
      onOpenWorkout: openWorkout,
      onOpenProgram,
      onOpenUpNext: () => {
        if (data.upNext?.templateId) router.push(`/(athlete)/workout/${data.upNext.templateId}`)
      },
      onOpenCheckIn: () => router.push('/(reassessment)/celebration' as never),
      onGetStarted: () => router.replace('/'),
      onSelectTab,
    },
  }
}
