import React from 'react'
import { XStack, YStack } from 'tamagui'
import type { WarmupStep } from '../../../hooks/useWarmupSequence'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import {
  ActionButton,
  Body,
  Caption,
  Display,
  Divider,
  Overline,
  Supporting,
  SystemThemeProvider,
  TextAction,
} from '../../system'
import { ListCard, TrainingScreen } from './TrainingParts'

export interface WarmupResult {
  skipped: boolean
  completedPhases: number
  totalPhases: number
}

export interface WarmupScreenProps {
  sport?: Sport | string
  scheme?: Scheme
  steps: readonly WarmupStep[]
  minutes: number
  onComplete?: (result: WarmupResult) => void
  onBack?: () => void
  testID?: string
}

const PHASE_LABELS: Record<string, string> = {
  foam_roll: 'Roll & Release',
  foam_rolling: 'Foam Rolling',
  mobility: 'Mobility',
  activation: 'Activation',
  core_isometric: 'Core Isometric',
  core_dynamic: 'Core Dynamic',
  walking_drills: 'Walking Drills',
  dynamic: 'Dynamic Prep',
  dynamic_stretching: 'Dynamic Stretching',
  plyometric: 'Plyometric',
  cns: 'CNS Primer',
}

function formatPhaseLabel(phase?: string): string | null {
  if (!phase) return null
  if (PHASE_LABELS[phase]) return PHASE_LABELS[phase]
  return phase.replace(/[_-]+/g, ' ')
}

function formatStepPrescription(step: Pick<WarmupStep, 'sets' | 'reps'>): string {
  if (step.sets > 1) return `${step.sets} × ${step.reps}`
  return step.reps
}

function WarmupScreenInner({
  sport,
  scheme,
  steps,
  minutes,
  onComplete,
  onBack,
  testID,
}: Required<Pick<WarmupScreenProps, 'sport' | 'scheme' | 'testID'>> &
  Omit<WarmupScreenProps, 'sport' | 'scheme' | 'testID'>) {
  const phaseSet = new Set(steps.map((step) => step.warmupPhase).filter(Boolean))
  const totalPhases = Math.max(1, phaseSet.size || steps.length)
  const metaParts = [
    minutes > 0 ? `~${minutes} min` : null,
    `${steps.length} ${steps.length === 1 ? 'exercise' : 'exercises'}`,
  ].filter(Boolean)

  const handleSkip = () => {
    onComplete?.({ skipped: true, completedPhases: 0, totalPhases })
  }

  const handleStartWorkout = () => {
    onComplete?.({ skipped: false, completedPhases: totalPhases, totalPhases })
  }

  return (
    <TrainingScreen
      sport={sport}
      scheme={scheme}
      ground="instrument"
      testID={testID}
      footer={
        <ActionButton
          label="Start Workout"
          onPress={handleStartWorkout}
          sport={sport}
          scheme={scheme}
          testID="warmup-complete"
        />
      }
    >
      <YStack gap="$2">
        <XStack items="center" justify="space-between" gap="$3">
          {onBack ? (
            <TextAction label="Back" onPress={onBack} testID={`${testID}-back`} />
          ) : (
            <XStack width={44} />
          )}
          <TextAction
            label="Skip"
            accessibilityLabel="Skip warm-up"
            onPress={handleSkip}
            testID="warmup-skip"
          />
        </XStack>
        <Display testID={`${testID}-title`}>Warm-up</Display>
        {metaParts.length > 0 ? (
          <Supporting numeric testID={`${testID}-meta`}>
            {metaParts.join(' · ')}
          </Supporting>
        ) : null}
      </YStack>

      <YStack gap="$2" testID={`${testID}-steps`}>
        <Overline>Prep sequence</Overline>
        <ListCard>
          {steps.map((step, index) => {
            const phaseLabel = formatPhaseLabel(step.warmupPhase)
            return (
              <YStack key={`${step.exerciseId}-${step.orderIndex}-${index}`}>
                {index > 0 ? <Divider sport={sport} scheme={scheme} inset={16} /> : null}
                <XStack
                  testID={`${testID}-step-${index}`}
                  minH={56}
                  px="$4"
                  py="$2.5"
                  gap="$3"
                  items="center"
                  accessible
                  accessibilityLabel={`${step.name}, ${formatStepPrescription(step)}`}
                >
                  <YStack flex={1} gap="$0.5">
                    {phaseLabel ? <Caption>{phaseLabel}</Caption> : null}
                    <Body fontWeight="600">{step.name}</Body>
                  </YStack>
                  <Supporting numeric shrink={0}>
                    {formatStepPrescription(step)}
                  </Supporting>
                </XStack>
              </YStack>
            )
          })}
        </ListCard>
      </YStack>
    </TrainingScreen>
  )
}

/**
 * Minimal instrument-ground warm-up screen built on `components/system/`.
 * Lists prep steps, offers a quiet Skip action, and anchors Start Workout.
 */
export function WarmupScreen({
  sport = DEFAULT_SPORT,
  scheme = 'chalkboard',
  testID = 'warmup-screen',
  ...rest
}: WarmupScreenProps) {
  return (
    <SystemThemeProvider sport={sport} scheme={scheme}>
      <WarmupScreenInner sport={sport} scheme={scheme} testID={testID} {...rest} />
    </SystemThemeProvider>
  )
}
