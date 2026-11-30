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
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import Svg, { G, Path, Rect, Text as SvgText } from 'react-native-svg'
import * as Haptics from 'expo-haptics'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import {
  CHALK_TONE,
  ROUTE_WIDTH,
  boardLettering,
  boardSpecFor,
  sample,
  seededRandom,
  toD,
  wobble,
} from '../../lib/sportBoards'
import { RADIUS_ROLES } from '../../lib/spaceScale'
import { resolveSportSlug, sportTheme, type Scheme, type Sport } from '../../lib/sportTokens'
import type { SeasonPhase } from '../../lib/trainingScreens'

/** The strip's height in points: above the 44pt touch minimum, so it needs no hit slop. */
export const SEASON_STRIP_HEIGHT = 76
const PAD_X = 16
const LINE_Y = 34
const LABEL_Y = 62
const LABEL_SIZE = 13
/** The athlete's own week: a filled dot in the marker. */
const DOT_R = 7
/** The thumb: a ring in the marker, filled with the board, around the week it is on. */
const THUMB_R = 12
const THUMB_STROKE = 2.5
const TICK = 5
const LOCKED_DASH = [4, 8]
const AHEAD_DASH = [6, 7]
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
  const x1 = Math.max(x0 + 1, width - PAD_X - 10)
  const xAt = (weeksIn: number) => x0 + ((x1 - x0) * weeksIn) / totalWeeks
  /** The centre of a week's span: where the dot and the thumb sit. */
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

/**
 * The play straightened into one line on the board: Build, Train and Sharpen
 * end to end, a tick per week, ending at the first game. Done legs are solid
 * marker, the athlete's phase solid up to their week then dashed, locked
 * phases dashed in the dim words. `emphasis` underlines one phase's word:
 * the phase the thumb is in.
 */
