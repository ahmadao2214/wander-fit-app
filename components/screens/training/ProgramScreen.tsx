import React, { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Pressable } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import { Check, ChevronRight, Lock } from '@tamagui/lucide-icons'
import { XStack, YStack } from 'tamagui'
import { useReducedMotion } from '../../../hooks/useReducedMotion'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import {
  seasonWeekCard,
  type ScorebugData,
  type SeasonData,
  type SeasonSession,
  type SeasonWeekCard,
} from '../../../lib/trainingScreens'
import { SeasonSlider } from '../../board/SeasonSlider'
import {
  Body,
  Divider,
  MUTED_OPACITY,
  Overline,
  Scorebug,
  Supporting,
  SystemThemeProvider,
  TextAction,
  useSystemRoles,
  type SystemTabId,
} from '../../system'
import { ListCard, ROW_PRESS, TrainingScreen } from './TrainingParts'

export interface ProgramScreenProps {
  sport?: Sport | string
  scheme?: Scheme
  scorebug: ScorebugData
  /** Every week of the plan, for the slider and its card. */
  season: SeasonData
  /** The plan week the slider is on; the athlete's own when absent. */
  week?: number
  /** The slider (or "Back to this week") chose another week. */
  onShowWeek?: (week: number) => void
  /** A one-off line under the scorebug, such as the welcome visit's "Up next". */
  notice?: string | null
  /** "Week schedule": opens the shown week's schedule, by plan week. */
  onOpenWeekSchedule?: (week: number) => void
  /** A session row: opens its workout. */
  onOpenSession?: (templateId: string) => void
  onSelectTab?: (tab: SystemTabId) => void
  testID?: string
}

/** The lock glyph: words colour, never the marker. */
const LOCK_SIZE = 14
/** A session row's height: day and date on two lines. */
const SESSION_ROW_MIN = 64
/** Week contents cross-fade: the new one in, the old one out a little faster. */
const FADE_IN_MS = 150
const FADE_OUT_MS = 120
const FADE_EASE = Easing.bezier(0.23, 1, 0.32, 1)

/**
 * Two layers: the shown content in the flow, and for one fade the content it
 * replaced over it, fading out. Under Reduce Motion the content just swaps.
 * The leaving layer is hidden from touch and the screen reader. The frame is
 * as tall as the shown content and clips the leaving layer to it, so a
 * longer week fading out never spills past the shorter one coming in.
 */
function CrossFade({
  fadeKey,
  instant = false,
  children,
}: {
  fadeKey: string | number
  /** Swap with no fade: the change came from the keyboard or the screen reader. */
  instant?: boolean
  children: ReactNode
}) {
  const reduced = useReducedMotion()
  const [leaving, setLeaving] = useState<{ key: string | number; node: ReactNode } | null>(null)
  const shown = useRef({ key: fadeKey, node: children })
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const inOpacity = useSharedValue(1)
  const outOpacity = useSharedValue(0)
  const inStyle = useAnimatedStyle(() => ({ opacity: inOpacity.value }))
  const outStyle = useAnimatedStyle(() => ({ opacity: outOpacity.value }))

  // Before paint: a new key starts the fade with the content it replaces.
  useLayoutEffect(() => {
    const previous = shown.current
    shown.current = { key: fadeKey, node: children }
    if (previous.key === fadeKey) return
    if (instant || reduced !== false) {
      if (timer.current) clearTimeout(timer.current)
      setLeaving(null)
      inOpacity.value = 1
      return
    }
    setLeaving(previous)
    inOpacity.value = 0
    inOpacity.value = withTiming(1, { duration: FADE_IN_MS, easing: FADE_EASE })
    outOpacity.value = 1
    outOpacity.value = withTiming(0, { duration: FADE_OUT_MS, easing: FADE_EASE })
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setLeaving(null), FADE_IN_MS + 10)
  })
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    []
  )

  return (
    <YStack position="relative" overflow={leaving ? 'hidden' : 'visible'} testID="cross-fade">
      <Animated.View style={inStyle}>{children}</Animated.View>
      {leaving ? (
        <Animated.View
          pointerEvents="none"
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          testID="cross-fade-leaving"
          style={[{ position: 'absolute', top: 0, left: 0, right: 0 }, outStyle]}
        >
          {leaving.node}
        </Animated.View>
      ) : null}
    </YStack>
  )
}

