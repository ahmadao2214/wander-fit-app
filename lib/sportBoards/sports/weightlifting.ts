import { SPORT_BOARDS } from '../../drawingSlots'
import type { FieldLine, SportBoardSpec } from '../types'

// A 4 × 4 m Olympic lifting platform: the outer frame, the wooden deck down
// the middle where the lifter stands, the rubber drop zones either side where
// the plates land, and the bar loaded at the top. The front edge of the
// platform is the finish. 1 m = m board units.
const L = 30
const R = 310
const T = 80
const B = 360
const m = (R - L) / 4
const cx = (L + R) / 2
const wL = cx - m
const wR = cx + m
const rect = (x0: number, y0: number, x1: number, y1: number) => `M${x0} ${y0}H${x1}V${y1}H${x0}Z`

const lines: FieldLine[] = [
  // Platform frame, a double line for the steel edging.
  { d: rect(L, T, R, B), amp: 0.4, width: 2.4 },
  { d: rect(L + 5, T + 5, R - 5, B - 5), tone: 'dim', ghost: false, amp: 0.3 },
  // The wooden deck.
  { d: `M${wL} ${T + 5}V${B - 5}`, amp: 0.3 },
  { d: `M${wR} ${T + 5}V${B - 5}`, amp: 0.3 },
]
// Deck planks, with a few grain strokes.
for (let i = 1; i < 6; i++) lines.push({ d: `M${wL + (i * (wR - wL)) / 6} ${T + 5}V${B - 5}`, tone: 'dim', ghost: false, over: 0, amp: 0.2, width: 1 })
for (const [px, py] of [
  [1.5, 0.32],
  [3.5, 0.58],
  [2.5, 0.8],
  [4.5, 0.42],
] as const) {
  const x = wL + (px * (wR - wL)) / 6
  const y = T + py * (B - T)
  lines.push({ d: `M${x - 3} ${y}Q${x} ${y + 10} ${x + 2} ${y + 22}`, tone: 'ghost', ghost: false, over: 0, amp: 0.2 })
}
// Rubber drop zones: a grid of studs.
for (const [x0, x1] of [
  [L + 5, wL],
  [wR, R - 5],
] as const) {
  for (let y = T + 24; y < B - 12; y += 22) lines.push({ d: `M${x0 + 10} ${y}H${x1 - 10}`, tone: 'ghost', ghost: false, over: 0, amp: 0.15, dash: [3, 8] })
}

// The bar, loaded, resting at the top of the deck: bar, collars and plates.
const by = T + 0.55 * m
const sleeve = 1.08 * m
lines.push({ d: `M${cx - sleeve - 18} ${by}H${cx + sleeve + 18}`, amp: 0.2, width: 2.2 })
for (const s of [-1, 1]) {
  const x = cx + s * sleeve
  lines.push(
    // Collar.
    { d: `M${x - s * 6} ${by - 5}V${by + 5}`, ghost: false, over: 0, amp: 0.1 },
    // Bumper plates: a big plate and a smaller change plate outside it.
    { d: rect(Math.min(x, x + s * 9), by - 22, Math.max(x, x + s * 9), by + 22), ghost: false, amp: 0.2 },
    { d: rect(Math.min(x + s * 11, x + s * 16), by - 14, Math.max(x + s * 11, x + s * 16), by + 14), ghost: false, amp: 0.2 },
  )
}

export const weightliftingBoard: SportBoardSpec = {
  sport: 'weightlifting',
  name: 'Weightlifting',
  ...SPORT_BOARDS.weightlifting,
  firstEvent: 'First meet',
  seed: 61,
  tints: [
    { d: rect(wL, T + 5, wR, B - 5), opacity: 0.08 },
    { d: rect(L + 5, T + 5, wL, B - 5) + rect(wR, T + 5, R - 5, B - 5), opacity: 0.22 },
  ],
  lines,
  finishMarks: [{ d: `M${L} ${T}H${R}`, ghost: false, over: 0, amp: 0.2, width: 3.4 }],
  route: {
    // Walk on, set the feet, then the lift: through the bar to the front edge.
    legs: [
      `M${cx - 30} ${B - 22} Q${cx - 44} ${B - 70} ${cx - 10} ${B - 96}`,
      `M${cx - 10} ${B - 96} Q${cx + 30} ${B - 124} ${cx} ${by + 92}`,
      `M${cx} ${by + 92} V${T + 8}`,
    ],
    styles: ['cut', 'cut', 'cut'],
    ends: ['split', 'split', 'arrow'],
  },
  runOut: { x: cx, y: T - 16 },
  // Keep the whole platform inside stage and paywall frames.
  frameBounds: { x0: L - 6, y0: T - 6, x1: R + 6, y1: B + 6 },
}
