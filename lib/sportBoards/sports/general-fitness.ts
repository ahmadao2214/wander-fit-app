import { SPORT_BOARDS } from '../../drawingSlots'
import type { ChalkDot, FieldLabel, FieldLine, SportBoardSpec } from '../types'

// A functional training floor: a 25 m sled turf lane down the middle, hashed
// every metre and marked every 5 m, between training bays on the rubber
// floor either side. The far end of the turf is the finish.
// 1 m = m board units along the lane.
const L = 16
const R = 324
const T = 66
const B = 382
const cx = (L + R) / 2
const lane = 40
const tL = cx - lane
const tR = cx + lane
const y0 = B - 14
const y25 = T + 18
const m = (y0 - y25) / 25
const at = (metres: number) => y0 - metres * m
const rect = (x0: number, y0r: number, x1: number, y1: number) => `M${x0} ${y0r}H${x1}V${y1}H${x0}Z`

const lines: FieldLine[] = [
  // Floor edge.
  { d: rect(L, T, R, B), tone: 'dim', ghost: false, amp: 0.4 },
  // Turf lane edges.
  { d: `M${tL} ${T}V${B}`, amp: 0.3 },
  { d: `M${tR} ${T}V${B}`, amp: 0.3 },
]
// Metre hashes on both edges; a full line across every 5 m.
for (let i = 0; i <= 25; i++) {
  const y = at(i)
  if (i % 5 === 0) lines.push({ d: `M${tL} ${y}H${tR}`, tone: i === 0 ? 'line' : 'dim', ghost: false, over: 0, amp: 0.2 })
  else {
    lines.push({ d: `M${tL} ${y}H${tL + 7}`, tone: 'dim', ghost: false, over: 0, amp: 0.1, width: 1.2 })
    lines.push({ d: `M${tR - 7} ${y}H${tR}`, tone: 'dim', ghost: false, over: 0, amp: 0.1, width: 1.2 })
  }
}
// Training bays: three stations a side, rack outlines on the left, open bays on the right.
const bayL0 = L + 12
const bayL1 = tL - 44
const bayR0 = tR + 12
const bayR1 = R - 12
const bays = [0, 1, 2].map((i) => ({ y0: T + 14 + i * 100, y1: T + 14 + i * 100 + 86 }))
const dots: ChalkDot[] = []
for (const b of bays) {
  lines.push({ d: rect(bayL0, b.y0, bayL1, b.y1), tone: 'dim', ghost: false, amp: 0.3 })
  lines.push({ d: rect(bayR0, b.y0, bayR1, b.y1), tone: 'dim', ghost: false, amp: 0.3 })
  // Rack uprights in the left bays.
  lines.push({ d: `M${bayL0 + 10} ${b.y0 + 22}H${bayL1 - 10}`, tone: 'dim', ghost: false, over: 0, amp: 0.2 })
  // Kettlebell spots in the right bays.
  for (const dx of [0.3, 0.7]) dots.push({ x: bayR0 + dx * (bayR1 - bayR0), y: (b.y0 + b.y1) / 2, r: 2.6, tone: 'dim' })
}
const labels: FieldLabel[] = [0, 5, 10, 15, 20, 25].map((i) => ({ text: `${i}`, x: tL - 6, y: at(i) + 5, anchor: 'end' }))

export const generalFitnessBoard: SportBoardSpec = {
  sport: 'general-fitness',
  name: 'General Fitness',
  ...SPORT_BOARDS['general-fitness'],
  firstEvent: 'First meet',
  seed: 71,
  tints: [
    { d: rect(L, T, R, B), opacity: 0.06 },
    { d: rect(tL, T, tR, B), opacity: 0.18 },
  ],
  lines,
  dots,
  labels,
  finishMarks: [{ d: `M${tL} ${y25}H${tR}`, ghost: false, over: 0, amp: 0.2, width: 3.4 }],
  route: {
    // Sled push: drive off the line, settle into the lane, finish strong.
    legs: [
      `M${cx - 12} ${at(0.6)} Q${cx - 18} ${at(5)} ${cx - 4} ${at(9)}`,
      `M${cx - 4} ${at(9)} Q${cx + 16} ${at(13)} ${cx + 8} ${at(17)}`,
      `M${cx + 8} ${at(17)} Q${cx + 2} ${at(21)} ${cx + 4} ${at(24.4)}`,
    ],
    styles: ['cut', 'cut', 'cut'],
    ends: ['split', 'split', 'arrow'],
  },
  runOut: { x: cx + 4, y: y25 - 14 },
  // Keep the whole floor, bays and lane inside stage and paywall frames.
  frameBounds: { x0: L - 6, y0: T - 6, x1: R + 6, y1: B + 6 },
}
