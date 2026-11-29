import { useCallback, useMemo, useRef } from 'react'
import { useQuery } from 'convex/react'
import { useFocusEffect, useRouter, type Href } from 'expo-router'
import type {
  FirstRunAboutScreenProps,
  FirstRunDaysScreenProps,
  FirstRunRevealScreenProps,
  FirstRunSeasonScreenProps,
  FirstRunSportScreenProps,
} from '../components/screens/onboarding'
import { api } from '../convex/_generated/api'
import { isComplete } from '../lib/firstRun'
import type { FirstRunStep } from '../lib/firstRunDraft'
import { STEP_ROUTES } from '../lib/firstRunRoutes'
import {
  FIRST_RUN_SCHEME,
  draftSportSlug,
  firstUnanswered,
  seasonScreenState,
  shownSport,
  shownTrainingDays,
  sportIdForSlug,
} from '../lib/firstRunScreens'
import { selectionFeedback } from '../lib/haptics'
import type { SportSlug } from '../lib/sportTokens'
import { useFirstRunDraft } from './useFirstRunDraft'

/**
 * The First Run adapter: one hook per screen, each turning the draft and the
 * sports list into that screen's props. `ready` is false until both have
 * loaded, so a screen mounts once with the real answers (the season calendar
 * picks its month from them on mount).
 */
type Adapted<P> = { ready: false; props: null } | { ready: true; props: P }

const href = (route: string) => route as Href

/**
 * Records the step when its screen comes into focus, so a relaunch resumes
 * there. Only on focus: earlier screens stay mounted under the stack, and
 * reacting to every draft change made them fight over the step.
 */
export function useReachStep(step: FirstRunStep) {
  const { reach } = useFirstRunDraft()
  useFocusEffect(
    useCallback(() => {
      void reach(step)
    }, [reach, step])
  )
}

/** The draft, the sports list, and the sport the screens paint with. */
function useFirstRunBase() {
  const router = useRouter()
  const { draft, save } = useFirstRunDraft()
  const sports = useQuery(api.sports.list)
  const chosen = draftSportSlug(sports, draft?.answers.sportId)
  const sport = shownSport(chosen)
  const ready = draft !== null && sports !== undefined
  // Back without history (a relaunch that resumed mid-way) goes to the step before.
  const backTo = (route: string) => () => (router.canGoBack() ? router.back() : router.replace(href(route)))
  return { router, draft, save, sports, chosen, sport, ready, backTo }
}

export function useFirstRunSport(): Adapted<FirstRunSportScreenProps> {
  const { router, draft, save, sports, chosen, sport, ready, backTo } = useFirstRunBase()
  useReachStep('sport')
  if (!ready || !draft) return { ready: false, props: null }

  return {
    ready: true,
    props: {
      sport,
      scheme: FIRST_RUN_SCHEME,
      onSelectSport: (slug: SportSlug) => {
        const id = sportIdForSlug(sports, slug)
        // A sport this deployment hasn't seeded can't be saved; the tap does nothing.
        if (!id) return
        selectionFeedback()
        void save({ sportId: id })
      },
      onContinue: async () => {
        // Nothing tapped yet: keep the sport shown as picked.
        if (!chosen) {
          const id = sportIdForSlug(sports, sport)
          if (!id) return
          await save({ sportId: id })
        }
        router.push(href(STEP_ROUTES.season))
      },
      onBack: backTo(STEP_ROUTES.promise),
    },
  }
}

export function useFirstRunSeason(): Adapted<FirstRunSeasonScreenProps> {
  const { router, draft, save, sport, ready, backTo } = useFirstRunBase()
  useReachStep('season')
  const now = useMemo(() => new Date(), [])
  // The date before No set season, so a tap on the calendar row brings it back.
  const lastPicked = useRef<string | null>(null)
  const stored = draft?.answers.seasonStart
  if (typeof stored === 'string') lastPicked.current = stored
  if (!ready || !draft) return { ready: false, props: null }

  const { seasonStart, defaultDate } = seasonScreenState(stored, now, lastPicked.current)
  return {
    ready: true,
    props: {
      sport,
      scheme: FIRST_RUN_SCHEME,
      seasonStart,
      defaultDate,
      onChangeSeasonStart: (next: string | null) => {
        selectionFeedback()
        void save({ seasonStart: next })
      },
      onContinue: async () => {
        // Stores the default date too, if the athlete kept it.
        await save({ seasonStart })
        router.push(href(STEP_ROUTES.days))
      },
      onBack: backTo(STEP_ROUTES.sport),
    },
  }
}

export function useFirstRunDays(): Adapted<FirstRunDaysScreenProps> {
  const { router, draft, save, sport, ready, backTo } = useFirstRunBase()
  useReachStep('days')
  if (!ready || !draft) return { ready: false, props: null }

  const trainingDays = shownTrainingDays(draft.answers.trainingDays)
  return {
    ready: true,
    props: {
      sport,
      scheme: FIRST_RUN_SCHEME,
      trainingDays,
      onChangeTrainingDays: (next: number[]) => {
        selectionFeedback()
        void save({ trainingDays: shownTrainingDays(next) })
      },
      onContinue: async () => {
        // Stores the preselected days too, if the athlete kept them.
        await save({ trainingDays })
        router.push(href(STEP_ROUTES.about))
      },
      onBack: backTo(STEP_ROUTES.season),
    },
  }
}

export function useFirstRunAbout(): Adapted<FirstRunAboutScreenProps> {
  const { router, draft, save, sport, ready, backTo } = useFirstRunBase()
  useReachStep('about')
  if (!ready || !draft) return { ready: false, props: null }

  const { ageGroup, years } = draft.answers
  return {
    ready: true,
    props: {
      sport,
      scheme: FIRST_RUN_SCHEME,
      ageGroup,
      years,
      trainingDays: shownTrainingDays(draft.answers.trainingDays),
      onSelectAgeGroup: (next) => {
        selectionFeedback()
        void save({ ageGroup: next })
      },
      onSelectYears: (next) => {
        selectionFeedback()
        void save({ years: next })
      },
      onContinue: () => {
        if (!ageGroup || !years) return
        router.push(href(STEP_ROUTES.reveal))
      },
      onBack: backTo(STEP_ROUTES.days),
    },
  }
}

export type AdaptedReveal =
  | { state: 'loading' }
  | { state: 'redirect'; to: Href }
  | { state: 'ready'; props: Omit<FirstRunRevealScreenProps, 'onSavePlan'>; sport: SportSlug; now: Date }

/**
 * The reveal's props. An athlete who reaches it with a gap in the answers is
 * sent to the first unanswered step. The route owns the Save plan sheet.
 */
export function useFirstRunReveal(): AdaptedReveal {
  const { router, draft, sport, ready, backTo } = useFirstRunBase()
  useReachStep('reveal')
  const now = useMemo(() => new Date(), [])
  if (!draft) return { state: 'loading' }
  const answers = draft.answers
  if (!isComplete(answers)) return { state: 'redirect', to: href(firstUnanswered(answers)) }
  if (!ready) return { state: 'loading' }

  return {
    state: 'ready',
    sport,
    now,
    props: {
      sport,
      scheme: FIRST_RUN_SCHEME,
      trainingDays: shownTrainingDays(answers.trainingDays),
      seasonStart: answers.seasonStart,
      now,
      ageGroup: answers.ageGroup,
      years: answers.years,
      onBack: backTo(STEP_ROUTES.about),
      // Back to the first question; the answers stay, so each one can be changed.
      onAdjustAnswers: () => router.dismissTo(href(STEP_ROUTES.sport)),
    },
  }
}
