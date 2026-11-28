import { SPORT_BOARDS } from '../../drawingSlots'
import type { FieldLine, SportBoardSpec, TintZone } from '../types'

// Portrait diamond, home plate at the top (the finish sits at the top on
// every board). Seen from centre field, first base is on the left.
// 1 ft = s board units.
const s = 1.5
const home = { x: 170, y: 104 }
const d = (90 * s) / Math.SQRT2
const first = { x: home.x - d, y: home.y + d }
const second = { x: home.x, y: home.y + 2 * d }
const third = { x: home.x + d, y: home.y + d }
const mound = { x: home.x, y: home.y + 60.5 * s }
const L = 12
const R = 328
const arc = (r: number, x: number, y: number, large = 0, sweep = 0) => `A${r} ${r} 0 ${large} ${sweep} ${x} ${y}`

// Foul lines run out to the board edge; the fence is an arc about home.
const foulT = home.x - L
const foulY = home.y + foulT
const fenceR = 496
const fenceY = home.y + Math.sqrt(fenceR * fenceR - foulT * foulT)
// The skin (infield dirt) edge: 95 ft about the mound, between the foul lines.
const skinR = 95 * s
const mh = mound.y - home.y
const skinT = (mh * Math.SQRT2 + Math.sqrt(2 * mh * mh - 4 * (mh * mh - skinR * skinR))) / 2
const skinOff = skinT / Math.SQRT2
const skinL = { x: home.x - skinOff, y: home.y + skinOff }
const skinRt = { x: home.x + skinOff, y: home.y + skinOff }

const diamond = `M${home.x} ${home.y}L${first.x} ${first.y}L${second.x} ${second.y}L${third.x} ${third.y}Z`
const skin = `M${home.x} ${home.y}L${skinL.x} ${skinL.y}${arc(skinR, skinRt.x, skinRt.y, 0, 0)}Z`

const tints: TintZone[] = [
  { d: `M${home.x} ${home.y}L${L} ${foulY}V${fenceY}${arc(fenceR, R, fenceY, 0, 0)}V${foulY}Z`, opacity: 0.04 },
  { d: skin + diamond, opacity: 0.1, evenOdd: true },
  { d: diamond, opacity: 0.05 },
]

const base = (p: { x: number; y: number }, r = 5) => `M${p.x} ${p.y - r}L${p.x + r} ${p.y}L${p.x} ${p.y + r}L${p.x - r} ${p.y}Z`

const lines: FieldLine[] = [
  { d: `M${home.x} ${home.y}L${L} ${foulY}` },
  { d: `M${home.x} ${home.y}L${R} ${foulY}` },
  { d: `M${L} ${fenceY}${arc(fenceR, R, fenceY, 0, 0)}` },
  // Warning track.
  { d: `M${L} ${fenceY - 16}${arc(fenceR - 16, R, fenceY - 16, 0, 0)}`, tone: 'dim', ghost: false },
  { d: `M${skinL.x} ${skinL.y}${arc(skinR, skinRt.x, skinRt.y, 0, 0)}`, tone: 'dim', ghost: false },
  { d: `M${first.x} ${first.y}L${second.x} ${second.y}L${third.x} ${third.y}`, tone: 'dim' },
  { d: base(first), ghost: false, over: 0, amp: 0.3 },
  { d: base(second), ghost: false, over: 0, amp: 0.3 },
  { d: base(third), ghost: false, over: 0, amp: 0.3 },
  // Pitcher's mound and rubber.
  { d: `M${mound.x - 13.5} ${mound.y}${arc(13.5, mound.x + 13.5, mound.y, 1, 1)}${arc(13.5, mound.x - 13.5, mound.y, 1, 1)}`, ghost: false },
  { d: `M${mound.x - 4} ${mound.y}H${mound.x + 4}`, ghost: false, over: 0, amp: 0 },
  // Home-plate circle and batter's boxes.
  { d: `M${home.x - 19.5} ${home.y}${arc(19.5, home.x + 19.5, home.y, 1, 1)}${arc(19.5, home.x - 19.5, home.y, 1, 1)}`, tone: 'dim', ghost: false },
  { d: `M${home.x - 16} ${home.y - 9}h9v18h-9Z`, tone: 'dim', ghost: false, over: 0 },
  { d: `M${home.x + 7} ${home.y - 9}h9v18h-9Z`, tone: 'dim', ghost: false, over: 0 },
]

export const baseballBoard: SportBoardSpec = {
  sport: 'baseball',
  name: 'Baseball',
  ...SPORT_BOARDS.baseball,
  firstEvent: 'First game',
  seed: 11,
  tints,
  lines,
  // Home plate is the active finish.
  finishMarks: [
    { d: `M${home.x - 5} ${home.y + 2}V${home.y - 2}L${home.x} ${home.y - 6}L${home.x + 5} ${home.y - 2}V${home.y + 2}Z`, ghost: false, over: 0, amp: 0.2, width: 2 },
  ],
  // Rounding the bases from first: 1B → 2B → 3B → home, swung wide of the base paths.
  route: {
    legs: [
      `M${first.x} ${first.y} Q${first.x + 28} ${second.y - 28} ${second.x} ${second.y}`,
      `M${second.x} ${second.y} Q${third.x - 28} ${second.y - 28} ${third.x} ${third.y}`,
      `M${third.x} ${third.y} Q${third.x - 26} ${home.y + 24} ${home.x + 14} ${home.y + 10}`,
    ],
    styles: ['cut', 'cut', 'cut'],
    ends: ['arrow', 'arrow', 'arrow'],
  },
  target: { x: home.x, y: home.y },
  shotStop: 2,
  ballRest: { x: home.x - 26, y: home.y - 12 },
  // Keep home plate, batter's boxes, and the full infield dirt arc inside stage and paywall frames.
  frameBounds: { x0: L, y0: home.y - 26, x1: R, y1: Math.ceil(mound.y + skinR + 12) },
  ballProp: {
    name: 'baseball',
    r: 6,
    parts: [
      { kind: 'circle', r: 6, fill: '#F4F1EC', stroke: '#3A2E26', strokeWidth: 0.8 },
      { kind: 'path', d: 'M-3.4 -4.6c1.8 2.6 1.8 6.6 0 9.2M3.4 -4.6c-1.8 2.6 -1.8 6.6 0 9.2', fill: 'none', stroke: '#C8102E', strokeWidth: 1 },
    ],
  },
}
