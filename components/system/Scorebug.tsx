import React from 'react'
import { Platform, Pressable, type ViewStyle } from 'react-native'
import { ChevronRight } from '@tamagui/lucide-icons'
import { Text, XStack, YStack, type ColorTokens } from 'tamagui'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import {
  MUTED_ALPHA,
  resolveSportSlug,
  sportTheme,
  type Scheme,
  type Sport,
} from '../../lib/sportTokens'
import { MAX_FONT_SCALE, TYPE_SCALE } from '../../lib/typeScale'
import { useScaledType } from './textScale'

const TABULAR_NUMS = { fontVariant: ['tabular-nums' as const] }
const LABEL_TRACKING = 0.96
/** The readout's height on both tabs, so switching between Today and Program moves nothing. */
export const SCOREBUG_HEIGHT = 44
const CHEVRON = 18

export interface ScorebugProps {
  sport: Sport | string
  scheme: Scheme
  week: number
  /** The readout is one button (Today: opens Program), with a chevron after it. */
  onPress?: () => void
  testID?: string
}

/**
 * The athlete's week on Today and Program (DESIGN.md): "WEEK" in the
 * words, then the number in the marker, Barlow Condensed, tabular, on one
 * baseline. No box and no other cell: the phase lives on Program's slider
 * and week card. It is 44pt tall on both tabs. On Today the readout is a
 * button that opens Program, with a chevron after it.
 */
export function Scorebug({ sport, scheme, week, onPress, testID }: ScorebugProps) {
  const reducedMotion = useReducedMotion()
  const labelType = useScaledType(TYPE_SCALE.caption, MAX_FONT_SCALE.overline)
  const valueType = useScaledType(TYPE_SCALE.display, MAX_FONT_SCALE.display)
  const theme = sportTheme(resolveSportSlug(sport), scheme)
  const words = (scheme === 'chalkboard' ? theme.chalk.hex : theme.ink.hex) as ColorTokens
  const marker = theme.marker.hex as ColorTokens

  const summary = `Week ${week}.`
  const accessibilityLabel = onPress ? `${summary} Open Program.` : summary
  const baseId = testID ?? 'scorebug'

  const readout = (
    <XStack
      testID={onPress ? `${baseId}-surface` : baseId}
      accessible={!onPress}
      accessibilityRole={onPress ? undefined : 'summary'}
      accessibilityLabel={onPress ? undefined : accessibilityLabel}
      self="flex-start"
      minH={SCOREBUG_HEIGHT}
      items="center"
      gap="$1.5"
    >
      <XStack testID={`${baseId}-week`} items="baseline" gap="$2">
        <Text
          fontFamily="$body"
          fontSize={labelType.fontSize}
          lineHeight={labelType.lineHeight}
          maxFontSizeMultiplier={MAX_FONT_SCALE.overline}
          fontWeight="700"
          letterSpacing={LABEL_TRACKING}
          color={words}
          opacity={MUTED_ALPHA}
        >
          WEEK
        </Text>
        <Text
          testID={`${baseId}-week-value`}
          fontFamily="$display"
          fontWeight="700"
          fontSize={valueType.fontSize}
          lineHeight={valueType.lineHeight}
          maxFontSizeMultiplier={MAX_FONT_SCALE.display}
          color={marker}
          style={TABULAR_NUMS}
        >
          {String(week)}
        </Text>
      </XStack>
      {onPress ? (
        <YStack aria-hidden opacity={MUTED_ALPHA} testID={`${baseId}-chevron`}>
          <ChevronRight size={CHEVRON} color={words} />
        </YStack>
      ) : null}
    </XStack>
  )

  if (!onPress) {
    return readout
  }

  return (
    <Pressable
      onPress={onPress}
      testID={baseId}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }): ViewStyle => ({
        alignSelf: 'flex-start',
        minHeight: SCOREBUG_HEIGHT,
        minWidth: SCOREBUG_HEIGHT,
        cursor: Platform.OS === 'web' ? 'pointer' : 'auto',
        ...(pressed
          ? reducedMotion === false
            ? { opacity: 0.88, transform: [{ scale: 0.97 }] }
            : { opacity: 0.88 }
          : {}),
      })}
    >
      {readout}
    </Pressable>
  )
}

export default Scorebug
