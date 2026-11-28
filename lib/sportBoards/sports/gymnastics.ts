import { SPORT_BOARDS } from '../../drawingSlots'
import type { FieldLine, SportBoardSpec } from '../types'

// A 12 × 12 m spring floor on a 14 m carpet: the 1 m border strip tinted,
// the boundary line, the two corner-to-corner tumbling diagonals and the
// out-of-bounds ticks at each corner. The tumbling pass runs bottom-left to
// top-right and lands across the top corner. 1 m = m board units.
const L = 20
const R = 320
const T = 70
const B = 370
const m = (R - L) / 14
const iL = L + m
const iR = R - m
const iT = T + m
const iB = B - m
const rect = (x0: number, y0: number, x1: number, y1: number) => `M${x0} ${y0}H${x1}V${y1}H${x0}Z`

const lines: FieldLine[] = [
  // Carpet edge and the floor's boundary line.
  { d: rect(L, T, R, B), tone: 'dim', ghost: false, amp: 0.4 },
  { d: rect(iL, iT, iR, iB), amp: 0.4, width: 2.2 },
  // Tumbling diagonals, crisp and dashed.
  { d: `M${iL} ${iB}L${iR} ${iT}`, tone: 'dim', ghost: false, over: 0, amp: 0, dash: [6, 5] },
  { d: `M${iL} ${iT}L${iR} ${iB}`, tone: 'dim', ghost: false, over: 0, amp: 0, dash: [6, 5] },
]
// Out-of-bounds ticks: a short angle at each corner, pointing out into the border.
for (const [x, y, sx, sy] of [
  [iL, iT, -1, -1],
  [iR, iT, 1, -1],
  [iL, iB, -1, 1],
  [iR, iB, 1, 1],
] as const) {
  const t = 0.55 * m
  lines.push({ d: `M${x + sx * t} ${y}L${x + sx * t} ${y + sy * t}L${x} ${y + sy * t}`, ghost: false, over: 0, amp: 0.2 })
}
// Centre mark where the diagonals cross.
const cx = (iL + iR) / 2
const cy = (iT + iB) / 2
lines.push({ d: `M${cx - 6} ${cy}H${cx + 6}`, ghost: false, over: 0, amp: 0.1 })

// The landing zone: a chord across the top-right corner, 2.7 m from it.
const z = 2.7 * m

// Points on the main diagonal (x + y = k), measured from the bottom-left corner.
const k = iL + iB
const diag = (d: number, off = 0) => ({ x: iL + d + off, y: iB - d + off })
const p0 = diag(26)
const p1 = diag(84)
const p2 = diag(142)
const p3 = diag(199)
const c1 = diag(55, 9)
const c2 = diag(113, -9)
const c3 = diag(171, 9)
const run = diag(226)

export const gymnasticsBoard: SportBoardSpec = {
  sport: 'gymnastics',
  name: 'Gymnastics',
  ...SPORT_BOARDS.gymnastics,
  firstEvent: 'First meet',
  seed: 41,
  tints: [
    { d: rect(L, T, R, B) + rect(iL, iT, iR, iB), opacity: 0.2, evenOdd: true },
    { d: rect(iL, iT, iR, iB), opacity: 0.07 },
    // The landing corner, a shade deeper.
    { d: `M${iR - z} ${iT}H${iR}V${iT + z}Z`, opacity: 0.08 },
  ],
  lines,
  finishMarks: [{ d: `M${iR - z} ${iT}L${iR} ${iT + z}`, ghost: false, over: 0, amp: 0.2, width: 3.2 }],
  route: {
    // Round-off, back handspring, layout: three bounds along the diagonal.
    legs: [
      `M${p0.x} ${p0.y} Q${c1.x} ${c1.y} ${p1.x} ${p1.y}`,
      `M${p1.x} ${p1.y} Q${c2.x} ${c2.y} ${p2.x} ${p2.y}`,
      `M${p2.x} ${p2.y} Q${c3.x} ${c3.y} ${p3.x} ${p3.y}`,
    ],
    styles: ['cut', 'cut', 'cut'],
    ends: ['split', 'split', 'arrow'],
  },
  runOut: { x: run.x, y: k - run.x },
  // Keep the whole carpet inside stage and paywall frames.
  frameBounds: { x0: L - 6, y0: T - 6, x1: R + 6, y1: B + 6 },
}
