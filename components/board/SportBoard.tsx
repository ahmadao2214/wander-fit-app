import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { AccessibilityInfo, Platform, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg'
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { MOTION } from '../../lib/motion'
import {
  athletePointAt,
  boardAccessibilityLabel,
  boardGeometry,
  BOARD_VIEWBOX,
  LABEL_SIZE,
  progressAt,
  type BallNode,
  type BoardGeometry,
  type BoardVariant,
  type LabelNode,
  type Paint,
  type StrokeNode,
} from '../../lib/sportBoards'
import { resolveSportSlug, sportTheme, type Scheme, type Sport } from '../../lib/sportTokens'

const AnimatedPath = Animated.createAnimatedComponent(Path)
const AnimatedCircle = Animated.createAnimatedComponent(Circle)
const AnimatedG = Animated.createAnimatedComponent(G)

/** Variants that are already drawn: no entry animation, whatever Reduce Motion says. */
const STILL: ReadonlySet<BoardVariant> = new Set(['program', 'paywallStill'])

export type SportBoardProps = {
  sport: Sport | string
  scheme: Scheme
  variant: BoardVariant
  /** nextLeg only: the leg that draws on (0–2). Default 1. */
  nextLeg?: 0 | 1 | 2
  /** Overrides the one plain sentence the board reads aloud. */
  accessibilityLabel?: string
  testID?: string
  style?: StyleProp<ViewStyle>
}

type Colors = Record<Paint, string>

/**
 * A sport's board, drawn from its spec (lib/sportBoards). Paint comes from
 * sportTheme only. The drawing is hidden from screen readers; the board reads
 * as one sentence, and nothing on it is tappable.
 */
export function SportBoard({ sport, scheme, variant, nextLeg, accessibilityLabel, testID, style }: SportBoardProps) {
  const geometry = useMemo(() => boardGeometry(sport, variant, { nextLeg }), [sport, variant, nextLeg])
  const theme = sportTheme(resolveSportSlug(sport), scheme)
  const colors: Colors = {
    words: scheme === 'chalkboard' ? theme.chalk.hex : theme.ink.hex,
    marker: theme.marker.hex,
    boardSurface: theme.boardSurface.hex,
  }
  const reduced = useReducedMotion()
  const still = STILL.has(variant) || geometry.totalMs === 0
  const clock = useSharedValue(still || reduced === true ? geometry.totalMs : 0)

  useEffect(() => {
    if (still || reduced === true) {
      // Reduce Motion: the board is already drawn, fades included.
      clock.value = withTiming(geometry.totalMs, { duration: MOTION.reducedMotionMs })
      return
    }
    // Unknown yet: hold, so a draw never starts and then gets cut off.
    if (reduced === null) return
    clock.value = 0
    clock.value = withTiming(geometry.totalMs, { duration: geometry.totalMs, easing: Easing.linear })
  }, [still, reduced, geometry, clock])

  const frame = geometry.frame ?? BOARD_VIEWBOX
  const slug = resolveSportSlug(sport)
  const label = accessibilityLabel ?? boardAccessibilityLabel(sport, variant, nextLeg)
  // Gate announcements on real athlete movement (independent of Reduce Motion so reduced motion still announces once).
  const athleteMoves = Boolean(
    geometry.athlete.visible &&
      (geometry.athlete.move || (geometry.athlete.segments && geometry.athlete.segments.length > 0)),
  )
  const markerStateKey = !athleteMoves ? 'still' : variant === 'nextLeg' ? `nextLeg:${nextLeg ?? 1}` : variant
  const prevState = useRef<{ sport: string; markerStateKey: string } | null>(null)
  const [liveAnnouncement, setLiveAnnouncement] = useState<{ text: string; seq: number }>({ text: '', seq: 0 })

  useEffect(() => {
    if (prevState.current === null) {
      prevState.current = { sport: slug, markerStateKey }
      return
    }
    const sameSport = prevState.current.sport === slug
    const stateChanged = prevState.current.markerStateKey !== markerStateKey
    const markerMoved = sameSport && stateChanged && athleteMoves
    prevState.current = { sport: slug, markerStateKey }
    if (markerMoved) {
      // DESIGN.md: A marker move is announced once (also under Reduce Motion).
      if (Platform.OS === 'web') {
        setLiveAnnouncement((prev) => ({ text: label, seq: prev.seq + 1 }))
      } else {
        AccessibilityInfo.announceForAccessibility(label)
      }
    } else if (Platform.OS === 'web' && (!sameSport || stateChanged)) {
      // Clear stale text on silent transitions (sport switches, Program/Finish Strip) so the region stays accurate.
      setLiveAnnouncement((prev) => (prev.text ? { text: '', seq: prev.seq + 1 } : prev))
    }
  }, [slug, markerStateKey, athleteMoves, label])

  return (
    <>
      <View
        testID={testID}
        accessible
        accessibilityRole="image"
        accessibilityLabel={label}
        style={[
          {
            width: '100%',
            aspectRatio: frame.w / frame.h,
            backgroundColor: colors.boardSurface,
            overflow: 'hidden',
            ...(Platform.OS === 'web' ? ({ userSelect: 'none' } as ViewStyle) : null),
          },
          style,
        ]}
      >
        <View
          style={{ flex: 1 }}
          pointerEvents="none"
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          aria-hidden
        >
          <BoardDrawing geometry={geometry} colors={colors} clock={clock} />
        </View>
      </View>
      {Platform.OS === 'web' ? (
        <View
          testID={testID ? `${testID}-live-region` : 'sport-board-live-region'}
          accessibilityLiveRegion="polite"
          aria-live="polite"
          style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 }}
        >
          <Text key={liveAnnouncement.seq}>{liveAnnouncement.text}</Text>
        </View>
      ) : null}
    </>
  )
}

