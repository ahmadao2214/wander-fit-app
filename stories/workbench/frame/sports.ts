import {
  SCHEMES,
  SPORTS,
  sportTheme,
  type Scheme,
  type Sport,
  type SportTheme,
} from '../../../lib/sportTokens'

/**
 * Every sport the app seeds, by slug (the keys of SPORT_ANIMATIONS in
 * lib/sportAnimations.ts), with the name the toolbar shows.
 */
export const SPORT_NAMES = {
  basketball: 'Basketball',
  soccer: 'Soccer',
  'track-sprints-jumps': 'Track (Sprints/Jumps)',
  football: 'Football',
  baseball: 'Baseball',
  softball: 'Softball',
  volleyball: 'Volleyball',
  tennis: 'Tennis',
  badminton: 'Badminton',
  racquetball: 'Racquetball',
  lacrosse: 'Lacrosse',
  'field-hockey': 'Field Hockey',
  rugby: 'Rugby',
  'ultimate-frisbee': 'Ultimate Frisbee',
  cricket: 'Cricket',
  'ice-hockey': 'Ice Hockey',
  swimming: 'Swimming',
  diving: 'Diving',
  'track-distance': 'Track (Distance)',
  'cross-country': 'Cross Country',
  golf: 'Golf',
  wrestling: 'Wrestling',
  'martial-arts': 'Martial Arts',
  gymnastics: 'Gymnastics',
  cheerleading: 'Cheerleading',
  weightlifting: 'Weightlifting',
  'general-fitness': 'General Fitness',
} as const

export type SportSlug = keyof typeof SPORT_NAMES
export const SPORT_SLUGS = Object.keys(SPORT_NAMES) as SportSlug[]
export const DEFAULT_SPORT: SportSlug = 'basketball'
export const DEFAULT_SCHEME: Scheme = 'chalkboard'
export { SCHEMES, type Scheme }

export function isSportSlug(value: unknown): value is SportSlug {
  return typeof value === 'string' && value in SPORT_NAMES
}

export function isScheme(value: unknown): value is Scheme {
  return typeof value === 'string' && (SCHEMES as readonly string[]).includes(value)
}

/** The sport whose tokens lib/sportTokens.ts has; basketball until a sport gets its own. */
export function tokenSport(slug: SportSlug): Sport {
  return (SPORTS as readonly string[]).includes(slug) ? (slug as Sport) : 'basketball'
}

/** The sport's colours for a scheme, falling back to basketball's. */
export function themeFor(slug: SportSlug, scheme: Scheme): SportTheme {
  return sportTheme(tokenSport(slug), scheme)
}
