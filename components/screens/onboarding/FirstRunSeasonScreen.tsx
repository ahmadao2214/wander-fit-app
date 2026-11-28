import React, { useEffect, useRef } from 'react'
import { Platform, Pressable } from 'react-native'
import { Text, XStack, YStack, type ColorTokens } from 'tamagui'
import { formatSeasonDate, toIsoDate } from '../../../lib/firstRun'
import { RADIUS_ROLES } from '../../../lib/spaceScale'
import { boardSpecFor } from '../../../lib/sportBoards'
import { resolveSportSlug, type Scheme, type Sport } from '../../../lib/sportTokens'
import { TYPE_SCALE } from '../../../lib/typeScale'
import {
  Body,
  ChoiceRow,
  Divider,
  MUTED_OPACITY,
  SurfaceCard,
  Supporting,
  Title,
  hexWithAlpha,
  systemRoles,
} from '../../system'
import { FirstRunShell } from './FirstRunShell'

const FALLBACK_SEASON_DATE = '2027-05-15'

function parseIsoDateParts(iso: string): { year: number; month: number; day: number } {
  const [y, m, d] = iso.split('-').map(Number)
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) {
    return { year: 2027, month: 5, day: 15 }
  }
  return { year: y, month: m, day: d }
}

function shiftMonth(iso: string, deltaMonths: number): string {
  const { year, month, day } = parseIsoDateParts(iso)
  const targetFirst = new Date(year, month - 1 + deltaMonths, 1)
  const daysInTargetMonth = new Date(
    targetFirst.getFullYear(),
    targetFirst.getMonth() + 1,
    0,
  ).getDate()
  const clampedDay = Math.min(day, daysInTargetMonth)
  return toIsoDate(new Date(targetFirst.getFullYear(), targetFirst.getMonth(), clampedDay))
}

function shiftDay(iso: string, deltaDays: number): string {
  const { year, month, day } = parseIsoDateParts(iso)
  return toIsoDate(new Date(year, month - 1, day + deltaDays))
}

function monthYearLabel(iso: string): string {
  const { year, month, day } = parseIsoDateParts(iso)
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })
}

export interface FirstRunSeasonScreenProps {
  sport: Sport | string
  scheme: Scheme
  /** Local ISO date `YYYY-MM-DD`, or `null` when "No set season" is chosen. */
  seasonStart: string | null
  onChangeSeasonStart: (next: string | null) => void
  /** ISO date restored when switching from "No set season" back to "Pick a date". */
  defaultDate?: string
  onContinue: () => void
  onBack?: () => void
  testID?: string
}

interface StepperButtonProps {
  symbol: string
  accessibilityLabel: string
  borderColor: ColorTokens
  wordsColor: ColorTokens
  onPress: () => void
  testID: string
}

function StepperButton({
  symbol,
  accessibilityLabel,
  borderColor,
  wordsColor,
  onPress,
  testID,
}: StepperButtonProps) {
  const webProps =
    Platform.OS === 'web'
      ? ({
          onKeyDown: (event: { key: string; preventDefault: () => void }) => {
            if (event.key === ' ') {
              event.preventDefault()
              onPress()
            }
          },
        } as Record<string, unknown>)
      : null

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      {...webProps}
      onPress={onPress}
      style={({ pressed }) => ({
        minWidth: 44,
        minHeight: 44,
        borderRadius: RADIUS_ROLES.control,
        borderWidth: 1,
        borderColor: String(borderColor),
        backgroundColor: 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.72 : 1,
        cursor: Platform.OS === 'web' ? 'pointer' : 'auto',
      })}
    >
      <YStack items="center" justify="center" pointerEvents="none">
        <Text
          fontFamily="$body"
          fontSize={TYPE_SCALE.section.size}
          lineHeight={TYPE_SCALE.section.lineHeight}
          fontWeight="600"
          color={wordsColor}
          selectable={false}
        >
          {symbol}
        </Text>
      </YStack>
    </Pressable>
  )
}

/**
 * First Run Step 2 of 5: first-game / first-meet date picker (DESIGN.md: "A date. No week-count chips.").
 */
