import { SPORT_BOARDS } from '../../drawingSlots'
import type { ChalkDot, FieldLine, SportBoardSpec } from '../types'

// A 54 × 42 ft competition spring floor: nine 6 ft strips laid front to back,
// velcro seams dashed between them, the centre X and a symmetrical stunt
// formation. The judges sit at the top, so the front edge is the finish.
// 1 ft = f board units.
const L = 17
const R = 323
const f = (R - L) / 54
const T = 96
const B = T + 42 * f
const strip = 6 * f
const cx = (L + R) / 2
const cy = (T + B) / 2
const rect = (x0: number, y0: number, x1: number, y1: number) => `M${x0} ${y0}H${x1}V${y1}H${x0}Z`

const lines: FieldLine[] = [{ d: rect(L, T, R, B), amp: 0.5 }]
// Velcro seams between the nine strips.
for (let i = 1; i < 9; i++) {
  const x = L + i * strip
  lines.push({ d: `M${x} ${T}V${B}`, tone: 'dim', ghost: false, over: 0, amp: 0.2, dash: [7, 4] })
  // Seam ticks on the front and back edges, where the strips are numbered.
  lines.push({ d: `M${x} ${T - 6}V${T}`, tone: 'dim', ghost: false, over: 0, amp: 0.1 })
  lines.push({ d: `M${x} ${B}V${B + 6}`, tone: 'dim', ghost: false, over: 0, amp: 0.1 })
}
// The centre X.
const xr = 7
lines.push({ d: `M${cx - xr} ${cy - xr}L${cx + xr} ${cy + xr}`, ghost: false, over: 0.5, amp: 0.2, width: 2.2 })
lines.push({ d: `M${cx + xr} ${cy - xr}L${cx - xr} ${cy + xr}`, ghost: false, over: 0.5, amp: 0.2, width: 2.2 })

// Stunt groups: a front pair, a wide middle row and back bases, mirrored about the centre strip.
const dots: ChalkDot[] = []
for (const [dx, dy] of [
  [2 * strip, -9 * f],
  [3.5 * strip, -3 * f],
  [3 * strip, 6 * f],
  [1.5 * strip, 13 * f],
] as const) {
  dots.push({ x: cx - dx, y: cy + dy, r: 3.2 }, { x: cx + dx, y: cy + dy, r: 3.2 })
}

export const cheerleadingBoard: SportBoardSpec = {
  sport: 'cheerleading',
  name: 'Cheerleading',
  ...SPORT_BOARDS.cheerleading,
  firstEvent: 'First meet',
  seed: 53,
  tints: [
    { d: rect(L, T, R, B), opacity: 0.08 },
    // The centre strip, where the flyer lands their mark.
    { d: rect(L + 4 * strip, T, L + 5 * strip, B), opacity: 0.1 },
  ],
  lines,
  dots,
  finishMarks: [{ d: `M${L} ${T}H${R}`, ghost: false, over: 0, amp: 0.2, width: 3.2 }],
  route: {
    // From the back corner, across to the centre X, then to the front.
    legs: [
      `M${cx - 2.6 * strip} ${B - 18} Q${cx - 3 * strip} ${cy + 9 * f} ${cx - 1.1 * strip} ${cy + 6 * f}`,
      `M${cx - 1.1 * strip} ${cy + 6 * f} Q${cx + 4} ${cy + 5 * f} ${cx} ${cy}`,
      `M${cx} ${cy} Q${cx + 0.9 * strip} ${cy - 9 * f} ${cx + 0.7 * strip} ${T + 8}`,
    ],
    styles: ['cut', 'cut', 'cut'],
    ends: ['split', 'split', 'arrow'],
  },
  runOut: { x: cx + 0.7 * strip, y: T - 16 },
  // Keep the whole floor and its seam ticks inside stage and paywall frames.
  frameBounds: { x0: L - 6, y0: T - 10, x1: R + 6, y1: B + 10 },
}
