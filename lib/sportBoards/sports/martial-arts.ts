import { SPORT_BOARDS } from '../../drawingSlots'
import type { FieldLine, SportBoardSpec } from '../types'

// A 12 m dojo floor of 1 × 2 m tatami laid in running bond, the 8 m
// competition square inside a 2 m safety area, and the two bow lines facing
// each other in the centre. The top edge of the competition square is the
// finish. 1 m = m board units.
const L = 26
const R = 314
const T = 76
const B = 364
const m = (R - L) / 12
const cx = (L + R) / 2
const cy = (T + B) / 2
const cL = L + 2 * m
const cR = R - 2 * m
const cT = T + 2 * m
const cB = B - 2 * m
const rect = (x0: number, y0: number, x1: number, y1: number) => `M${x0} ${y0}H${x1}V${y1}H${x0}Z`

const lines: FieldLine[] = [{ d: rect(L, T, R, B), amp: 0.5 }]
// Tatami seams: a long seam between every row, short seams staggered a mat apart.
for (let row = 1; row < 12; row++) lines.push({ d: `M${L} ${T + row * m}H${R}`, tone: 'dim', ghost: false, over: 0, amp: 0.25, width: 1 })
for (let row = 0; row < 12; row++) {
  const y0 = T + row * m
  for (let x = L + (row % 2 ? m : 2 * m); x < R - 0.5; x += 2 * m) {
    lines.push({ d: `M${x} ${y0}V${y0 + m}`, tone: 'dim', ghost: false, over: 0, amp: 0.15, width: 1 })
  }
}
// The competition square, bold over the seams.
lines.push({ d: rect(cL, cT, cR, cB), amp: 0.4, width: 3 })
// Bow lines: two 1 m lines facing each other, 1.5 m either side of centre.
for (const s of [-1, 1]) lines.push({ d: `M${cx - 0.5 * m} ${cy + s * 1.5 * m}H${cx + 0.5 * m}`, ghost: false, over: 0, amp: 0.2, width: 2.4 })
// Referee's mark, 2 m behind the bow lines toward the front.
lines.push({ d: `M${cx - 0.3 * m} ${cy - 3 * m}H${cx + 0.3 * m}`, tone: 'dim', ghost: false, over: 0, amp: 0.2 })

export const martialArtsBoard: SportBoardSpec = {
  sport: 'martial-arts',
  name: 'Martial Arts',
  ...SPORT_BOARDS['martial-arts'],
  firstEvent: 'First meet',
  seed: 31,
  tints: [
    // The safety area is a darker band of mats around the competition square.
    { d: rect(L, T, R, B) + rect(cL, cT, cR, cB), opacity: 0.18, evenOdd: true },
    { d: rect(cL, cT, cR, cB), opacity: 0.06 },
  ],
  lines,
  finishMarks: [{ d: `M${cL} ${cT}H${cR}`, ghost: false, over: 0, amp: 0.2, width: 3.4 }],
  route: {
    // Step in from the back line, angle off, then drive forward to the match line.
    legs: [
      `M${cx - 50} ${cB - 16} Q${cx - 58} ${cy + 1.6 * m} ${cx - 14} ${cy + 1.5 * m}`,
      `M${cx - 14} ${cy + 1.5 * m} Q${cx + 50} ${cy + 0.6 * m} ${cx + 28} ${cy - 1.2 * m}`,
      `M${cx + 28} ${cy - 1.2 * m} Q${cx + 14} ${cT + 30} ${cx + 16} ${cT + 8}`,
    ],
    styles: ['cut', 'cut', 'cut'],
    ends: ['split', 'split', 'arrow'],
  },
  runOut: { x: cx + 16, y: cT - 16 },
  // Keep the whole tatami floor inside stage and paywall frames.
  frameBounds: { x0: L - 6, y0: T - 6, x1: R + 6, y1: B + 6 },
}
