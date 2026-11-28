import React from 'react'
import { Platform, Pressable, type ViewStyle } from 'react-native'
import { Text, XStack, YStack, type ColorTokens } from 'tamagui'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { RADIUS_ROLES } from '../../lib/spaceScale'
import { MUTED_ALPHA, resolveSportSlug, sportTheme, type Scheme, type Sport } from '../../lib/sportTokens'
import { thirdCell, type PhaseName, type TodaySeason } from '../../lib/todayScorebug'
import { TYPE_SCALE } from '../../lib/typeScale'

const TABULAR_NUMS = { fontVariant: ['tabular-nums' as const] }
const LABEL_TRACKING = 0.96
const WEEK_VALUE_SIZE = 24
const WEEK_VALUE_LINE_HEIGHT = 28

function hexToRgba(hex: string, alpha: number): ColorTokens {
  const clean = hex.replace(/^#/, '')
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})` as ColorTokens
}

export interface ScorebugProps {
  sport: Sport | string
  scheme: Scheme
  week: number
  phase: PhaseName
  phaseStep: number
  phaseOf: number
  season: TodaySeason
  surface?: 'instrument' | 'board'
  onPress?: () => void
  testID?: string
}

/**
 * Three-cell Today / Program instrument readout (DESIGN.md, lib/todayScorebug.ts).
 * Cell 1: Week (marker in Barlow Condensed, tabular).
 * Cell 2: Phase (words only — Build, Train, Sharpen never get a background fill).
 * Cell 3: Time / Plan / Season (words from thirdCell(season)).
 */
export function Scorebug({
  sport,
  scheme,
  week,
  phase,
  phaseStep,
  phaseOf,
  season,
  surface = 'instrument',
  onPress,
  testID,
}: ScorebugProps) {
  const reducedMotion = useReducedMotion()
  const theme = sportTheme(resolveSportSlug(sport), scheme)
  const wordsHex = scheme === 'chalkboard' ? theme.chalk.hex : theme.ink.hex
  const words = wordsHex as ColorTokens
  const marker = theme.marker.hex as ColorTokens
  const background = (
    surface === 'board' ? theme.boardSurface.hex : theme.instrumentBackground.hex
  ) as ColorTokens
  const borderColor = hexToRgba(wordsHex, MUTED_ALPHA)

  const third = thirdCell(season)
  const phaseValue = `${phase} ${phaseStep}/${phaseOf}`
  const summary = `Week ${week}, ${phase} ${phaseStep} of ${phaseOf}, ${third.label} ${third.value}.`
  const accessibilityLabel = onPress ? `${summary} Open Program.` : summary
  const baseId = testID ?? 'scorebug'

  const container = (
    <XStack
      testID={onPress ? `${baseId}-surface` : baseId}
      accessible={!onPress}
      accessibilityRole={onPress ? undefined : 'summary'}
      accessibilityLabel={onPress ? undefined : accessibilityLabel}
      flexWrap="wrap"
      items="stretch"
      width="100%"
      minH={44}
      rounded={RADIUS_ROLES.container}
      borderWidth={1}
      borderColor={borderColor}
      bg={background}
    >
      <YStack
        testID={`${baseId}-week`}
        flex={1}
        minW={88}
        minH={44}
        px="$3"
        py="$2"
        items="flex-start"
        justify="center"
        gap="$0.5"
      >
        <Text
          fontFamily="$body"
          fontSize={TYPE_SCALE.caption.size}
          lineHeight={TYPE_SCALE.caption.lineHeight}
          fontWeight="700"
          letterSpacing={LABEL_TRACKING}
          text="left"
          color={words}
          opacity={MUTED_ALPHA}
        >
          WEEK
        </Text>
        <Text
          testID={`${baseId}-week-value`}
          fontFamily="$display"
          fontWeight="700"
          fontSize={WEEK_VALUE_SIZE}
          lineHeight={WEEK_VALUE_LINE_HEIGHT}
          text="left"
          color={marker}
          style={TABULAR_NUMS}
        >
          {String(week)}
        </Text>
      </YStack>

      <YStack
        testID={`${baseId}-phase`}
        flex={1}
        minW={108}
        minH={44}
        px="$3"
        py="$2"
        items="flex-start"
        justify="center"
        gap="$0.5"
      >
        <Text
          fontFamily="$body"
          fontSize={TYPE_SCALE.caption.size}
          lineHeight={TYPE_SCALE.caption.lineHeight}
          fontWeight="700"
          letterSpacing={LABEL_TRACKING}
          text="left"
          color={words}
          opacity={MUTED_ALPHA}
        >
          PHASE
        </Text>
        <Text
          testID={`${baseId}-phase-value`}
          fontFamily="$body"
          fontWeight="700"
          fontSize={TYPE_SCALE.section.size}
          lineHeight={TYPE_SCALE.section.lineHeight}
          text="left"
          color={words}
          style={TABULAR_NUMS}
        >
          {phaseValue}
        </Text>
      </YStack>

      <YStack
        testID={`${baseId}-third`}
        flex={1}
        minW={116}
        minH={44}
        px="$3"
        py="$2"
        items="flex-start"
        justify="center"
        gap="$0.5"
      >
        <Text
          fontFamily="$body"
          fontSize={TYPE_SCALE.caption.size}
          lineHeight={TYPE_SCALE.caption.lineHeight}
          fontWeight="700"
          letterSpacing={LABEL_TRACKING}
          text="left"
          color={words}
          opacity={MUTED_ALPHA}
        >
          {third.label.toUpperCase()}
        </Text>
        <Text
          testID={`${baseId}-third-value`}
          fontFamily="$body"
          fontWeight="700"
          fontSize={TYPE_SCALE.section.size}
          lineHeight={TYPE_SCALE.section.lineHeight}
          text="left"
          color={words}
          style={TABULAR_NUMS}
        >
          {third.value}
        </Text>
      </YStack>
    </XStack>
  )

  if (!onPress) {
    return container
  }

  return (
    <Pressable
      onPress={onPress}
      testID={baseId}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }): ViewStyle => ({
        width: '100%',
        cursor: Platform.OS === 'web' ? 'pointer' : 'auto',
        ...(pressed
          ? reducedMotion === false
            ? { opacity: 0.88, transform: [{ scale: 0.985 }] }
            : { opacity: 0.88 }
          : {}),
      })}
    >
      {container}
    </Pressable>
  )
}

export default Scorebug
