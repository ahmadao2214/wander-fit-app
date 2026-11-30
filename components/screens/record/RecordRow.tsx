import React, { type ReactNode } from 'react'
import { Platform, Pressable } from 'react-native'
import { ChevronRight, ExternalLink } from '@tamagui/lucide-icons'
import { XStack, YStack, type ColorTokens } from 'tamagui'
import { SPACE } from '../../../lib/spaceScale'
import type { Scheme, Sport } from '../../../lib/sportTokens'
import {
  Body,
  Divider,
  MUTED_OPACITY,
  Overline,
  Supporting,
  SurfaceCard,
  useSystemRoles,
} from '../../system'

export const RECORD_ROW_MIN_HEIGHT = 52

/** A lucide icon. Bare, 18pt, words at the muted opacity. No tile. */
type RowIcon = React.ComponentType<{ size?: number; color?: ColorTokens }>

export interface RecordRowProps {
  label: string
  supporting?: string
  value?: string
  /** Tabular figures on the value (a number the athlete counts). */
  numericValue?: boolean
  /** Value at full opacity (a number the athlete lifts) rather than muted. */
  strongValue?: boolean
  /** Leading icon for a row that opens something. Fact rows leave this off. */
  icon?: RowIcon
  /** A web page: the trailing mark is an external link, and VoiceOver says so. */
  external?: boolean
  onPress?: () => void
  /** Set when the row opens a section in place. */
  expanded?: boolean
  /**
   * Makes the row a switch: pressing it flips the setting, VoiceOver reads it
   * as a switch with this state, and there is no trailing chevron. Pass the
   * state as `value` too ("On" / "Off"), so the row reads without colour.
   */
  checked?: boolean
  disabled?: boolean
  accessibilityLabel?: string
  testID: string
}

/**
 * One grouped-list row: an optional bare icon, the label (and optional
 * supporting line) on the left, an optional value and a chevron on the right.
 * Pressable rows are buttons with a 52pt target. Paint is the words colour only.
 */
export function RecordRow({
  label,
  supporting,
  value,
  numericValue = false,
  strongValue = false,
  icon: Icon,
  external = false,
  onPress,
  expanded,
  checked,
  disabled = false,
  accessibilityLabel,
  testID,
}: RecordRowProps) {
  const roles = useSystemRoles()
  const isSwitch = checked !== undefined
  const Trail = external ? ExternalLink : ChevronRight
  const spoken =
    accessibilityLabel ??
    (isSwitch
      ? label
      : external
        ? `${label}, opens in browser`
        : value
          ? `${label}, ${value}`
          : label)

  const content = (
    <XStack
      minH={RECORD_ROW_MIN_HEIGHT}
      items="center"
      gap="$3"
      px="$4"
      py="$2.5"
      pointerEvents={onPress ? 'none' : 'auto'}
    >
      {Icon ? (
        <YStack
          testID={`${testID}-icon`}
          opacity={MUTED_OPACITY}
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          aria-hidden
        >
          <Icon size={18} color={roles.words} />
        </YStack>
      ) : null}
      <YStack flex={1} shrink={1} gap="$0.5">
        {/* text="left": RNW renders role="button" rows with the UA's centred text. */}
        <Body fontWeight={supporting ? '600' : '500'} text="left" testID={`${testID}-label`}>
          {label}
        </Body>
        {supporting ? (
          <Supporting text="left" testID={`${testID}-supporting`}>
            {supporting}
          </Supporting>
        ) : null}
      </YStack>
      {value ? (
        <Body
          testID={`${testID}-value`}
          numeric={numericValue}
          fontWeight={strongValue ? '600' : '400'}
          opacity={strongValue ? 1 : MUTED_OPACITY}
          text="right"
          shrink={0}
        >
          {value}
        </Body>
      ) : null}
      {onPress && !isSwitch ? (
        <YStack
          testID={`${testID}-trail`}
          opacity={MUTED_OPACITY}
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          aria-hidden
        >
          <Trail size={16} color={roles.words} />
        </YStack>
      ) : null}
    </XStack>
  )

  if (!onPress) {
    return <YStack testID={testID}>{content}</YStack>
  }

  return (
    <Pressable
      testID={testID}
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      accessibilityRole={isSwitch ? 'switch' : 'button'}
      accessibilityState={
        isSwitch
          ? { checked, disabled }
          : expanded === undefined
            ? disabled
              ? { disabled }
              : undefined
            : { expanded, disabled }
      }
      aria-expanded={expanded}
      aria-checked={isSwitch ? checked : undefined}
      aria-disabled={disabled || undefined}
      accessibilityLabel={spoken}
      style={({ pressed }) => ({
        minHeight: RECORD_ROW_MIN_HEIGHT,
        opacity: disabled || pressed ? MUTED_OPACITY : 1,
        cursor: Platform.OS === 'web' && !disabled ? 'pointer' : 'auto',
      })}
    >
      {content}
    </Pressable>
  )
}

export interface RecordGroupProps {
  sport: Sport | string
  scheme: Scheme
  /** Uppercase section label above the group. */
  label?: string
  children: ReactNode
  testID: string
}

/**
 * A labelled group of rows in one SurfaceCard, with inset hairline dividers
 * between rows (DESIGN.md: a divider is the words at 0.72).
 */
export function RecordGroup({ sport, scheme, label, children, testID }: RecordGroupProps) {
  const rows = React.Children.toArray(children).filter(Boolean)
  return (
    <YStack gap="$2" testID={testID}>
      {label ? <Overline testID={`${testID}-label`}>{label}</Overline> : null}
      <SurfaceCard sport={sport} scheme={scheme} padded={false}>
        {rows.map((row, index) => (
          <React.Fragment key={index}>
            {index > 0 ? <Divider sport={sport} scheme={scheme} inset={SPACE[4]} /> : null}
            {row}
          </React.Fragment>
        ))}
      </SurfaceCard>
    </YStack>
  )
}
