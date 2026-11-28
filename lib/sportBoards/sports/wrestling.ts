import { SPORT_BOARDS } from '../../drawingSlots'
import type { FieldLine, SportBoardSpec } from '../types'

// A 12 m square wrestling mat: the 9 m protection circle, the 7 m central
// wrestling area inside it (the tinted passivity ring between them), the 1 m
// centre circle and the two starting lines. The top of the circle is the
// finish. 1 m = m board units.
const L = 20
const R = 320
const T = 70
const B = 370
const m = (R - L) / 12
const cx = (L + R) / 2
const cy = (T + B) / 2
const rOut = 4.5 * m
const rIn = 3.5 * m
const rCentre = 0.5 * m
const circle = (r: number) => `M${cx - r} ${cy}A${r} ${r} 0 1 1 ${cx + r} ${cy}A${r} ${r} 0 1 1 ${cx - r} ${cy}Z`

const lines: FieldLine[] = [
  // Mat edge.
  { d: `M${L} ${T}H${R}V${B}H${L}Z`, amp: 0.5 },
  // Protection circle and the bold central wrestling circle.
  { d: circle(rOut), amp: 0.5 },
  { d: circle(rIn), amp: 0.5, width: 2.6 },
  // Centre circle.
  { d: circle(rCentre), ghost: false, amp: 0.3 },
  // The two parallel starting lines, one either side of the centre circle.
  { d: `M${cx - 0.6 * m} ${cy - 0.9 * m}H${cx + 0.6 * m}`, ghost: false, over: 0, amp: 0.2, width: 2.2 },
  { d: `M${cx - 0.6 * m} ${cy + 0.9 * m}H${cx + 0.6 * m}`, ghost: false, over: 0, amp: 0.2, width: 2.2 },
]
// Corner marks: the two wrestlers' corners, diagonal ticks just outside the circle.
for (const [sx, sy] of [
  [-1, -1],
  [1, 1],
] as const) {
  const x = cx + sx * 5.1 * m
  const y = cy + sy * 5.1 * m
  lines.push({ d: `M${x - sx * 0.7 * m} ${y}L${x} ${y}L${x} ${y - sy * 0.7 * m}`, tone: 'dim', ghost: false, over: 0, amp: 0.2 })
}

// The finish: the top arc of the protection circle, 25° either side of centre.
const a = (25 * Math.PI) / 180
const fx = rOut * Math.sin(a)
const fy = cy - rOut * Math.cos(a)

export const wrestlingBoard: SportBoardSpec = {
  sport: 'wrestling',
  name: 'Wrestling',
  ...SPORT_BOARDS.wrestling,
  firstEvent: 'First meet',
  seed: 23,
  tints: [
    { d: `M${L} ${T}H${R}V${B}H${L}Z`, opacity: 0.07 },
    { d: circle(rOut) + circle(rIn), opacity: 0.2, evenOdd: true },
    { d: circle(rCentre), opacity: 0.12 },
  ],
  lines,
  finishMarks: [{ d: `M${cx - fx} ${fy}A${rOut} ${rOut} 0 0 1 ${cx + fx} ${fy}`, ghost: false, over: 0, amp: 0.2, width: 3.2 }],
  route: {
    // Shot from the back of the circle, circle to the side, drive to the top edge.
    legs: [
      `M${cx - 36} ${cy + 2.9 * m} Q${cx - 58} ${cy + 1.2 * m} ${cx - 22} ${cy + 0.6 * m}`,
      `M${cx - 22} ${cy + 0.6 * m} Q${cx + 40} ${cy} ${cx + 26} ${cy - 1.4 * m}`,
      `M${cx + 26} ${cy - 1.4 * m} Q${cx + 14} ${cy - 2.8 * m} ${cx + 4} ${cy - 4.1 * m}`,
    ],
    styles: ['cut', 'cut', 'cut'],
    ends: ['split', 'split', 'arrow'],
  },
  runOut: { x: cx + 2, y: cy - rOut - 16 },
  // Keep the whole square mat inside stage and paywall frames.
  frameBounds: { x0: L - 6, y0: T - 6, x1: R + 6, y1: B + 6 },
}
