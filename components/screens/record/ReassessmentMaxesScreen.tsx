import React, { useState } from 'react'
import { TextInput } from 'react-native'
import { XStack, YStack } from 'tamagui'
import { RADIUS_ROLES, SPACE } from '../../../lib/spaceScale'
import type { Scheme, Sport } from '../../../lib/sportTokens'
import {
  ActionButton,
  Body,
  MUTED_OPACITY,
  Supporting,
  SurfaceCard,
  TextAction,
  hexWithAlpha,
  systemRoles,
} from '../../system'
import { formatPounds, isSavableMax, parsePounds, sanitizePoundsDraft, type CoreMax } from './maxes'
import { RecordShell } from './RecordShell'

export interface ReassessmentMaxesScreenProps {
  sport: Sport | string
  scheme: Scheme
  maxes: readonly CoreMax[]
  /** Called with the lift and its new value (null while the field is empty). */
  onChangeMax: (slug: CoreMax['slug'], value: number | null) => void
  /** The values the athlete started this step with, shown as `Current … · 1RM`. */
  currentMaxes?: readonly CoreMax[]
  onContinue?: () => void
  onSkip?: () => void
  onBack?: () => void
  testID?: string
}

/**
 * Reassessment, step 2 of 3 (DESIGN.md: Instrument). Update the core-lift
 * maxes. The focused field takes a `marker` stroke. One filled button and a
 * text second action. No play.
 */
export function ReassessmentMaxesScreen({
  sport,
  scheme,
  maxes,
  onChangeMax,
  currentMaxes = maxes,
  onContinue,
  onSkip,
  onBack,
  testID = 'reassessment-maxes',
}: ReassessmentMaxesScreenProps) {
  const roles = systemRoles(sport, scheme)
  const mutedColor = hexWithAlpha(roles.words, MUTED_OPACITY)
  const [focused, setFocused] = useState<CoreMax['slug'] | null>(null)
  const [drafts, setDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(maxes.map((max) => [max.slug, String(max.value)])),
  )
  const canContinue = maxes.every((max) => isSavableMax(parsePounds(drafts[max.slug] ?? '')))

  return (
    <RecordShell
      sport={sport}
      scheme={scheme}
      title="Update your maxes"
      supporting="Adjust any core lift before starting your next block."
      onBack={onBack}
      contextLabel="Build · Step 2 of 3"
      testID={testID}
      footer={
        <>
          <ActionButton
            label="Continue"
            onPress={onContinue}
            disabled={!canContinue}
            testID={`${testID}-continue`}
          />
          <TextAction
            label="Skip, keep current maxes"
            onPress={onSkip}
            testID={`${testID}-skip`}
          />
        </>
      }
    >
      <YStack gap="$3" testID={`${testID}-list`}>
        {maxes.map((max) => {
          const current = currentMaxes.find((m) => m.slug === max.slug) ?? max
          const isFocused = focused === max.slug
          return (
            <SurfaceCard key={max.slug} sport={sport} scheme={scheme} testID={`${testID}-${max.slug}`}>
              <XStack items="center" gap="$3">
                <YStack flex={1} shrink={1} gap="$1">
                  <Body fontWeight="600" testID={`${testID}-${max.slug}-name`}>
                    {max.name}
                  </Body>
                  <Supporting numeric testID={`${testID}-${max.slug}-current`}>
                    {`Current ${formatPounds(current.value)} · 1RM`}
                  </Supporting>
                </YStack>
                <XStack
                  width={128}
                  minH={56}
                  items="center"
                  gap="$2"
                  px="$3"
                  rounded={RADIUS_ROLES.container}
                  borderWidth={isFocused ? 2 : 1}
                  borderColor={isFocused ? roles.marker : mutedColor}
                  bg="transparent"
                  testID={`${testID}-${max.slug}-field`}
                >
                  <TextInput
                    testID={`${testID}-${max.slug}-input`}
                    value={drafts[max.slug] ?? ''}
                    onChangeText={(raw) => {
                      const draft = sanitizePoundsDraft(raw)
                      setDrafts((prev) => ({ ...prev, [max.slug]: draft }))
                      onChangeMax(max.slug, parsePounds(draft))
                    }}
                    onFocus={() => setFocused(max.slug)}
                    onBlur={() => setFocused((prev) => (prev === max.slug ? null : prev))}
                    keyboardType="decimal-pad"
                    inputMode="decimal"
                    accessibilityLabel={`${max.name} one-rep max in pounds`}
                    aria-label={`${max.name} one-rep max in pounds`}
                    selectTextOnFocus
                    style={{
                      flex: 1,
                      minWidth: 0,
                      minHeight: 44,
                      paddingVertical: SPACE[1],
                      color: String(roles.words),
                      fontFamily: 'BarlowCondensedBold',
                      fontWeight: '700',
                      fontSize: 32,
                      lineHeight: 40,
                      fontVariant: ['tabular-nums'],
                      backgroundColor: 'transparent',
                      borderWidth: 0,
                    }}
                  />
                  <Supporting fontWeight="600">lb</Supporting>
                </XStack>
              </XStack>
            </SurfaceCard>
          )
        })}
      </YStack>
      <Supporting testID={`${testID}-note`}>
        Working weights for Train scale from these numbers. Change one only if you tested it.
      </Supporting>
    </RecordShell>
  )
}
