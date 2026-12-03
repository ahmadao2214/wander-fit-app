/**
 * The core lifts that support 1RM tracking, and what athletes call them.
 * Pure data: the app imports it as well as the Convex functions.
 */

/** The foundational compound movements used for intensity calculations. */
export const CORE_LIFT_SLUGS = ['back_squat', 'bench_press', 'trap_bar_deadlift'] as const

export type CoreLiftSlug = (typeof CORE_LIFT_SLUGS)[number]

/**
 * Every name an athlete might type or say for a core lift, lower-case, the
 * lift's own name first. Matching code should use this list as is rather than
 * keep its own. Product decisions, not general gym usage: "chest press" means
 * Bench Press, and a bare "squat" means Back Squat. A bare "deadlift" names no
 * core lift (a conventional deadlift isn't the trap bar), nor do variations
 * like "front squat".
 */
export const CORE_LIFT_NAMES = {
  back_squat: ['back squat', 'squat', 'barbell squat', 'barbell back squat'],
  bench_press: ['bench press', 'bench', 'chest press', 'barbell bench press', 'flat bench press'],
  trap_bar_deadlift: [
    'trap bar deadlift',
    'trap bar',
    'trap bar dead lift',
    'hex bar deadlift',
    'hex bar',
    'hex bar dead lift',
  ],
} as const satisfies Record<CoreLiftSlug, readonly string[]>
