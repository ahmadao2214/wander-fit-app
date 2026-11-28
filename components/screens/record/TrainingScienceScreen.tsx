import React, { useState } from 'react'
import { XStack, YStack } from 'tamagui'
import { resolveSportSlug, type Scheme, type Sport } from '../../../lib/sportTokens'
import { SPORT_DISPLAY_NAMES } from '../onboarding/FirstRunSportScreen'
import { Overline, SectionTitle, Supporting, SurfaceCard } from '../../system'
import { RecordGroup, RecordRow } from './RecordRow'
import { RecordShell } from './RecordShell'
import { UnderstandingNumbersBody } from './UnderstandingNumbersScreen'

/** The three phases, as words. No fill, no abbreviations. */
export const PHASES = [
  {
    word: 'Build',
    focus: 'Movement quality and work capacity.',
    detail: 'Load 60–75% · Higher reps · Controlled tempo.',
  },
  {
    word: 'Train',
    focus: 'Sport-specific strength and power.',
    detail: 'Load 75–85% · Moderate reps · Explosive intent.',
  },
  {
    word: 'Sharpen',
    focus: 'Peak speed and readiness for game day.',
    detail: 'Load 80–90% · Low volume · Crisp recovery.',
  },
] as const
export type PhaseWord = (typeof PHASES)[number]['word']

export interface TrainingScienceScreenProps {
  sport: Sport | string
  scheme: Scheme
  currentPhase?: PhaseWord
  onOpenNumbers?: () => void
  onBack?: () => void
  testID?: string
}

/**
 * Training Science (DESIGN.md: Instrument). Phases are the words Build,
 * Train, Sharpen. The current phase is marked by its label in `marker`, not a
 * fill. No play.
 */
export function TrainingScienceScreen({
  sport,
  scheme,
  currentPhase = 'Build',
  onOpenNumbers,
  onBack,
  testID = 'training-science',
}: TrainingScienceScreenProps) {
  const sportName = SPORT_DISPLAY_NAMES[resolveSportSlug(sport)]
  const [numbersOpen, setNumbersOpen] = useState(false)

  return (
    <RecordShell
      sport={sport}
      scheme={scheme}
      title="Training Science"
      supporting={`How your ${sportName} program is built`}
      onBack={onBack}
      testID={testID}
    >
      <YStack gap="$2">
        <Overline>The three phases</Overline>
        <YStack gap="$2.5" testID={`${testID}-phases`}>
          {PHASES.map((phase, index) => {
            const isCurrent = phase.word === currentPhase
            return (
              <SurfaceCard
                key={phase.word}
                sport={sport}
                scheme={scheme}
                testID={`${testID}-phase-${phase.word.toLowerCase()}`}
              >
                <YStack gap="$1.5">
                  <XStack items="center" justify="space-between" gap="$3">
                    <SectionTitle numeric testID={`${testID}-phase-${phase.word.toLowerCase()}-title`}>
                      {`${index + 1} · ${phase.word}`}
                    </SectionTitle>
                    {isCurrent ? (
                      <Overline color="marker" opacity={1} testID={`${testID}-current`}>
                        Current
                      </Overline>
                    ) : null}
                  </XStack>
                  <YStack>
                    <Supporting>{phase.focus}</Supporting>
                    <Supporting numeric>{phase.detail}</Supporting>
                  </YStack>
                </YStack>
              </SurfaceCard>
            )
          })}
        </YStack>
      </YStack>

      <RecordGroup sport={sport} scheme={scheme} testID={`${testID}-numbers`}>
        <RecordRow
          label="Understanding your numbers"
          supporting="Sets, reps, load & RPE"
          expanded={numbersOpen}
          onPress={() => {
            setNumbersOpen((open) => !open)
            onOpenNumbers?.()
          }}
          testID={`${testID}-numbers-row`}
        />
      </RecordGroup>
      {numbersOpen ? (
        <UnderstandingNumbersBody sport={sport} scheme={scheme} testID={`${testID}-numbers-body`} />
      ) : null}
    </RecordShell>
  )
}
