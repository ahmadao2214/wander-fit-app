import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  PanResponder,
  Platform,
  Pressable,
  View as RNView,
  type AccessibilityActionEvent,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native'
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import Svg, { G, Path, Rect, Text as SvgText } from 'react-native-svg'
import * as Haptics from 'expo-haptics'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { boardLettering } from '../../lib/sportBoards'
import { RADIUS_ROLES } from '../../lib/spaceScale'
import {
  MUTED_ALPHA,
  phaseMarker,
  resolveSportSlug,
  sportTheme,
  type Scheme,
  type Sport,
} from '../../lib/sportTokens'
import type { SeasonPhase } from '../../lib/trainingScreens'

/** The ruler's height in points: well above the 44pt touch minimum, so it needs no hit slop. */
export const SEASON_STRIP_HEIGHT = 88
const PAD_X = 16
/** Phase words along the top, the rail with its ticks, the week numbers under it. */
const LABEL_Y = 16
const LABEL_SIZE = 12
const RAIL_Y = 60
const NUMBER_Y = 82
const NUMBER_SIZE = 11
/** The upright wall between two phases. */
const WALL = 12
const TICK = 11
const TICK_PHASE_START = 17
/** The week the ruler is on: a tall tally mark with the coach's second pass over it. */
const TALLY = 25
/** Double Pass: the second stroke traced over the landed week. */
export const DOUBLE_PASS_MS = 210
/** The drag trail wipes away from its tail this fast. */
export const TRAIL_MS = 270
/** The athlete's own week: a small solid dot under its tick. */
const HERE_R = 2.6
/** The caret over the ruler's week. */
const CARET = 7
/** Locked phases: the words at these opacities, never a phase ink (DESIGN.md). */
const LOCKED_RAIL = { active: 0.44, rest: 0.28 } as const
const LOCKED_TEXT = { active: MUTED_ALPHA, rest: 0.42 } as const
const LOCKED_TRAIL = 0.52
const HATCH_GAP = 6.5
/** How far a finger moves sideways before the strip takes the drag from the scroll. */
const DRAG_SLOP = 8
/** The snap after a release or a tap: critically damped, no bounce. */
const SNAP = { duration: 220, dampingRatio: 1 } as const

/** Where things sit on the strip at a given width. */
export function seasonStripGeometry(phases: readonly SeasonPhase[], width: number) {
  const firstWeek = phases[0]?.from ?? 1
  const lastWeek = phases[phases.length - 1]?.to ?? firstWeek
  const totalWeeks = Math.max(1, lastWeek - firstWeek + 1)
  const x0 = PAD_X
  const x1 = Math.max(x0 + 1, width - PAD_X)
  const xAt = (weeksIn: number) => x0 + ((x1 - x0) * weeksIn) / totalWeeks
  /** The centre of a week's span: where its tick and the caret sit. */
  const weekX = (week: number) => xAt(week - firstWeek + 0.5)
  /** The week whose span holds x, clamped to the season. */
  const weekAt = (x: number) => {
    const raw = Math.floor(((x - x0) / (x1 - x0)) * totalWeeks)
    return firstWeek + Math.max(0, Math.min(totalWeeks - 1, raw))
  }
  return { x0, x1, xAt, weekX, weekAt, firstWeek, lastWeek, totalWeeks }
}

/** One light selection tick per week crossed. Native only; the web has no haptics. */
function tick() {
  if (Platform.OS === 'web') return
  Haptics.selectionAsync().catch(() => {})
}

/** The inks the ruler draws with, for one sport and scheme. */
export function rulerInks(sport: Sport | string, scheme: Scheme) {
  const slug = resolveSportSlug(sport)
  const theme = sportTheme(slug, scheme)
  return {
    board: theme.boardSurface.hex,
    words: scheme === 'chalkboard' ? theme.chalk.hex : theme.ink.hex,
    phase: (phase: SeasonPhase['phase']) => phaseMarker(slug, scheme, phase).hex,
  }
}

/** A padlock, drawn only: the phase word beside it already says "locked" to the reader. */
function Padlock({
  x,
  y,
  color,
  opacity,
}: {
  x: number
  y: number
  color: string
  opacity: number
}) {
  return (
    <G opacity={opacity}>
      <Path
        d={`M${x + 1.6} ${y - 1}V${y - 3}a2.4 2.4 0 0 1 4.8 0V${y - 1}`}
        stroke={color}
        strokeWidth={1.3}
        fill="none"
      />
      <Rect x={x} y={y - 1} width={8} height={6} rx={1.2} fill={color} />
    </G>
  )
}

