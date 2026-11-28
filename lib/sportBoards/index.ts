import { SPORT_BOARDS } from '../drawingSlots'
import { resolveSportSlug, type Sport, type SportSlug } from '../sportTokens'
import { buildBoard, type BuildOptions } from './build'
import { baseballBoard } from './sports/baseball'
import { basketballBoard } from './sports/basketball'
import { soccerBoard } from './sports/soccer'
import { swimmingBoard } from './sports/swimming'
import { trackSprintsJumpsBoard } from './sports/track-sprints-jumps'
import type { BoardGeometry, BoardVariant, SportBoardSpec } from './types'

export * from './types'
export { buildBoard, cropBleed, cropFor, dayTickPoints, frameContent, labelBox, placeLabels, routeLegs, turn, turnBox, LABEL_SIZE, MAX_BLEED, PHASE_WORDS, ROUTE_WIDTH, ATHLETE_R, TURN_TRANSFORM } from './build'
export { athletePointAt, drawEase, pointAlong, progressAt } from './timing'
export { seededRandom, sample, flatten, wobble, toD, boundsOf, pathPoints } from './wobble'

/** The Gate 2 pilot. The other 22 sports wait for the founder's nod on this grammar. */
export const PILOT_SPORTS = ['basketball', 'soccer', 'track-sprints-jumps', 'baseball', 'swimming'] as const satisfies readonly SportSlug[]

export const BOARD_SPECS: Readonly<Partial<Record<SportSlug, SportBoardSpec>>> = {
  basketball: basketballBoard,
  soccer: soccerBoard,
  'track-sprints-jumps': trackSprintsJumpsBoard,
  baseball: baseballBoard,
  swimming: swimmingBoard,
}

export function hasBespokeBoard(sport: Sport | string | null | undefined): boolean {
  return BOARD_SPECS[resolveSportSlug(sport)] !== undefined
}

/**
 * The board spec a sport draws. A sport with no bespoke board yet borrows a
 * pilot board with the same grammar: the same surface first, then the same
 * finish and ball, then basketball. Colour still comes from the sport's own
 * theme, so the borrowed board is painted in that sport's marker.
 */
export function boardSpecFor(sport: Sport | string | null | undefined): SportBoardSpec {
  const slug = resolveSportSlug(sport)
  const own = BOARD_SPECS[slug]
  if (own) return own
  const wanted = SPORT_BOARDS[slug]
  const pilots = PILOT_SPORTS.map((s) => BOARD_SPECS[s]!)
  return (
    pilots.find((p) => p.surface === wanted.surface) ??
    pilots.find((p) => p.finish === wanted.finish && p.ball === wanted.ball) ??
    basketballBoard
  )
}

const cache = new Map<string, BoardGeometry>()

/** Board geometry for a sport and variant. Pure and memoised: the same input draws the same board on every platform. */
export function boardGeometry(sport: Sport | string | null | undefined, variant: BoardVariant, options: BuildOptions = {}): BoardGeometry {
  const spec = boardSpecFor(sport)
  const key = `${spec.sport}:${variant}:${options.nextLeg ?? 1}`
  let g = cache.get(key)
  if (!g) {
    g = buildBoard(spec, variant, options)
    cache.set(key, g)
  }
  return g
}

const LEG_PHASE_LABELS = ['Build', 'Train', 'Sharpen'] as const

/** The one plain sentence a board reads aloud (DESIGN.md: Read aloud). */
export function boardAccessibilityLabel(
  sport: Sport | string | null | undefined,
  variant: BoardVariant,
  nextLeg: 0 | 1 | 2 = 1,
): string {
  const slug = resolveSportSlug(sport)
  const own = BOARD_SPECS[slug]
  const name = own ? own.name : sportName(slug)
  const event = own
    ? own.firstEvent.toLowerCase()
    : SPORT_BOARDS[slug].finish === 'scoring'
      ? 'first game'
      : 'first meet'
  switch (variant) {
    case 'stage1':
      return `${name} board with your starting spot.`
    case 'stage2':
      return `${name} training play with the first leg drawn.`
    case 'stage3':
      return `${name} training play with your training days marked along the first two legs.`
    case 'stage4':
      return `${name} training play approaching your ${event}.`
    case 'finishStrip':
      return `${name} training play with the first leg done.`
    case 'nextLeg': {
      const phase = LEG_PHASE_LABELS[nextLeg] ?? 'Train'
      return `${name} training play moved to ${phase}, leg ${nextLeg + 1} of 3.`
    }
    default:
      return `${name} training play showing Build, Train, and Sharpen leading to your ${event}.`
  }
}

function sportName(slug: SportSlug): string {
  return slug
    .split('-')
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ')
}
