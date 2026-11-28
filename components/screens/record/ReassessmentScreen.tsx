import React, { useState } from 'react'
import { YStack } from 'tamagui'
import { RADIUS_ROLES } from '../../../lib/spaceScale'
import type { Scheme, Sport } from '../../../lib/sportTokens'
import { SportBoard } from '../../board/SportBoard'
import {
  ActionButton,
  Body,
  ChoiceRow,
  Overline,
  Supporting,
  SurfaceCard,
  Title,
} from '../../system'
import { RecordShell } from './RecordShell'

export const NEXT_STEP_CHOICES = [
  {
    id: 'move-on',
    label: 'Move on to Train',
    supporting: 'Next phase draws onto your board Monday.',
  },
  {
    id: 'repeat',
    label: 'Repeat Build',
    supporting: 'Run another Build block at your updated maxes.',
  },
] as const
export type NextStepChoice = (typeof NEXT_STEP_CHOICES)[number]['id']

export interface ReassessmentScreenProps {
  sport: Sport | string
  scheme: Scheme
  /** Sessions trained in the phase just finished. */
  completedSessions?: number
  /** Sessions planned in that phase. */
  plannedSessions?: number
  nextStep: NextStepChoice
  onChangeNextStep: (choice: NextStepChoice) => void
  onConfirm?: () => void
  onBack?: () => void
  testID?: string
}

/** The result in words: every session trained, or how many of the plan. */
export function reassessmentSummary(completed: number, planned: number): string {
  if (planned > 0 && completed >= planned) return 'You trained every planned session in this phase.'
  return `You trained ${completed} of ${planned} planned sessions in this phase.`
}

/**
 * Reassessment, step 3 of 3 (DESIGN.md: Instrument). The result in words.
 * The finished play stays still while they choose. Confirm draws the next
 * leg on this same screen (`SportBoard` variant `nextLeg`). That moment is
 * not a second route.
 * Phases are words; no phase fill.
 */
export function ReassessmentScreen({
  sport,
  scheme,
  completedSessions = 10,
  plannedSessions = 10,
  nextStep,
  onChangeNextStep,
  onConfirm,
  onBack,
  testID = 'reassessment',
}: ReassessmentScreenProps) {
  const movingOn = nextStep === 'move-on'
  // The leg that has actually been confirmed. Choosing a row does not draw.
  const [drawn, setDrawn] = useState<NextStepChoice | null>(null)

  return (
    <RecordShell
      sport={sport}
      scheme={scheme}
      title="Build complete"
      supporting="Just right · Moderate energy"
      onBack={onBack}
      contextLabel="Build · Step 3 of 3"
      testID={testID}
      footer={
        <ActionButton
          label={movingOn ? 'Confirm & start Train' : 'Confirm & repeat Build'}
          onPress={() => {
            setDrawn(nextStep)
            onConfirm?.()
          }}
          testID={`${testID}-confirm`}
        />
      }
    >
      <SurfaceCard sport={sport} scheme={scheme} testID={`${testID}-result`}>
        <YStack gap="$1">
          <Supporting>You finished Build</Supporting>
          <Title numeric testID={`${testID}-count`}>
            {`${completedSessions} of ${plannedSessions}`}
          </Title>
          <Body testID={`${testID}-summary`}>
            {reassessmentSummary(completedSessions, plannedSessions)}
          </Body>
        </YStack>
      </SurfaceCard>

      <SportBoard
        sport={sport}
        scheme={scheme}
        variant={drawn === null ? 'program' : 'nextLeg'}
        nextLeg={drawn === 'repeat' ? 0 : 1}
        testID={`${testID}-board`}
        style={{ borderRadius: RADIUS_ROLES.container }}
      />

      <YStack gap="$2">
        <Overline>What’s next</Overline>
        <YStack gap="$2" role="radiogroup" accessibilityLabel="What’s next" testID={`${testID}-next`}>
          {NEXT_STEP_CHOICES.map((choice) => (
            <ChoiceRow
              key={choice.id}
              label={choice.label}
              supporting={choice.supporting}
              selected={nextStep === choice.id}
              onPress={() => onChangeNextStep(choice.id)}
              sport={sport}
              scheme={scheme}
              testID={`${testID}-next-${choice.id}`}
            />
          ))}
        </YStack>
      </YStack>
    </RecordShell>
  )
}