/**
 * The season as a ruler: Build, Train and Sharpen end to end, each phase a
 * bracket that joins its week ticks along one baseline, an upright wall
 * between phases. An unlocked phase is a solid bracket in its phase marker; a
 * locked one a hatched rail in the words, with a padlock by its word, and
 * every mark in it stays in the words. Static: it redraws only when the week
 * changes, so nothing runs at rest.
 */
function RulerArt({
  sport,
  scheme,
  phases,
  currentWeek,
  week,
  width,
}: {
  sport: Sport | string
  scheme: Scheme
  phases: readonly SeasonPhase[]
  currentWeek: number
  week: number
  width: number
}) {
  const ink = rulerInks(sport, scheme)
  const geo = seasonStripGeometry(phases, width)
  const active = phases.find((p) => week >= p.from && week <= p.to)?.phase

  return (
    <Svg width="100%" height={SEASON_STRIP_HEIGHT}>
      <Rect x={0} y={0} width={width} height={SEASON_STRIP_HEIGHT} fill={ink.board} />
      {phases.map((phase, index) => {
        const isActive = phase.phase === active
        const last = index === phases.length - 1
        const xL = index === 0 ? geo.xAt(0) : geo.xAt(phase.from - geo.firstWeek)
        const xR = geo.xAt(phase.to - geo.firstWeek + 1)
        const color = phase.locked ? ink.words : ink.phase(phase.phase)
        const railOpacity = phase.locked
          ? isActive
            ? LOCKED_RAIL.active
            : LOCKED_RAIL.rest
          : isActive
            ? 1
            : MUTED_ALPHA
        const labelOpacity = phase.locked
          ? isActive
            ? LOCKED_TEXT.active
            : LOCKED_TEXT.rest
          : isActive
            ? 1
            : MUTED_ALPHA
        const label = boardLettering(phase.word)
        const hatches = phase.locked
          ? Array.from(
              { length: Math.max(0, Math.floor((xR - xL - 9) / HATCH_GAP)) },
              (_, k) => xL + 5 + k * HATCH_GAP
            )
          : []
        return (
          <G key={phase.phase}>
            {/* The bracket: the rail, then the wall up into the next phase. */}
            <Path
              d={`M${xL} ${RAIL_Y}L${xR} ${RAIL_Y}${last ? '' : `L${xR} ${RAIL_Y - WALL}`}`}
              stroke={color}
              strokeOpacity={railOpacity}
              strokeWidth={!phase.locked && isActive ? 2.5 : 2}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            {hatches.map((hx) => (
              <Path
                key={hx}
                d={`M${hx - 2.1} ${RAIL_Y + 2.6}L${hx + 2.1} ${RAIL_Y - 2.6}`}
                stroke={ink.words}
                strokeOpacity={railOpacity * 0.9}
                strokeWidth={scheme === 'chalkboard' ? 1.25 : 1.15}
              />
            ))}
            <SvgText
              x={xL + 2}
              y={LABEL_Y}
              fontFamily="BarlowCondensedBold"
              fontSize={LABEL_SIZE}
              fontWeight="700"
              letterSpacing={1}
              fill={!phase.locked && isActive ? ink.phase(phase.phase) : ink.words}
              fillOpacity={labelOpacity}
            >
              {label}
            </SvgText>
            {phase.locked ? (
              <Padlock
                x={xL + 2 + label.length * 6.9 + 4}
                y={LABEL_Y - 4}
                color={ink.words}
                opacity={labelOpacity}
              />
            ) : null}
          </G>
        )
      })}
      {/* A tick and a number for every week. */}
      {Array.from({ length: geo.totalWeeks }, (_, k) => geo.firstWeek + k).map((w) => {
        const phase = phases.find((p) => w >= p.from && w <= p.to)
        const locked = phase?.locked ?? false
        const x = geo.weekX(w)
        const selected = w === week
        const here = w === currentWeek
        const h = phase && w === phase.from ? TICK_PHASE_START : TICK
        const pInk = phase ? ink.phase(phase.phase) : ink.words
        // The athlete's own week keeps its phase ink, unless that phase is locked.
        const tickInk = here && !locked ? pInk : ink.words
        const tickOpacity = here && !locked ? 1 : w < currentWeek ? 0.78 : locked ? 0.36 : 0.48
        const numberInk = !locked && (selected || here) ? pInk : ink.words
        const numberOpacity = locked
          ? selected
            ? LOCKED_TEXT.active
            : LOCKED_TEXT.rest
          : selected || here
            ? 1
            : MUTED_ALPHA
        return (
          <G key={w}>
            {selected ? null : (
              <Path
                d={`M${x} ${RAIL_Y}L${x} ${RAIL_Y - h}`}
                stroke={tickInk}
                strokeOpacity={tickOpacity}
                strokeWidth={2}
                strokeLinecap="round"
              />
            )}
            <SvgText
              x={x}
              y={NUMBER_Y}
              textAnchor="middle"
              fontFamily="PlusJakartaSans_600SemiBold"
              fontSize={selected ? NUMBER_SIZE + 2 : NUMBER_SIZE}
              fontWeight="600"
              fill={numberInk}
              fillOpacity={numberOpacity}
            >
              {String(w)}
            </SvgText>
          </G>
        )
      })}
    </Svg>
  )
}