const BoardDrawing = memo(function BoardDrawing({
  geometry: g,
  colors,
  clock,
}: {
  geometry: BoardGeometry
  colors: Colors
  clock: SharedValue<number>
}) {
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox={g.viewBox}
      preserveAspectRatio="xMidYMid meet"
      accessible={Platform.OS === 'web' ? undefined : false}
      testID="sport-board-svg"
    >
      <Rect x={g.crop.x} y={g.crop.y} width={g.crop.w} height={g.crop.h} fill={colors.boardSurface} />
      <G transform={g.transform}>
        {g.tints.map((t) => (
          <FadePath key={t.id} d={t.d} fill={colors.marker} fillOpacity={t.opacity} evenOdd={t.evenOdd} fade={t.fade} clock={clock} />
        ))}
        {g.field.map((s) => (
          <BoardStroke key={s.id} node={s} colors={colors} clock={clock} />
        ))}
        {g.dots.map((d) => (
          <FadeCircle key={d.id} x={d.x} y={d.y} r={d.r} fill={colors[d.paint]} opacity={d.opacity} fade={d.fade} clock={clock} />
        ))}
        {g.route.map((s) => (
          <BoardStroke key={s.id} node={s} colors={colors} clock={clock} />
        ))}
        {g.marks.map((s) => (
          <BoardStroke key={s.id} node={s} colors={colors} clock={clock} />
        ))}
        {g.labels.map((l) => (
          <BoardLabel key={l.id} node={l} colors={colors} clock={clock} />
        ))}
        {g.athlete.visible ? <Athlete geometry={g} fill={colors.marker} clock={clock} /> : null}
        {g.ball ? <Ball node={g.ball} clock={clock} /> : null}
      </G>
      {g.overlay.strokes.map((s) => (
        <BoardStroke key={s.id} node={s} colors={colors} clock={clock} />
      ))}
      {g.overlay.labels.map((l) => (
        <BoardLabel key={l.id} node={l} colors={colors} clock={clock} />
      ))}
    </Svg>
  )
})

function BoardStroke({ node, colors, clock }: { node: StrokeNode; colors: Colors; clock: SharedValue<number> }) {
  if (!node.draw && !node.fade) {
    const dash = node.dash ? [...node.dash] : undefined
    return (
      <Path
        d={node.d}
        fill="none"
        stroke={colors[node.paint]}
        strokeWidth={node.width}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity={node.opacity}
        strokeDasharray={dash}
      />
    )
  }
  return <AnimatedBoardStroke node={node} colors={colors} clock={clock} />
}

function AnimatedBoardStroke({ node, colors, clock }: { node: StrokeNode; colors: Colors; clock: SharedValue<number> }) {
  const { draw, fade, length, opacity } = node
  const animatedProps = useAnimatedProps(() => {
    const drawn = progressAt(clock.value, draw)
    const shown = progressAt(clock.value, fade)
    return {
      strokeDashoffset: draw ? length * (1 - drawn) : 0,
      strokeOpacity: opacity * shown * (draw && drawn <= 0 ? 0 : 1),
    }
  })
  const dash = node.dash ? [...node.dash] : draw ? [length, length] : undefined
  return (
    <AnimatedPath
      d={node.d}
      fill="none"
      stroke={colors[node.paint]}
      strokeWidth={node.width}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={dash}
      animatedProps={animatedProps}
    />
  )
}

function FadePath({
  d,
  fill,
  fillOpacity,
  evenOdd,
  fade,
  clock,
}: {
  d: string
  fill: string
  fillOpacity: number
  evenOdd: boolean
  fade: StrokeNode['fade']
  clock: SharedValue<number>
}) {
  if (!fade) {
    return <Path d={d} fill={fill} fillOpacity={fillOpacity} fillRule={evenOdd ? 'evenodd' : 'nonzero'} />
  }
  return <AnimatedFadePath d={d} fill={fill} fillOpacity={fillOpacity} evenOdd={evenOdd} fade={fade} clock={clock} />
}