/** One session: day and date, the name, minutes and exercises, Done or Today. Opens its workout. */
function SessionRow({
  session,
  muted,
  onOpen,
  testID,
}: {
  session: SeasonSession
  muted: boolean
  onOpen?: (templateId: string) => void
  testID: string
}) {
  const roles = useSystemRoles()
  const word = session.status === 'done' ? 'Done' : session.status === 'today' ? 'Today' : null
  const textOpacity = muted ? MUTED_OPACITY : 1
  const spoken = [session.dateLabel, session.name, session.meta, word, muted ? 'locked' : null]
    .filter(Boolean)
    .join(', ')
  return (
    <Pressable
      testID={testID}
      onPress={onOpen ? () => onOpen(session.templateId) : undefined}
      disabled={!onOpen}
      accessibilityRole="button"
      accessibilityLabel={`${spoken}. Open workout.`}
      style={({ pressed }) => ({
        ...ROW_PRESS,
        minHeight: SESSION_ROW_MIN,
        justifyContent: 'center',
        opacity: pressed ? MUTED_OPACITY : 1,
      })}
    >
      <XStack px="$4" py="$3" gap="$3" items="center" pointerEvents="none">
        <YStack width={36} items="flex-start" aria-hidden opacity={textOpacity}>
          <Overline opacity={1}>{session.day}</Overline>
          <Body numeric fontWeight="700">
            {String(session.date)}
          </Body>
        </YStack>
        <YStack flex={1} gap="$0.5">
          <Body
            fontWeight={session.status === 'today' ? '700' : '500'}
            numberOfLines={2}
            opacity={textOpacity}
          >
            {session.name}
          </Body>
          <Supporting numeric>{word ? `${session.meta} · ${word}` : session.meta}</Supporting>
        </YStack>
        <YStack aria-hidden width={18} items="center" opacity={textOpacity}>
          {session.status === 'done' ? (
            <Check size={16} color={roles.words} />
          ) : (
            <ChevronRight size={18} color={roles.words} />
          )}
        </YStack>
      </XStack>
    </Pressable>
  )
}

/** The card's title: "THIS WEEK · NOV 29 – DEC 5", the lock glyph after it on a locked week. */
function WeekTitle({ card, testID }: { card: SeasonWeekCard; testID: string }) {
  const roles = useSystemRoles()
  return (
    <XStack
      items="center"
      gap="$1.5"
      minH={44}
      accessible
      accessibilityRole="header"
      accessibilityLabel={card.locked ? `${card.title}, locked` : card.title}
      testID={`${testID}-week-title`}
    >
      <Overline numeric shrink={1}>
        {card.title}
      </Overline>
      {card.locked ? (
        <YStack aria-hidden shrink={0}>
          <Lock size={LOCK_SIZE} color={roles.words} testID={`${testID}-week-lock`} />
        </YStack>
      ) : null}
    </XStack>
  )
}

/** The week's sessions, then what the week needs said: when it unlocks, or how to get home. */
function WeekBody({
  card,
  sport,
  scheme,
  onOpenSession,
  onBackToThisWeek,
  testID,
}: {
  card: SeasonWeekCard
  sport: Sport | string
  scheme: Scheme
  onOpenSession?: (templateId: string) => void
  onBackToThisWeek?: () => void
  testID: string
}) {
  return (
    <YStack gap="$2">
      {card.sessions.length > 0 ? (
        <ListCard surface="board" testID={`${testID}-sessions`}>
          {card.sessions.map((session, index) => (
            <YStack key={session.key}>
              {index > 0 ? <Divider sport={sport} scheme={scheme} inset={16} /> : null}
              <SessionRow
                session={session}
                muted={card.locked}
                onOpen={onOpenSession}
                testID={`${testID}-session-${session.key}`}
              />
            </YStack>
          ))}
        </ListCard>
      ) : (
        <Supporting testID={`${testID}-week-empty`}>Nothing planned this week yet.</Supporting>
      )}
      {/* Below the card, so changing weeks never moves the rows. */}
      {card.lockNote ? (
        <Supporting testID={`${testID}-week-locked`}>{card.lockNote}</Supporting>
      ) : null}
      {!card.thisWeek && onBackToThisWeek ? (
        <TextAction
          label="Back to this week"
          onPress={onBackToThisWeek}
          sport={sport}
          scheme={scheme}
          testID={`${testID}-this-week`}
        />
      ) : null}
    </YStack>
  )
}

