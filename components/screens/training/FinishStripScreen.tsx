import React from 'react'
import { Check } from '@tamagui/lucide-icons'
import { XStack, YStack } from 'tamagui'
import { RADIUS_ROLES } from '../../../lib/spaceScale'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import { SportBoard } from '../../board/SportBoard'
import {
  ActionButton,
  Body,
  DIVIDER_OPACITY,
  Display,
  Divider,
  Overline,
  Supporting,
  SystemThemeProvider,
  Title,
  hexWithAlpha,
  useSystemRoles,
} from '../../system'
import { ListCard, TrainingScreen } from './TrainingParts'
import { SAMPLE_LIFTS, SAMPLE_WORKOUT, prescriptionWithLoad } from './trainingSample'

const STATS = [
  { value: '45', label: 'min' },
  { value: '16', label: 'sets' },
  { value: '135 lb', label: 'top set' },
] as const

export interface FinishStripScreenProps {
  sport?: Sport | string
  scheme?: Scheme
  onDone?: () => void
  testID?: string
}

function FinishStripInner({
  sport,
  scheme,
  onDone,
  testID,
}: Required<Pick<FinishStripScreenProps, 'sport' | 'scheme' | 'testID'>> &
  Omit<FinishStripScreenProps, 'sport' | 'scheme' | 'testID'>) {
  const roles = useSystemRoles()
  return (
    <TrainingScreen
      sport={sport}
      scheme={scheme}
      ground="instrument"
      testID={testID}
      footer={
        <ActionButton label="Done" onPress={onDone} sport={sport} scheme={scheme} testID={`${testID}-primary`} />
      }
    >
      <YStack gap="$0.5">
        <Display testID={`${testID}-title`}>
          Session complete
        </Display>
        <Supporting>{`${SAMPLE_WORKOUT.name} · ${SAMPLE_WORKOUT.shortDateLabel}`}</Supporting>
      </YStack>

      <ListCard testID={`${testID}-stats`}>
        <XStack px="$2" py="$3">
          {STATS.map((stat, index) => (
            <XStack key={stat.label} flex={1}>
              {index > 0 ? <YStack width={1} self="stretch" bg={hexWithAlpha(roles.words, DIVIDER_OPACITY)} aria-hidden /> : null}
              <YStack flex={1} px="$3" gap="$0.5" accessible accessibilityLabel={`${stat.value} ${stat.label}`}>
                <Title numeric>{stat.value}</Title>
                <Supporting>{stat.label}</Supporting>
              </YStack>
            </XStack>
          ))}
        </XStack>
      </ListCard>

      {/* The strip: the first leg on boardSurface, one X in the words colour, and Done. Not a full court. */}
      <YStack rounded={RADIUS_ROLES.container} overflow="hidden" testID={`${testID}-strip-frame`}>
        <SportBoard sport={sport} scheme={scheme} variant="finishStrip" testID={`${testID}-strip`} />
      </YStack>

      <Body testID={`${testID}-message`}>
        {'Every planned set logged. Next up: Power & Conditioning on Fri.'}
      </Body>

      <YStack gap="$2">
        <Overline>Logged</Overline>
        <ListCard testID={`${testID}-logged`}>
          {SAMPLE_LIFTS.map((lift, index) => (
            <YStack key={lift.id}>
              {index > 0 ? <Divider sport={sport} scheme={scheme} inset={16} /> : null}
              <XStack
                minH={44}
                px="$4"
                gap="$3"
                items="center"
                accessible
                accessibilityLabel={`${lift.name}, ${prescriptionWithLoad(lift)}, Done`}
              >
                <YStack aria-hidden>
                  <Check size={16} color={roles.words} />
                </YStack>
                <Body flex={1} py="$2">
                  {lift.name}
                </Body>
                <Supporting numeric shrink={0}>
                  {prescriptionWithLoad(lift)}
                </Supporting>
              </XStack>
            </YStack>
          ))}
        </ListCard>
      </YStack>
    </TrainingScreen>
  )
}

/**
 * Finish strip (Instrument summary, with a strip). The summary ground is
 * `instrumentBackground`; the strip is the first leg on `boardSurface` with
 * one X in the words colour and Done. Not a full court, not its own route.
 */
export function FinishStripScreen({
  sport = DEFAULT_SPORT,
  scheme = 'chalkboard',
  testID = 'finish-strip',
  ...rest
}: FinishStripScreenProps) {
  return (
    <SystemThemeProvider sport={sport} scheme={scheme}>
      <FinishStripInner sport={sport} scheme={scheme} testID={testID} {...rest} />
    </SystemThemeProvider>
  )
}