function AnimatedFadePath({
  d,
  fill,
  fillOpacity,
  evenOdd,
  fade,
  clock,
}: {
  d: string
  fill: string
  fillOpacity: number
  evenOdd: boolean
  fade: StrokeNode['fade']
  clock: SharedValue<number>
}) {
  const animatedProps = useAnimatedProps(() => ({ fillOpacity: fillOpacity * progressAt(clock.value, fade) }))
  return <AnimatedPath d={d} fill={fill} fillRule={evenOdd ? 'evenodd' : 'nonzero'} animatedProps={animatedProps} />
}

function FadeCircle({
  x,
  y,
  r,
  fill,
  opacity,
  fade,
  clock,
}: {
  x: number
  y: number
  r: number
  fill: string
  opacity: number
  fade: StrokeNode['fade']
  clock: SharedValue<number>
}) {
  if (!fade) {
    return <Circle cx={x} cy={y} r={r} fill={fill} opacity={opacity} />
  }
  return <AnimatedFadeCircle x={x} y={y} r={r} fill={fill} opacity={opacity} fade={fade} clock={clock} />
}

function AnimatedFadeCircle({
  x,
  y,
  r,
  fill,
  opacity,
  fade,
  clock,
}: {
  x: number
  y: number
  r: number
  fill: string
  opacity: number
  fade: StrokeNode['fade']
  clock: SharedValue<number>
}) {
  const animatedProps = useAnimatedProps(() => ({ fillOpacity: opacity * progressAt(clock.value, fade) }))
  return <AnimatedCircle cx={x} cy={y} r={r} fill={fill} animatedProps={animatedProps} />
}

function LabelContent({ node, colors }: { node: LabelNode; colors: Colors }) {
  const { halo } = node
  return (
    <>
      <Rect x={halo.x0} y={halo.y0} width={halo.x1 - halo.x0} height={halo.y1 - halo.y0} rx={3} fill={colors.boardSurface} />
      <SvgText
        x={node.x}
        y={node.y}
        textAnchor={node.anchor}
        fontFamily="BarlowCondensedBold"
        fontSize={LABEL_SIZE}
        fontWeight="700"
        letterSpacing={1}
        fill={colors[node.paint]}
      >
        {node.text}
      </SvgText>
    </>
  )
}

/** A word on the board, on an opaque boardSurface halo so a line never runs through it. */
function BoardLabel({ node, colors, clock }: { node: LabelNode; colors: Colors; clock: SharedValue<number> }) {
  if (!node.fade) {
    return (
      <G>
        <LabelContent node={node} colors={colors} />
      </G>
    )
  }
  return <AnimatedBoardLabel node={node} colors={colors} clock={clock} />
}

function AnimatedBoardLabel({ node, colors, clock }: { node: LabelNode; colors: Colors; clock: SharedValue<number> }) {
  const { fade } = node
  const animatedProps = useAnimatedProps(() => ({ opacity: progressAt(clock.value, fade) }))
  return (
    <AnimatedG animatedProps={animatedProps}>
      <LabelContent node={node} colors={colors} />
    </AnimatedG>
  )
}

/** The athlete: a plain marker dot, no number. Slides along the active leg as it draws. */
function Athlete({ geometry, fill, clock }: { geometry: BoardGeometry; fill: string; clock: SharedValue<number> }) {
  const { athlete } = geometry
  if (!athlete.fade && !athlete.move && (!athlete.segments || athlete.segments.length === 0)) {
    return <Circle cx={athlete.x} cy={athlete.y} r={athlete.r} fill={fill} />
  }
  return <AnimatedAthlete geometry={geometry} fill={fill} clock={clock} />
}

function AnimatedAthlete({ geometry, fill, clock }: { geometry: BoardGeometry; fill: string; clock: SharedValue<number> }) {
  const { athlete } = geometry
  const animatedProps = useAnimatedProps(() => {
    const at = athletePointAt(athlete, clock.value)
    return { cx: at.x, cy: at.y, fillOpacity: progressAt(clock.value, athlete.fade) }
  })
  return <AnimatedCircle r={athlete.r} fill={fill} animatedProps={animatedProps} />
}

function BallParts({ node }: { node: BallNode }) {
  return (
    <G transform={`translate(${node.x} ${node.y}) scale(${node.scale})`}>
      {node.prop.parts.map((part, i) =>
        part.kind === 'circle' ? (
          <Circle key={i} r={part.r} fill={part.fill} stroke={part.stroke} strokeWidth={part.strokeWidth} />
        ) : (
          <Path key={i} d={part.d} fill={part.fill} stroke={part.stroke} strokeWidth={part.strokeWidth} />
        ),
      )}
    </G>
  )
}

/** A ball prop: the only drawing that carries its own fills. */
function Ball({ node, clock }: { node: BallNode; clock: SharedValue<number> }) {
  if (!node.fade) {
    return <BallParts node={node} />
  }
  return <AnimatedBall node={node} clock={clock} />
}

function AnimatedBall({ node, clock }: { node: BallNode; clock: SharedValue<number> }) {
  const { fade } = node
  const animatedProps = useAnimatedProps(() => ({ opacity: progressAt(clock.value, fade) }))
  return (
    <AnimatedG animatedProps={animatedProps}>
      <BallParts node={node} />
    </AnimatedG>
  )
}