const AnimatedPath = Animated.createAnimatedComponent(Path)

/**
 * The landed week's tally mark: the base tick stays grounded, and a brisk,
 * slightly angled second pass traces over it in 210ms: dry-brush chalk on a
 * chalkboard, a translucent chisel stroke on a whiteboard. It is the one mark
 * that carries the phase marker inside a locked phase.
 */
function DoublePass({
  x,
  color,
  scheme,
  animate,
  testID,
}: {
  x: number
  color: string
  scheme: Scheme
  animate: boolean
  testID: string
}) {
  const progress = useSharedValue(animate ? 0 : 1)
  useEffect(() => {
    if (!animate) {
      progress.set(1)
      return
    }
    progress.set(0)
    progress.set(
      withTiming(1, {
        duration: DOUBLE_PASS_MS,
        easing: Easing.out(Easing.cubic),
      })
    )
    // A new week remounts this mark (keyed by week), so it runs once per landing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const len = TALLY + 2
  const passProps = useAnimatedProps(() => ({
    strokeDashoffset: len * (1 - progress.get()),
  }))
  const chalk = scheme === 'chalkboard'
  return (
    <Svg
      width={24}
      height={TALLY + 6}
      style={{ position: 'absolute', left: x - 12, top: RAIL_Y - TALLY - 3 }}
      pointerEvents="none"
      testID={testID}
    >
      {/* The grounded base tick. */}
      <Path
        d={`M12 ${TALLY + 3}L12 3`}
        stroke={color}
        strokeOpacity={0.68}
        strokeWidth={2}
        strokeLinecap="round"
      />
      {/* The coach's second pass, bottom to top, leaning a little. */}
      <AnimatedPath
        d={`M11.1 ${TALLY + 2}Q12.3 ${TALLY / 2 + 3} 13.1 3`}
        stroke={color}
        strokeOpacity={chalk ? 0.95 : 0.88}
        strokeWidth={chalk ? 2.6 : 3.4}
        strokeLinecap={chalk ? 'round' : 'butt'}
        strokeDasharray={[len, len]}
        fill="none"
        animatedProps={passProps}
      />
    </Svg>
  )
}

/** react-native-web forwards onKeyDown to the DOM; the native typings don't list it. */
type WebKeyEvent = { key: string; preventDefault: () => void }

export interface SeasonSliderProps {
  sport: Sport | string
  scheme: Scheme
  phases: readonly SeasonPhase[]
  /** The athlete's own plan week: the filled dot. */
  currentWeek: number
  /** The plan week the thumb is on. */
  week: number
  /** `step` is a keyboard or assistive step: what follows it shouldn't animate either. */
  onWeek: (week: number, via: 'gesture' | 'step') => void
  /** Spoken value for the thumb's week: "Week 7, Sharpen, locked". */
  spokenValue: string
  testID: string
}

/**
 * The season as a ruler you scrub. Drag along it (or tap a week) and the
 * caret rides the finger, a short trail wiping up behind it, and each week it
 * lands on traces its Double Pass tally mark; the small dot stays under the
 * athlete's own week. A release snaps to the week, critically damped.
 *
 * Gesture: a sideways drag only. The strip claims the touch (capture phase)
 * once the finger has moved DRAG_SLOP sideways and more sideways than up or
 * down; before that the touch belongs to the tap target inside it, which
 * gives way to the screen's scroll, so a vertical swipe that starts on the
 * strip still scrolls. A tap jumps to the week under the finger.
 *
 * Adjustable for VoiceOver and TalkBack (swipe up or down steps a week) and
 * the arrow keys on the web; the drawing is hidden from them. Keyboard and
 * assistive steps, and Reduce Motion, jump with no motion. Every motion is
 * under 300ms, and nothing runs at rest.
 */
export function SeasonSlider({
  sport,
  scheme,
  phases,
  currentWeek,
  week,
  onWeek,
  spokenValue,
  testID,
}: SeasonSliderProps) {
  const [width, setWidth] = useState(370)
  const ink = rulerInks(sport, scheme)
  const reduced = useReducedMotion()
  // Unknown (native, first tick) counts as reduced: never start moving before we know.
  const still = reduced !== false
  const geo = seasonStripGeometry(phases, width)
  const weekPhase = phases.find((p) => week >= p.from && week <= p.to)
  const weekLocked = weekPhase?.locked ?? false
  // The landed week's tally carries its phase ink even in a locked phase: the one spark there.
  const tallyInk = weekPhase ? ink.phase(weekPhase.phase) : ink.words
  // Caret and trail: the phase ink when unlocked, the words when locked.
  const caretInk = weekLocked ? ink.words : tallyInk

  const thumbX = useSharedValue(geo.weekX(week))
  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: thumbX.get() - CARET }],
  }))
  // The drag trail: from its tail to the finger, the tail catching up in 270ms.
  const trailHead = useSharedValue(geo.weekX(week))
  const trailTail = useSharedValue(geo.weekX(week))
  const trailStyle = useAnimatedStyle(() => {
    const a = Math.min(trailHead.get(), trailTail.get())
    const b = Math.max(trailHead.get(), trailTail.get())
    return { transform: [{ translateX: a }], width: b - a }
  })

  // The responder is built once; it reads the latest values through this ref.
  const live = useRef({
    geo,
    week,
    onWeek,
    still,
    startX: 0,
    dragging: false,
    instant: false,
  })
  live.current = { ...live.current, geo, week, onWeek, still }
  // Whether the week's last change should trace its Double Pass (not for keyboard or reader steps).
  const [passAnimates, setPassAnimates] = useState(false)

  const snapTo = (x: number, animate: boolean) => {
    thumbX.set(animate && !live.current.still ? withSpring(x, SNAP) : x)
  }

  /** Moves the chosen week, with one tick when it changes. */
  const select = (next: number, via: 'gesture' | 'step' = 'gesture') => {
    const { geo: g, week: was } = live.current
    const clamped = Math.max(g.firstWeek, Math.min(g.lastWeek, next))
    if (clamped !== was) {
      live.current.week = clamped
      tick()
      setPassAnimates(via === 'gesture' && !live.current.still)
      live.current.onWeek(clamped, via)
    }
    return clamped
  }

  // A week chosen from outside ("Back to this week") or a new width moves the thumb.
  useEffect(() => {
    if (live.current.dragging) return
    const instant = live.current.instant
    live.current.instant = false
    // From outside ("Back to this week", the card's swipe): pass when it moved, if motion is on.
    if (week !== live.current.week) setPassAnimates(!instant && !still)
    live.current.week = week
    snapTo(geo.weekX(week), !instant)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [week, width])

  const responder = useMemo(
    () =>
      PanResponder.create({
        // Taps belong to the Pressable inside; the strip takes only sideways drags.
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponderCapture: (_, g) =>
          Math.abs(g.dx) > DRAG_SLOP && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderGrant: (e: GestureResponderEvent, g) => {
          // Where the finger went down, on the strip.
          live.current.startX = e.nativeEvent.locationX - g.dx
          live.current.dragging = true
          trailHead.set(live.current.startX)
          trailTail.set(live.current.startX)
        },
        onPanResponderMove: (_, g) => {
          const { geo: gm } = live.current
          const x = Math.max(
            gm.weekX(gm.firstWeek),
            Math.min(gm.weekX(gm.lastWeek), live.current.startX + g.dx)
          )
          thumbX.set(x) // 1:1 with the finger
          trailHead.set(x)
          // The tail wipes up behind the finger: gone 270ms after the finger stops.
          trailTail.set(live.current.still ? x : withTiming(x, { duration: TRAIL_MS }))
          select(gm.weekAt(x))
        },
        // Once the drag is the strip's, the scroll can't take it back.
        onPanResponderTerminationRequest: () => false,
        onPanResponderRelease: () => endDrag(),
        onPanResponderTerminate: () => endDrag(),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  function endDrag() {
    live.current.dragging = false
    const head = trailHead.get()
    trailTail.set(live.current.still ? head : withTiming(head, { duration: TRAIL_MS }))
    snapTo(live.current.geo.weekX(live.current.week), true)
  }

  const onTap = (e: GestureResponderEvent) => {
    const w = select(live.current.geo.weekAt(e.nativeEvent.locationX))
    snapTo(live.current.geo.weekX(w), true)
  }

  // Keyboard and assistive steps: no motion.
  const step = (to: number) => {
    const was = live.current.week
    const w = select(to, 'step')
    if (w !== was) live.current.instant = true
    thumbX.set(live.current.geo.weekX(w))
  }

  const onAccessibilityAction = (e: AccessibilityActionEvent) => {
    if (e.nativeEvent.actionName === 'increment') step(live.current.week + 1)
    else if (e.nativeEvent.actionName === 'decrement') step(live.current.week - 1)
  }

  const onKeyDown = (e: WebKeyEvent) => {
    const { geo: g, week: w } = live.current
    const to =
      e.key === 'ArrowRight' || e.key === 'ArrowUp'
        ? w + 1
        : e.key === 'ArrowLeft' || e.key === 'ArrowDown'
          ? w - 1
          : e.key === 'Home'
            ? g.firstWeek
            : e.key === 'End'
              ? g.lastWeek
              : null
    if (to === null) return
    e.preventDefault()
    step(to)
  }

  const onLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width)
    if (w > 0 && w !== width) setWidth(w)
  }

  // The browser keeps vertical panning; the strip handles sideways drags.
  const webOnly =
    Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          touchAction: 'pan-y',
          userSelect: 'none',
        } as ViewStyle)
      : null

  return (
    <RNView
      testID={testID}
      onLayout={onLayout}
      accessible
      focusable
      accessibilityRole="adjustable"
      accessibilityLabel="Season"
      accessibilityHint="Steps through the weeks."
      accessibilityValue={{
        min: geo.firstWeek,
        max: geo.lastWeek,
        now: week,
        text: spokenValue,
      }}
      // react-native-web reads only the aria-* spellings.
      aria-valuemin={geo.firstWeek}
      aria-valuemax={geo.lastWeek}
      aria-valuenow={week}
      aria-valuetext={spokenValue}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={onAccessibilityAction}
      {...({ onKeyDown } as object)}
      {...responder.panHandlers}
      style={[
        {
          width: '100%',
          height: SEASON_STRIP_HEIGHT,
          borderRadius: RADIUS_ROLES.container,
          overflow: 'hidden',
          backgroundColor: ink.board,
        },
        webOnly,
      ]}
    >
      <Pressable
        testID={`${testID}-tap`}
        onPress={onTap}
        accessible={false}
        focusable={false}
        importantForAccessibility="no"
        style={{ flex: 1 }}
      >
        <RNView style={{ flex: 1 }} pointerEvents="none" aria-hidden>
          <RulerArt
            sport={sport}
            scheme={scheme}
            phases={phases}
            currentWeek={currentWeek}
            week={week}
            width={width}
          />
        </RNView>
      </Pressable>
      {/* The drag trail along the rail: a chisel ribbon or a chalk stroke. */}
      <Animated.View
        pointerEvents="none"
        aria-hidden
        testID={`${testID}-trail`}
        style={[
          {
            position: 'absolute',
            left: 0,
            top: RAIL_Y - (scheme === 'chalkboard' ? 1.5 : 2.5),
            height: scheme === 'chalkboard' ? 3 : 5,
            borderRadius: 2.5,
            backgroundColor: caretInk,
            opacity: weekLocked ? LOCKED_TRAIL : scheme === 'chalkboard' ? 0.9 : 0.55,
          },
          trailStyle,
        ]}
      />
      <DoublePass
        key={week}
        x={geo.weekX(week)}
        color={tallyInk}
        scheme={scheme}
        animate={passAnimates}
        testID={`${testID}-tally`}
      />
      {/* The caret over the ruler's week: it rides the finger, then snaps. */}
      <Animated.View
        pointerEvents="none"
        aria-hidden
        testID={`${testID}-thumb`}
        style={[{ position: 'absolute', left: 0, top: LABEL_Y + 8 }, thumbStyle]}
      >
        <Svg width={CARET * 2} height={CARET}>
          <Path
            d={`M${CARET / 2} 0L${CARET * 1.5} 0L${CARET} ${CARET * 0.65}Z`}
            fill={caretInk}
            fillOpacity={weekLocked ? 0.55 : 0.95}
          />
        </Svg>
      </Animated.View>
      {/* The athlete's own week: a small solid dot under its tick, in its phase ink. */}
      <RNView
        pointerEvents="none"
        aria-hidden
        testID={`${testID}-here`}
        style={{
          position: 'absolute',
          left: geo.weekX(currentWeek) - HERE_R,
          top: RAIL_Y + 4,
          width: HERE_R * 2,
          height: HERE_R * 2,
          borderRadius: HERE_R,
          backgroundColor: ink.phase(
            phases.find((p) => currentWeek >= p.from && currentWeek <= p.to)?.phase ?? 'SPP'
          ),
        }}
      />
    </RNView>
  )
}