function ProgramInner({
  sport,
  scheme,
  scorebug,
  season,
  week: controlledWeek,
  onShowWeek,
  notice,
  onOpenWeekSchedule,
  onOpenSession,
  onSelectTab,
  testID,
}: Required<Pick<ProgramScreenProps, 'sport' | 'scheme' | 'testID'>> &
  Omit<ProgramScreenProps, 'sport' | 'scheme' | 'testID'>) {
  // Uncontrolled when the route doesn't keep the week (stories, tests).
  const [ownWeek, setOwnWeek] = useState(season.currentWeek)
  // Keyboard and screen-reader steps swap the card with no fade.
  const [stepped, setStepped] = useState(false)
  const week = controlledWeek ?? ownWeek
  const showWeek = (next: number, via: 'gesture' | 'step' = 'gesture') => {
    setStepped(via === 'step')
    if (controlledWeek === undefined) setOwnWeek(next)
    onShowWeek?.(next)
  }
  const card = seasonWeekCard(season, week)

  return (
    <TrainingScreen
      sport={sport}
      scheme={scheme}
      ground="board"
      activeTab="program"
      onSelectTab={(tab) => {
        // The Program tab brings the slider home.
        if (tab === 'program') showWeek(season.currentWeek)
        onSelectTab?.(tab)
      }}
      testID={testID}
    >
      {/* No screen title: the tab bar already says Program. The Phase cell is plain. */}
      <YStack gap="$3">
        <Scorebug
          sport={sport}
          scheme={scheme}
          week={scorebug.week}
          phase={scorebug.phase}
          phaseStep={scorebug.phaseStep}
          phaseOf={scorebug.phaseOf}
          surface="board"
          testID={`${testID}-scorebug`}
        />
        {notice ? <Supporting testID={`${testID}-notice`}>{notice}</Supporting> : null}
      </YStack>

      <SeasonSlider
        sport={sport}
        scheme={scheme}
        phases={season.phases}
        currentWeek={season.currentWeek}
        week={card.week}
        onWeek={showWeek}
        spokenValue={card.spoken}
        testID={`${testID}-season`}
      />

      <YStack gap="$1" testID={`${testID}-week`}>
        <XStack items="center" justify="space-between" gap="$3">
          <YStack flex={1}>
            <CrossFade fadeKey={card.week} instant={stepped}>
              <WeekTitle card={card} testID={testID} />
            </CrossFade>
          </YStack>
          <TextAction
            label="Week schedule"
            onPress={onOpenWeekSchedule ? () => onOpenWeekSchedule(card.week) : undefined}
            sport={sport}
            scheme={scheme}
            testID={`${testID}-view-week`}
          />
        </XStack>
        <CrossFade fadeKey={card.week} instant={stepped}>
          <WeekBody
            card={card}
            sport={sport}
            scheme={scheme}
            onOpenSession={onOpenSession}
            onBackToThisWeek={() => showWeek(season.currentWeek)}
            testID={testID}
          />
        </CrossFade>
      </YStack>
    </TrainingScreen>
  )
}

/**
 * Program. The scorebug, the season as a slider that steps week by week, and
 * one week card that follows it: the athlete's own week to start, any other
 * week once scrubbed (its sessions, muted and locked until its check-in).
 */
export function ProgramScreen({
  sport = DEFAULT_SPORT,
  scheme = 'chalkboard',
  testID = 'program',
  ...rest
}: ProgramScreenProps) {
  return (
    <SystemThemeProvider sport={sport} scheme={scheme}>
      <ProgramInner sport={sport} scheme={scheme} testID={testID} {...rest} />
    </SystemThemeProvider>
  )
}
