import React from 'react'
import { Text, type ColorTokens, type GetProps } from 'tamagui'
import type { Scheme, Sport } from '../../lib/sportTokens'
import { MIN_FONT_SIZE, TYPE_SCALE } from '../../lib/typeScale'
import { MUTED_OPACITY, useSystemRoles, type SystemColorRoles } from './tokens'

export { MIN_FONT_SIZE, TYPE_SCALE }

/** Fixed-width digits for values the athlete counts (scorebug, loads, reps, sets). */
export const numeric = { fontVariant: ['tabular-nums' as const] }

/** Tracking for uppercase Overline / LabelCaption (`0.08em` at 12pt). */
export const OVERLINE_LETTER_SPACING = 0.96

export type SystemTextColor = 'words' | 'marker' | 'buttonLabel' | ColorTokens

export type SystemTextProps = Omit<GetProps<typeof Text>, 'color'> & {
  /** Apply tabular figures (`fontVariant: ['tabular-nums']`). */
  numeric?: boolean
  /** Semantic role alias (`'words' | 'marker' | 'buttonLabel'`) or explicit colour token. */
  color?: SystemTextColor
  /** Optional sport override when outside or overriding `SystemThemeProvider`. */
  sport?: Sport | string
  /** Optional scheme override when outside or overriding `SystemThemeProvider`. */
  scheme?: Scheme
}

function resolveTextColor(
  color: SystemTextColor | undefined,
  roles: SystemColorRoles,
): ColorTokens {
  if (!color || color === 'words') return roles.words
  if (color === 'marker') return roles.marker
  if (color === 'buttonLabel') return roles.buttonLabel
  return color
}

function mergeNumericStyle(
  isNumeric: boolean | undefined,
  style: SystemTextProps['style'],
): SystemTextProps['style'] {
  if (!isNumeric) return style
  if (!style) return numeric
  return (Array.isArray(style) ? [numeric, ...style] : [numeric, style]) as SystemTextProps['style']
}

/**
 * Display — Barlow Condensed (`$display`), 28/34, Bold, full opacity.
 * Used for the one screen title and the scorebug week number.
 */
export function Display({
  numeric: isNumeric,
  color,
  sport,
  scheme,
  style,
  accessibilityRole = 'header',
  ...props
}: SystemTextProps) {
  const roles = useSystemRoles({ sport, scheme })
  return (
    <Text
      fontFamily="$display"
      fontWeight="700"
      fontSize={TYPE_SCALE.display.size}
      lineHeight={TYPE_SCALE.display.lineHeight}
      color={resolveTextColor(color, roles)}
      accessibilityRole={accessibilityRole}
      style={mergeNumericStyle(isNumeric, style)}
      {...props}
    />
  )
}

/**
 * Title — Plus Jakarta Sans Bold (`$body`), 24/30, full opacity.
 * Used for a person's name or a detail screen's heading under Display.
 */
export function Title({
  numeric: isNumeric,
  color,
  sport,
  scheme,
  style,
  ...props
}: SystemTextProps) {
  const roles = useSystemRoles({ sport, scheme })
  return (
    <Text
      fontFamily="$body"
      fontWeight="700"
      fontSize={TYPE_SCALE.title.size}
      lineHeight={TYPE_SCALE.title.lineHeight}
      color={resolveTextColor(color, roles)}
      style={mergeNumericStyle(isNumeric, style)}
      {...props}
    />
  )
}

/**
 * SectionTitle — Plus Jakarta Sans SemiBold (`$body`), 18/24, full opacity.
 * Used for a group of content on a screen; announced as a heading.
 */
export function SectionTitle({
  numeric: isNumeric,
  color,
  sport,
  scheme,
  style,
  accessibilityRole = 'header',
  ...props
}: SystemTextProps) {
  const roles = useSystemRoles({ sport, scheme })
  return (
    <Text
      fontFamily="$body"
      fontWeight="600"
      fontSize={TYPE_SCALE.section.size}
      lineHeight={TYPE_SCALE.section.lineHeight}
      color={resolveTextColor(color, roles)}
      accessibilityRole={accessibilityRole}
      style={mergeNumericStyle(isNumeric, style)}
      {...props}
    />
  )
}

/**
 * Body — Plus Jakarta Sans Regular (`$body`), 16/24, full opacity.
 * Used for values, rows, and controls.
 */
export function Body({
  numeric: isNumeric,
  color,
  sport,
  scheme,
  style,
  ...props
}: SystemTextProps) {
  const roles = useSystemRoles({ sport, scheme })
  return (
    <Text
      fontFamily="$body"
      fontWeight="400"
      fontSize={TYPE_SCALE.body.size}
      lineHeight={TYPE_SCALE.body.lineHeight}
      color={resolveTextColor(color, roles)}
      style={mergeNumericStyle(isNumeric, style)}
      {...props}
    />
  )
}

/**
 * Supporting — Plus Jakarta Sans Regular (`$body`), 14/20, words at 0.72 opacity.
 * Used for a secondary line under a row or value.
 */
export function Supporting({
  numeric: isNumeric,
  color,
  sport,
  scheme,
  style,
  opacity = MUTED_OPACITY,
  ...props
}: SystemTextProps) {
  const roles = useSystemRoles({ sport, scheme })
  return (
    <Text
      fontFamily="$body"
      fontWeight="400"
      fontSize={TYPE_SCALE.supporting.size}
      lineHeight={TYPE_SCALE.supporting.lineHeight}
      color={resolveTextColor(color, roles)}
      opacity={opacity}
      style={mergeNumericStyle(isNumeric, style)}
      {...props}
    />
  )
}

/**
 * Caption — Plus Jakarta Sans Regular (`$body`), 12/16, words at 0.72 opacity.
 * Nonessential note. Never below 12pt.
 */
export function Caption({
  numeric: isNumeric,
  color,
  sport,
  scheme,
  style,
  opacity = MUTED_OPACITY,
  ...props
}: SystemTextProps) {
  const roles = useSystemRoles({ sport, scheme })
  return (
    <Text
      fontFamily="$body"
      fontWeight="400"
      fontSize={TYPE_SCALE.caption.size}
      lineHeight={TYPE_SCALE.caption.lineHeight}
      color={resolveTextColor(color, roles)}
      opacity={opacity}
      style={mergeNumericStyle(isNumeric, style)}
      {...props}
    />
  )
}

/**
 * Overline — Uppercase Caption, Bold, 12/16, 0.08em tracking (`0.96`), words at 0.72 opacity.
 * Used for scorebug and fact labels.
 */
export function Overline({
  numeric: isNumeric,
  color,
  sport,
  scheme,
  style,
  opacity = MUTED_OPACITY,
  ...props
}: SystemTextProps) {
  const roles = useSystemRoles({ sport, scheme })
  return (
    <Text
      fontFamily="$body"
      fontWeight="700"
      fontSize={TYPE_SCALE.caption.size}
      lineHeight={TYPE_SCALE.caption.lineHeight}
      letterSpacing={OVERLINE_LETTER_SPACING}
      textTransform="uppercase"
      color={resolveTextColor(color, roles)}
      opacity={opacity}
      style={mergeNumericStyle(isNumeric, style)}
      {...props}
    />
  )
}

/** Alias for `Overline` (uppercase scorebug / fact label caption). */
export const LabelCaption = Overline
