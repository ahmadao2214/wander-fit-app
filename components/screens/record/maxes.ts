/** A core-lift one-rep max as the record screens show it (slugs from CORE_LIFT_SLUGS in convex/userMaxes.ts). */
export interface CoreMax {
  slug: 'back_squat' | 'bench_press' | 'trap_bar_deadlift'
  name: string
  /** Pounds. */
  value: number
}

/** Sample maxes for the Page 03 stories: Back squat 135 lb. */
export const SAMPLE_MAXES: readonly CoreMax[] = [
  { slug: 'back_squat', name: 'Back squat', value: 135 },
  { slug: 'bench_press', name: 'Bench press', value: 145 },
  { slug: 'trap_bar_deadlift', name: 'Trap bar deadlift', value: 235 },
]

/** Smallest plate jump the max sheet steps by, in pounds. */
export const MAX_STEP_LB = 5

export function formatPounds(value: number): string {
  return `${value} lb`
}

/** Parses a typed max; keeps digits only and caps at four digits. Returns null when empty. */
export function parsePounds(raw: string): number | null {
  const digits = raw.replace(/\D/g, '').slice(0, 4)
  if (!digits) return null
  return Number.parseInt(digits, 10)
}
