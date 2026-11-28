import React, { useMemo, useState } from 'react'
import { ScrollView } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { XStack, YStack } from 'tamagui'
import { useReducedMotion } from '../../../hooks/useReducedMotion'
import {
  DEFAULT_TRAINING_DAYS,
  dayLabel,
  firstTrainingDate,
  formatSeasonDate,
  normalizeTrainingDays,
} from '../../../lib/firstRun'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import { SportBoard } from '../../board/SportBoard'
import {
  ActionButton,
  Body,
  Caption,
  Display,
  Divider,
  FactRow,
  Overline,
  Supporting,
  SurfaceCard,
  SystemThemeProvider,
  TextAction,
  useSystemRoles,
} from '../../system'

const PHASE_WORDS = ['Build', 'Train', 'Sharpen'] as const

export interface FirstRunRevealScreenProps {
  sport?: Sport | string
  scheme?: Scheme
  /** Selected training days (0 = Sun .. 6 = Sat). Defaults to Mon/Wed/Fri. */
  trainingDays?: readonly number[]
  /** Local YYYY-MM-DD first game date, or null for open season. */
  seasonStart?: string | null
  /** Reference date used to derive the first session label when `firstSessionLabel` is omitted. */
  now?: Date
  /** Explicit override for the first session value (defaults to derived `dayLabel` or `"Tomorrow"`). */
  firstSessionLabel?: string
  /** Explicit override for the target readout (defaults to formatted `seasonStart` or `"Open season"`). */
  targetLabel?: string
  onBack?: () => void
  onSavePlan?: () => void
  onAdjustAnswers?: () => void
  testID?: string
}

function FirstRunRevealInner({
  sport,
  scheme,
  trainingDays,
  seasonStart,
  now,
  firstSessionLabel,
  targetLabel,
  onBack,
  onSavePlan,
  onAdjustAnswers,
  testID,
}: Required<Pick<FirstRunRevealScreenProps, 'sport' | 'scheme' | 'testID'>> &
  Omit<FirstRunRevealScreenProps, 'sport' | 'scheme' | 'testID'>) {
  const insets = useSafeAreaInsets()
  const roles = useSystemRoles()
  const reducedMotion = useReducedMotion()
  const [replayKey, setReplayKey] = useState(0)

  const normalizedDays = useMemo(
    () => normalizeTrainingDays(trainingDays ?? DEFAULT_TRAINING_DAYS),
    [trainingDays],
  )

  const resolvedFirstSession = useMemo(() => {
    if (firstSessionLabel) return firstSessionLabel
    if (now) return dayLabel(firstTrainingDate(normalizedDays, now), now)
    return 'Tomorrow'
  }, [firstSessionLabel, now, normalizedDays])

  const resolvedRhythm = useMemo(() => {
    const count = normalizedDays.length
    return `${count} ${count === 1 ? 'day' : 'days'} / week`
  }, [normalizedDays])

  const resolvedTarget = useMemo(() => {
    if (targetLabel) return targetLabel
    if (seasonStart) return formatSeasonDate(seasonStart)
    return 'Open season'
  }, [targetLabel, seasonStart])

  const handleReplay = () => {
    if (reducedMotion === false) {
      setReplayKey((prev) => prev + 1)
    }
  }

  return (
    <YStack testID={testID} flex={1} bg={roles.boardSurface}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <YStack
          flex={1}
          pt={insets.top + 12}
          pb={insets.bottom + 16}
          px="$4"
          gap="$3"
          justify="space-between"
        >
          <YStack gap="$3">
            {/* Top bar: Back action + tabular step counter */}
            <XStack items="center" justify="space-between" minH={44}>
              {onBack ? (
                <TextAction
                  testID={`${testID}-back`}
                  label="Back"
                  onPress={onBack}
                  accessibilityLabel="Back to previous step"
                />
              ) : (
                <XStack width={44} />
              )}
              <Caption testID={`${testID}-step`} numeric>
                5 of 5
              </Caption>
            </XStack>

            <Display testID={`${testID}-title`}>Your play is ready</Display>

            {/* Full SportBoard reveal framed cleanly on boardSurface */}
            <YStack gap="$1" items="center" width="100%">
              <SportBoard
                key={replayKey}
                sport={sport}
                scheme={scheme}
                variant="reveal"
                testID={`${testID}-board`}
                style={{ width: '100%', maxHeight: 300 }}
              />
              <XStack width="100%" justify="flex-start">
                <TextAction
                  testID={`${testID}-replay`}
                  label="Replay play"
                  onPress={handleReplay}
                  accessibilityLabel="Replay training play animation"
                />
              </XStack>
            </YStack>

            {/* Plan summary on board surface: plain phase words + FactRows */}
            <SurfaceCard
              sport={sport}
              scheme={scheme}
              surface="board"
              testID={`${testID}-summary`}
            >
              <YStack gap="$2">
                <YStack gap="$1">
                  <Overline>Phases</Overline>
                  <XStack
                    testID={`${testID}-phases`}
                    items="center"
                    gap="$2"
                    flexWrap="wrap"
                  >
                    {PHASE_WORDS.map((phase, index) => (
                      <React.Fragment key={phase}>
                        {index > 0 ? (
                          <Supporting accessible={false} importantForAccessibility="no" aria-hidden>
                            ·
                          </Supporting>
                        ) : null}
                        <Body testID={`${testID}-phase-${phase.toLowerCase()}`} fontWeight="600">
                          {phase}
                        </Body>
                      </React.Fragment>
                    ))}
                  </XStack>
                </YStack>

                <Divider sport={sport} scheme={scheme} />

                <YStack>
                  <FactRow
                    sport={sport}
                    scheme={scheme}
                    label="First session"
                    value={resolvedFirstSession}
                    testID={`${testID}-first-session`}
                  />
                  <Divider sport={sport} scheme={scheme} />
                  <FactRow
                    sport={sport}
                    scheme={scheme}
                    label="Training rhythm"
                    value={resolvedRhythm}
                    numericValue
                    testID={`${testID}-rhythm`}
                  />
                  <Divider sport={sport} scheme={scheme} />
                  <FactRow
                    sport={sport}
                    scheme={scheme}
                    label="Target"
                    value={resolvedTarget}
                    numericValue={Boolean(seasonStart)}
                    testID={`${testID}-target`}
                  />
                </YStack>
              </YStack>
            </SurfaceCard>
          </YStack>

          {/* Primary neutral CTA + flush-left secondary text action */}
          <YStack gap="$1" pt="$2">
            <ActionButton
              testID={`${testID}-save-plan`}
              label="Save my plan"
              onPress={onSavePlan}
            />
            <TextAction
              testID={`${testID}-adjust-answers`}
              label="Adjust answers"
              onPress={onAdjustAnswers}
            />
          </YStack>
        </YStack>
      </ScrollView>
    </YStack>
  )
}

/**
 * First Run Step 5/5 Reveal screen (Board class — ground is `boardSurface`).
 * Shows the full `<SportBoard variant="reveal" />`, plain-word phases
 * (`Build`, `Train`, `Sharpen`), schedule facts, and the neutral save CTA.
 */
export function FirstRunRevealScreen({
  sport = DEFAULT_SPORT,
  scheme = 'chalkboard',
  testID = 'first-run-reveal',
  ...rest
}: FirstRunRevealScreenProps) {
  return (
    <SystemThemeProvider sport={sport} scheme={scheme}>
      <FirstRunRevealInner sport={sport} scheme={scheme} testID={testID} {...rest} />
    </SystemThemeProvider>
  )
}
