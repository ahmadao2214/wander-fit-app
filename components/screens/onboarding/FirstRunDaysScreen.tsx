import React from 'react'
import { Platform, Pressable } from 'react-native'
import { Text, XStack, YStack } from 'tamagui'
import { RADIUS_ROLES } from '../../../lib/spaceScale'
import { resolveSportSlug, type Scheme, type Sport } from '../../../lib/sportTokens'
import { TYPE_SCALE } from '../../../lib/typeScale'
import { MUTED_OPACITY, Supporting, hexWithAlpha, systemRoles } from '../../system'
import { FirstRunShell } from './FirstRunShell'

/** Weekdays in Monday-first order mapped to `0 = Sunday … 6 = Saturday` (`completeIntake`). */
export const TRAINING_WEEKDAYS = [
  { day: 1, short: 'M', full: 'Monday' },
  { day: 2, short: 'T', full: 'Tuesday' },
  { day: 3, short: 'W', full: 'Wednesday' },
  { day: 4, short: 'T', full: 'Thursday' },
  { day: 5, short: 'F', full: 'Friday' },
  { day: 6, short: 'S', full: 'Saturday' },
  { day: 0, short: 'S', full: 'Sunday' },
] as const

export interface FirstRunDaysScreenProps {
  sport: Sport | string
  scheme: Scheme
  /** Selected weekdays (`0 = Sunday … 6 = Saturday`). */
  trainingDays: readonly number[]
  onChangeTrainingDays: (next: number[]) => void
  onContinue: () => void
  onBack?: () => void
  testID?: string
}

function formatDayCount(count: number): string {
  if (count === 0) return 'Select at least 1 day to continue'
  if (count === 1) return '1 day a week'
  return `${count} days a week`
}

/**
 * First Run Step 3 of 5: interactive 7-day weekly training selector.
 * Selected days use a 2px `marker` border and bold `marker` label (never a filled `marker` button).
 */
export function FirstRunDaysScreen({
  sport,
  scheme,
  trainingDays,
  onChangeTrainingDays,
  onContinue,
  onBack,
  testID = 'first-run-days-screen',
}: FirstRunDaysScreenProps) {
  const slug = resolveSportSlug(sport)
  const roles = systemRoles(slug, scheme)
  const mutedColor = hexWithAlpha(roles.words, MUTED_OPACITY)
  const selectedSet = new Set(trainingDays)

  const toggleDay = (day: number) => {
    if (selectedSet.has(day)) {
      onChangeTrainingDays(trainingDays.filter((d) => d !== day))
    } else {
      onChangeTrainingDays([...trainingDays, day].sort((a, b) => a - b))
    }
  }

  return (
    <FirstRunShell
      sport={slug}
      scheme={scheme}
      step={3}
      boardVariant="stage3"
      title="Which days can you train?"
      supporting="Pick the days that fit your week."
      primaryLabel="Continue"
      onPrimaryPress={onContinue}
      primaryDisabled={trainingDays.length === 0}
      onBack={onBack}
      testID={testID}
    >
      <YStack gap="$3">
        <XStack gap="$2" testID="training-days-grid">
          {TRAINING_WEEKDAYS.map((item) => {
            const selected = selectedSet.has(item.day)
            const borderColor = selected ? roles.marker : mutedColor
            const labelColor = selected ? roles.marker : roles.words

            const webProps =
              Platform.OS === 'web'
                ? ({
                    onKeyDown: (event: { key: string; preventDefault: () => void }) => {
                      if (event.key === ' ') {
                        event.preventDefault()
                        toggleDay(item.day)
                      }
                    },
                  } as Record<string, unknown>)
                : null

            return (
              <Pressable
                key={item.day}
                testID={`day-toggle-${item.day}`}
                accessibilityRole="button"
                accessibilityLabel={item.full}
                accessibilityState={{ selected }}
                aria-pressed={selected}
                {...webProps}
                onPress={() => toggleDay(item.day)}
                style={({ pressed }) => ({
                  flex: 1,
                  minWidth: 44,
                  minHeight: 48,
                  borderRadius: RADIUS_ROLES.container,
                  borderWidth: selected ? 2 : 1,
                  borderColor: String(borderColor),
                  backgroundColor: 'transparent',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.78 : 1,
                  cursor: Platform.OS === 'web' ? 'pointer' : 'auto',
                })}
              >
                <YStack items="center" justify="center" pointerEvents="none">
                  <Text
                    testID={`day-toggle-${item.day}-label`}
                    fontFamily="$body"
                    fontSize={TYPE_SCALE.body.size}
                    lineHeight={TYPE_SCALE.body.lineHeight}
                    fontWeight={selected ? '700' : '500'}
                    color={labelColor}
                    selectable={false}
                  >
                    {item.short}
                  </Text>
                </YStack>
              </Pressable>
            )
          })}
        </XStack>

        <Supporting numeric testID="training-days-summary">
          {formatDayCount(trainingDays.length)}
        </Supporting>
      </YStack>
    </FirstRunShell>
  )
}