export function FirstRunSeasonScreen({
  sport,
  scheme,
  seasonStart,
  onChangeSeasonStart,
  defaultDate = FALLBACK_SEASON_DATE,
  onContinue,
  onBack,
  testID = 'first-run-season-screen',
}: FirstRunSeasonScreenProps) {
  const slug = resolveSportSlug(sport)
  const spec = boardSpecFor(slug)
  const firstEventLabel = spec.firstEvent.toLowerCase()
  const roles = systemRoles(slug, scheme)
  const mutedColor = hexWithAlpha(roles.words, MUTED_OPACITY)

  const lastDateRef = useRef<string>(seasonStart ?? defaultDate)
  useEffect(() => {
    if (seasonStart !== null) {
      lastDateRef.current = seasonStart
    }
  }, [seasonStart])

  const hasDate = seasonStart !== null
  const activeDate = seasonStart ?? lastDateRef.current
  const { day } = parseIsoDateParts(activeDate)

  return (
    <FirstRunShell
      sport={slug}
      scheme={scheme}
      step={2}
      boardVariant="stage2"
      title={`When is your ${firstEventLabel}?`}
      supporting="We pace Build, Train, and Sharpen around that date."
      primaryLabel="Continue"
      onPrimaryPress={onContinue}
      onBack={onBack}
      testID={testID}
    >
      <YStack gap="$2.5">
        <YStack
          gap="$2.5"
          role="radiogroup"
          accessibilityLabel="Season timing"
          testID="season-radio-group"
        >
          <ChoiceRow
            sport={slug}
            scheme={scheme}
            label="Pick a date"
            selected={hasDate}
            onPress={() => {
              if (!hasDate) {
                onChangeSeasonStart(lastDateRef.current)
              }
            }}
            testID="season-choice-date"
          />

          <ChoiceRow
            sport={slug}
            scheme={scheme}
            label="No set season"
            supporting="Train year-round on a steady rhythm."
            selected={!hasDate}
            onPress={() => onChangeSeasonStart(null)}
            testID="season-choice-none"
          />
        </YStack>

        {hasDate ? (
          <SurfaceCard
            sport={slug}
            scheme={scheme}
            surface="board"
            testID="season-date-card"
          >
            <YStack gap="$2.5">
              <YStack gap="$0.5">
                <Supporting>Target date</Supporting>
                <Title numeric testID="season-date-display">
                  {formatSeasonDate(activeDate)}
                </Title>
              </YStack>

              <Divider sport={slug} scheme={scheme} />

              <XStack items="center" justify="space-between" gap="$3">
                <Supporting>Month</Supporting>
                <XStack items="center" gap="$2.5">
                  <StepperButton
                    symbol="−"
                    accessibilityLabel="Previous month"
                    borderColor={mutedColor}
                    wordsColor={roles.words}
                    onPress={() => onChangeSeasonStart(shiftMonth(activeDate, -1))}
                    testID="season-month-prev"
                  />
                  <YStack minW={132} items="center">
                    <Body
                      numeric
                      fontWeight="600"
                      text="center"
                      testID="season-month-value"
                    >
                      {monthYearLabel(activeDate)}
                    </Body>
                  </YStack>
                  <StepperButton
                    symbol="+"
                    accessibilityLabel="Next month"
                    borderColor={mutedColor}
                    wordsColor={roles.words}
                    onPress={() => onChangeSeasonStart(shiftMonth(activeDate, 1))}
                    testID="season-month-next"
                  />
                </XStack>
              </XStack>

              <XStack items="center" justify="space-between" gap="$3">
                <Supporting>Day</Supporting>
                <XStack items="center" gap="$2.5">
                  <StepperButton
                    symbol="−"
                    accessibilityLabel="Previous day"
                    borderColor={mutedColor}
                    wordsColor={roles.words}
                    onPress={() => onChangeSeasonStart(shiftDay(activeDate, -1))}
                    testID="season-day-prev"
                  />
                  <YStack minW={132} items="center">
                    <Body
                      numeric
                      fontWeight="600"
                      text="center"
                      testID="season-day-value"
                    >
                      {String(day)}
                    </Body>
                  </YStack>
                  <StepperButton
                    symbol="+"
                    accessibilityLabel="Next day"
                    borderColor={mutedColor}
                    wordsColor={roles.words}
                    onPress={() => onChangeSeasonStart(shiftDay(activeDate, 1))}
                    testID="season-day-next"
                  />
                </XStack>
              </XStack>
            </YStack>
          </SurfaceCard>
        ) : null}
      </YStack>
    </FirstRunShell>
  )
}