function SeasonStripArt({
  sport,
  scheme,
  phases,
  currentWeek,
  width,
  emphasis,
}: {
  sport: Sport | string
  scheme: Scheme
  phases: readonly SeasonPhase[]
  currentWeek: number
  width: number
  emphasis: SeasonPhase['phase'] | undefined
}) {
  const slug = resolveSportSlug(sport)
  const theme = sportTheme(slug, scheme)
  const words = scheme === 'chalkboard' ? theme.chalk.hex : theme.ink.hex
  const marker = theme.marker.hex
  const spec = boardSpecFor(slug)
  const geo = seasonStripGeometry(phases, width)
  const hereX = geo.weekX(currentWeek)
  const currentIndex = Math.max(
    0,
    phases.findIndex((p) => p.current)
  )

  const legs = useMemo(() => {
    const rnd = seededRandom(spec.seed + 18)
    return phases.map((phase) => {
      const a = geo.xAt(phase.from - geo.firstWeek)
      const b = geo.xAt(phase.to - geo.firstWeek + 1)
      const pts = wobble(sample(`M${a + 3} ${LINE_Y}L${b - 3} ${LINE_Y}`, 2).pts, 0.6, rnd)
      return { phase, a, b, n: phase.to - phase.from + 1, d: toD(pts) }
    })
    // The geometry depends on the phases and the width only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phases, width, spec.seed])

  return (
    <Svg width="100%" height={SEASON_STRIP_HEIGHT}>
      <Rect x={0} y={0} width={width} height={SEASON_STRIP_HEIGHT} fill={theme.boardSurface.hex} />
      {legs.map(({ phase, a, b, n, d }, index) => {
        const ticks = Array.from({ length: n - 1 }, (_, k) => a + ((b - a) * (k + 1)) / n)
        const done = index < currentIndex
        const emphasized = emphasis === phase.phase
        return (
          <G key={phase.phase}>
            {ticks.map((x) => (
              <Path
                key={x}
                d={`M${x} ${LINE_Y - TICK}L${x} ${LINE_Y + TICK}`}
                stroke={words}
                strokeOpacity={phase.locked ? CHALK_TONE.dim.opacity : CHALK_TONE.line.opacity}
                strokeWidth={1.4}
                strokeLinecap="round"
              />
            ))}
            {phase.locked ? (
              <Path
                d={d}
                fill="none"
                stroke={words}
                strokeOpacity={CHALK_TONE.line.opacity}
                strokeWidth={2}
                strokeLinecap="round"
                strokeDasharray={LOCKED_DASH}
              />
            ) : done ? (
              <Path
                d={d}
                fill="none"
                stroke={marker}
                strokeWidth={ROUTE_WIDTH}
                strokeLinecap="round"
              />
            ) : (
              <>
                <Path
                  d={d}
                  fill="none"
                  stroke={marker}
                  strokeOpacity={0.6}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeDasharray={AHEAD_DASH}
                />
                {phase.current ? (
                  <Path
                    d={`M${a + 3} ${LINE_Y}L${hereX} ${LINE_Y}`}
                    fill="none"
                    stroke={marker}
                    strokeWidth={ROUTE_WIDTH}
                    strokeLinecap="round"
                  />
                ) : null}
              </>
            )}
            {/* Phase boundary: a short upright, like a leg's end mark. */}
            <Path
              d={`M${b} ${LINE_Y - 8}L${b} ${LINE_Y + 8}`}
              stroke={phase.locked ? words : marker}
              strokeOpacity={phase.locked ? CHALK_TONE.line.opacity : 1}
              strokeWidth={2.4}
              strokeLinecap="round"
            />
            <SvgText
              x={a + 3}
              y={LABEL_Y}
              fontFamily="BarlowCondensedBold"
              fontSize={LABEL_SIZE}
              fontWeight="700"
              letterSpacing={1}
              fill={emphasized ? marker : words}
              fillOpacity={emphasized || !phase.locked ? 1 : CHALK_TONE.line.opacity}
            >
              {boardLettering(phase.word)}
            </SvgText>
            {emphasized ? (
              <Path
                d={`M${a + 3} ${LABEL_Y + 5}L${a + 3 + phase.word.length * 6.6} ${LABEL_Y + 5}`}
                stroke={marker}
                strokeWidth={2}
                strokeLinecap="round"
              />
            ) : null}
          </G>
        )
      })}
      <SvgText
        x={geo.x1 + 6}
        y={16}
        textAnchor="end"
        fontFamily="BarlowCondensedBold"
        fontSize={LABEL_SIZE}
        fontWeight="700"
        letterSpacing={1}
        fill={marker}
      >
        {boardLettering(spec.firstEvent)}
      </SvgText>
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
 * The season as a slider. Drag along the strip (or tap a point) and the ring
 * moves week by week, snapping to each week's centre; the filled dot stays on
 * the athlete's own week, drawn above the ring so it shows inside it.
 *
 * Gesture: a sideways drag only. The strip claims the touch (capture phase)
 * once the finger has moved DRAG_SLOP sideways and more sideways than up or
 * down; before that the touch belongs to the tap target inside it, which
 * gives way to the screen's scroll, so a vertical swipe that starts on the
 * strip still scrolls. A tap jumps to the week under the finger.
 *
 * Adjustable for VoiceOver and TalkBack (swipe up or down steps a week) and
 * the arrow keys on the web. Keyboard and assistive steps jump with no motion.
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
  const theme = sportTheme(resolveSportSlug(sport), scheme)
  const reduced = useReducedMotion()
  // Unknown (native, first tick) counts as reduced: never start moving before we know.
  const still = reduced !== false
  const geo = seasonStripGeometry(phases, width)
  const thumbPhase = phases.find((p) => week >= p.from && week <= p.to)?.phase

  const thumbX = useSharedValue(geo.weekX(week))
  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: thumbX.value - THUMB_R }],
  }))

  // The responder is built once; it reads the latest values through this ref.
  const live = useRef({ geo, week, onWeek, still, startX: 0, dragging: false, instant: false })
  live.current = { ...live.current, geo, week, onWeek, still }

  const snapTo = (x: number, animate: boolean) => {
    thumbX.value = animate && !live.current.still ? withSpring(x, SNAP) : x
  }

  /** Moves the chosen week, with one tick when it changes. */
  const select = (next: number, via: 'gesture' | 'step' = 'gesture') => {
    const { geo: g, week: was } = live.current
    const clamped = Math.max(g.firstWeek, Math.min(g.lastWeek, next))
    if (clamped !== was) {
      live.current.week = clamped
      tick()
      live.current.onWeek(clamped, via)
    }
    return clamped
  }

  // A week chosen from outside ("Back to this week") or a new width moves the thumb.
  useEffect(() => {
    if (live.current.dragging) return
    const instant = live.current.instant
    live.current.instant = false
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
        },
        onPanResponderMove: (_, g) => {
          const { geo: gm } = live.current
          const x = Math.max(
            gm.weekX(gm.firstWeek),
            Math.min(gm.weekX(gm.lastWeek), live.current.startX + g.dx)
          )
          thumbX.value = x // 1:1 with the finger
          select(gm.weekAt(x))
        },
        // Once the drag is the strip's, the scroll can't take it back.
        onPanResponderTerminationRequest: () => false,
        onPanResponderRelease: () => {
          live.current.dragging = false
          snapTo(live.current.geo.weekX(live.current.week), true)
        },
        onPanResponderTerminate: () => {
          live.current.dragging = false
          snapTo(live.current.geo.weekX(live.current.week), true)
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const onTap = (e: GestureResponderEvent) => {
    const w = select(live.current.geo.weekAt(e.nativeEvent.locationX))
    snapTo(live.current.geo.weekX(w), true)
  }

  // Keyboard and assistive steps: no motion.
  const step = (to: number) => {
    const was = live.current.week
    const w = select(to, 'step')
    if (w !== was) live.current.instant = true
    thumbX.value = live.current.geo.weekX(w)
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
      ? ({ cursor: 'pointer', touchAction: 'pan-y', userSelect: 'none' } as ViewStyle)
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
      accessibilityValue={{ min: geo.firstWeek, max: geo.lastWeek, now: week, text: spokenValue }}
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
          backgroundColor: theme.boardSurface.hex,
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
          <SeasonStripArt
            sport={sport}
            scheme={scheme}
            phases={phases}
            currentWeek={currentWeek}
            width={width}
            emphasis={thumbPhase}
          />
        </RNView>
      </Pressable>
      <Animated.View
        pointerEvents="none"
        aria-hidden
        testID={`${testID}-thumb`}
        style={[
          {
            position: 'absolute',
            left: 0,
            top: LINE_Y - THUMB_R,
            width: THUMB_R * 2,
            height: THUMB_R * 2,
            borderRadius: THUMB_R,
            borderWidth: THUMB_STROKE,
            borderColor: theme.marker.hex,
            // Filled with the board, so the dashed line doesn't run through the ring.
            backgroundColor: theme.boardSurface.hex,
          },
          thumbStyle,
        ]}
      />
      {/* Above the ring: the athlete's own week stays visible, inside the ring when it's there. */}
      <RNView
        pointerEvents="none"
        aria-hidden
        testID={`${testID}-here`}
        style={{
          position: 'absolute',
          left: geo.weekX(currentWeek) - DOT_R,
          top: LINE_Y - DOT_R,
          width: DOT_R * 2,
          height: DOT_R * 2,
          borderRadius: DOT_R,
          backgroundColor: theme.marker.hex,
        }}
      />
    </RNView>
  )
}
