import React from 'react'
import { YStack } from 'tamagui'
import { RADIUS_ROLES } from '../../../lib/spaceScale'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import {
  ActionButton,
  Body,
  DIVIDER_OPACITY,
  SectionTitle,
  SystemThemeProvider,
  TextAction,
  hexWithAlpha,
  useSystemRoles,
} from '../../system'
import { ExecuteView } from './ExecuteScreen'
import { Scrim } from './TrainingParts'

const DIALOG_TITLE = 'Pause this workout?'

export interface ExecutePauseScreenProps {
  sport?: Sport | string
  scheme?: Scheme
  onKeepGoing?: () => void
  onPauseAndExit?: () => void
  testID?: string
}

function PauseDialog({
  onKeepGoing,
  onPauseAndExit,
  testID,
}: Pick<ExecutePauseScreenProps, 'onKeepGoing' | 'onPauseAndExit'> & { testID: string }) {
  const roles = useSystemRoles()
  return (
    <YStack position="absolute" t={0} r={0} b={0} l={0} justify="center" px="$4">
      <YStack
        testID={`${testID}-dialog`}
        role="alertdialog"
        aria-modal
        aria-label={DIALOG_TITLE}
        accessibilityViewIsModal
        bg={roles.instrumentBackground}
        rounded={RADIUS_ROLES.sheet}
        borderWidth={1}
        borderColor={hexWithAlpha(roles.words, DIVIDER_OPACITY)}
        p="$4"
        gap="$3"
      >
        <YStack gap="$1.5">
          <SectionTitle testID={`${testID}-dialog-title`}>{DIALOG_TITLE}</SectionTitle>
          <Body testID={`${testID}-dialog-body`}>
            Your logged sets are saved. Pick up where you left off from Today.
          </Body>
        </YStack>
        <YStack gap="$1">
          <ActionButton label="Pause and exit" onPress={onPauseAndExit} testID={`${testID}-primary`} />
          <TextAction label="Keep going" onPress={onKeepGoing} testID={`${testID}-keep-going`} />
        </YStack>
      </YStack>
    </YStack>
  )
}

function ExecutePauseInner({
  sport,
  scheme,
  onKeepGoing,
  onPauseAndExit,
  testID,
}: Required<Pick<ExecutePauseScreenProps, 'sport' | 'scheme' | 'testID'>> &
  Omit<ExecutePauseScreenProps, 'sport' | 'scheme' | 'testID'>) {
  return (
    <ExecuteView
      sport={sport}
      scheme={scheme}
      testID={`${testID}-execute`}
      hiddenFromAccessibility
      overlay={
        <>
          <Scrim testID={`${testID}-scrim`} />
          <PauseDialog onKeepGoing={onKeepGoing} onPauseAndExit={onPauseAndExit} testID={testID} />
        </>
      }
    />
  )
}

/**
 * Execute with the pause and exit dialog (Instrument). No court. The
 * dialog's one filled button pauses and exits; keeping going is text.
 */
export function ExecutePauseScreen({
  sport = DEFAULT_SPORT,
  scheme = 'chalkboard',
  testID = 'execute-pause',
  ...rest
}: ExecutePauseScreenProps) {
  return (
    <SystemThemeProvider sport={sport} scheme={scheme}>
      <ExecutePauseInner sport={sport} scheme={scheme} testID={testID} {...rest} />
    </SystemThemeProvider>
  )
}
