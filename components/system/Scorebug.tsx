import React, { type ReactNode } from 'react'
import { Platform, Pressable, type ViewStyle } from 'react-native'
import { Text, XStack, YStack, type ColorTokens } from 'tamagui'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { RADIUS_ROLES } from '../../lib/spaceScale'
import {
  MUTED_ALPHA,
  resolveSportSlug,
  sportTheme,
  type Scheme,
  type Sport,
} from '../../lib/sportTokens'
import type { PhaseName } from '../../lib/todayScorebug'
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
  surface?: 'instrument' | 'board'
  /** The whole scorebug is one button (Today: opens Program). */
  onPress?: () => void
  testID?: string
}

function CellLabel({ words, children }: { words: ColorTokens; children: string }) {
  return (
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
      {children}
    </Text>
  )
}

function Cell({ testID, minW, children }: { testID: string; minW: number; children: ReactNode }) {
  return (
    <YStack
      testID={testID}
      flex={1}
      minW={minW}
      minH={44}
      px="$3"
      py="$2"
      items="flex-start"
      justify="center"
      gap="$0.5"
    >
      {children}
    </YStack>
  )
}

/**
 * Two-cell Today / Program instrument readout (DESIGN.md).
 * Cell 1: Week (marker in Barlow Condensed, tabular).
 * Cell 2: Phase (words only — Build, Train, Sharpen never get a background fill).
 * No Season cell: season length and the first-game date are undecided.
 */
export function Scorebug({
  sport,
  scheme,
  week,
  phase,
  phaseStep,
  phaseOf,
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

  const phaseValue = `${phase} ${phaseStep}/${phaseOf}`
  const phaseSpoken = `${phase} ${phaseStep} of ${phaseOf}`
  const summary = `Week ${week}, ${phaseSpoken}.`
  const accessibilityLabel = onPress ? `${summary} Open Program.` : summary
  const baseId = testID ?? 'scorebug'

  const weekValue = (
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
  )

  const phaseText = (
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
  )

  const weekCell = (
    <Cell testID={`${baseId}-week`} minW={88}>
      <CellLabel words={words}>WEEK</CellLabel>
      {weekValue}
    </Cell>
  )

  const phaseCell = (
    <Cell testID={`${baseId}-phase`} minW={108}>
      <CellLabel words={words}>PHASE</CellLabel>
      {phaseText}
    </Cell>
  )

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
      {weekCell}
      {phaseCell}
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
