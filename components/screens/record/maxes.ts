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

/** A 1RM above this is rejected, matching convex/userMaxes.ts. */
export const MAX_POUNDS = 2000

export function formatPounds(value: number): string {
  return `${value} lb`
}

/**
 * The characters a max field keeps: up to four digits, then one decimal place.
 * A decimal point stays while the athlete is still typing it.
 */
export function sanitizePoundsDraft(raw: string): string {
  let out = ''
  let digits = 0
  let seenDot = false
  let decimals = 0
  for (const ch of raw) {
    if (ch >= '0' && ch <= '9') {
      if (!seenDot) {
        if (digits >= 4) continue
        digits += 1
      } else if (decimals >= 1) {
        continue
      } else {
        decimals += 1
      }
      out += ch
    } else if (ch === '.' && !seenDot && digits > 0) {
      seenDot = true
      out += ch
    }
  }
  return out
}

/** Parses a typed max. Returns null when the field is empty. */
export function parsePounds(raw: string): number | null {
  const draft = sanitizePoundsDraft(raw)
  if (!draft || draft === '.') return null
  const value = Number(draft.endsWith('.') ? draft.slice(0, -1) : draft)
  return Number.isFinite(value) ? value : null
}

/** A 1RM the app will save: positive, and not above the existing cap. */
export function isSavableMax(value: number | null): value is number {
  return value !== null && value > 0 && value <= MAX_POUNDS
}
