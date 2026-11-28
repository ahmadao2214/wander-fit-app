import { SPORT_BOARDS } from '../../drawingSlots'
import type { FieldLine, SportBoardSpec } from '../types'

// Portrait diving well: a deep, square-ish basin with the platform tower and
// two springboards reaching out from the top deck, the side deck the diver
// walks up, and the entry rings under the 3 m board tip. Not a lap pool: no
// lanes, no ropes, no blocks.
const L = 40
const R = 278
const T = 128
const B = 392
const deckT = 64
const deckR = 318
// The 3 m springboard: fulcrum on the deck, tip out over the water.
const sbX = 214
const sbW = 7
const sbBase = 94
const sbTip = 182
// The 1 m board beside it.
const lbX = 252
const lbTip = 162
// The platform tower: 10 m, with the 7.5 m and 5 m tiers stepped under it.
const tw = { x0: 66, x1: 150, y0: deckT + 6, tip: 160 }
const entry = { x: sbX, y: 222 }

const circle = (x: number, y: number, r: number) => `M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}Z`

const lines: FieldLine[] = [
  // Basin walls.
  { d: `M${L} ${T}H${R}` },
  { d: `M${R} ${T}V${B}` },
  { d: `M${L} ${T}V${B}` },
  { d: `M${L} ${B}H${R}` },
  // Deck edge, round the top and down the right-hand side.
  { d: `M${L - 6} ${deckT}H${deckR}V${B + 6}`, tone: 'dim', ghost: false, over: 0, amp: 0.4 },
  // Platform tower and its tiers.
  { d: `M${tw.x0} ${tw.y0}V${tw.tip}H${tw.x1}V${tw.y0}`, ghost: false, over: 0, amp: 0.4 },
  { d: `M${tw.x0 + 10} ${tw.tip - 12}H${tw.x1 - 10}`, tone: 'dim', ghost: false, over: 0, amp: 0.2 },
  { d: `M${tw.x0 + 20} ${tw.tip - 24}H${tw.x1 - 20}`, tone: 'dim', ghost: false, over: 0, amp: 0.2 },
  // Tower stairs on the deck.
  { d: `M${L - 2} ${deckT + 8}H${tw.x0 - 4}`, tone: 'dim', ghost: false, over: 0, amp: 0 },
  { d: `M${L - 2} ${deckT + 18}H${tw.x0 - 4}`, tone: 'dim', ghost: false, over: 0, amp: 0 },
  { d: `M${L - 2} ${deckT + 28}H${tw.x0 - 4}`, tone: 'dim', ghost: false, over: 0, amp: 0 },
  { d: `M${L - 2} ${deckT + 38}H${tw.x0 - 4}`, tone: 'dim', ghost: false, over: 0, amp: 0 },
  { d: `M${L - 2} ${deckT + 48}H${tw.x0 - 4}`, tone: 'dim', ghost: false, over: 0, amp: 0 },
  // 3 m springboard and its fulcrum.
  { d: `M${sbX - sbW} ${sbBase}V${sbTip}H${sbX + sbW}V${sbBase}Z`, ghost: false, over: 0, amp: 0.3 },
  { d: `M${sbX - sbW - 5} ${sbBase + 22}H${sbX + sbW + 5}`, tone: 'dim', ghost: false, over: 0, amp: 0 },
  // 1 m springboard.
  { d: `M${lbX - 6} ${sbBase + 8}V${lbTip}H${lbX + 6}V${sbBase + 8}Z`, tone: 'dim', ghost: false, over: 0, amp: 0.3 },
  // Entry rings under the 3 m tip.
  { d: circle(entry.x, entry.y, 12), tone: 'dim', ghost: false, amp: 0.3 },
  { d: circle(entry.x, entry.y, 24), tone: 'dim', ghost: false, amp: 0.4, dash: [4, 5] },
  { d: circle(entry.x, entry.y, 38), tone: 'dim', ghost: false, amp: 0.5, dash: [2, 7] },
  // Steps down into the well at the bottom-left corner.
  { d: `M${L} ${B - 34}H${L + 30}V${B}`, tone: 'dim', ghost: false, over: 0, amp: 0.2 },
  { d: `M${L} ${B - 22}H${L + 18}V${B}`, tone: 'dim', ghost: false, over: 0, amp: 0.2 },
  { d: `M${L} ${B - 11}H${L + 8}V${B}`, tone: 'dim', ghost: false, over: 0, amp: 0.2 },
  // Pool ladder on the right wall, beside the side deck.
  { d: `M${R} ${B - 90}H${R - 8}V${B - 70}H${R}`, tone: 'dim', ghost: false, over: 0, amp: 0.2 },
]

export const divingBoard: SportBoardSpec = {
  sport: 'diving',
  name: 'Diving',
  ...SPORT_BOARDS.diving,
  firstEvent: 'First meet',
  seed: 31,
  tints: [
    { d: `M${L} ${T}H${R}V${B}H${L}Z`, opacity: 0.12 },
    { d: circle(entry.x, entry.y, 38), opacity: 0.06 },
    { d: `M${tw.x0} ${tw.y0}H${tw.x1}V${tw.tip}H${tw.x0}Z`, opacity: 0.06 },
  ],
  lines,
  // The tip of the 3 m board is the finish.
  finishMarks: [{ d: `M${sbX - sbW - 1} ${sbTip}H${sbX + sbW + 1}`, ghost: false, over: 0, amp: 0.2, width: 3.2 }],
  // Up the side deck, along the top deck to the fulcrum, out to the tip.
  route: {
    legs: [
      `M298 372 V150`,
      `M298 150 Q298 112 262 110 H${sbX}`,
      `M${sbX} 110 V${sbTip - 4}`,
    ],
    styles: ['cut', 'cut', 'cut'],
    ends: ['split', 'split', 'screen'],
  },
  // The entry, in the middle of the rings.
  runOut: { x: entry.x, y: entry.y },
  // Keep the deck, the tower and all four walls inside stage and paywall frames.
  frameBounds: { x0: L - 8, y0: deckT - 6, x1: deckR + 6, y1: B + 10 },
}
