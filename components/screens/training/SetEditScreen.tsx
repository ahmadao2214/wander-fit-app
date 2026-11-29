import React, { useState } from 'react'
import { Platform, Pressable, type ViewStyle } from 'react-native'
import { ChevronRight, Minus, Plus } from '@tamagui/lucide-icons'
import { XStack, YStack } from 'tamagui'
import { RADIUS_ROLES } from '../../../lib/spaceScale'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
import type { ExecuteData, SetEditData } from '../../../lib/workoutScreens'
import {
  ActionButton,
  Body,
  DIVIDER_OPACITY,
  MUTED_OPACITY,
  Overline,
  Supporting,
  SystemSheet,
  SystemThemeProvider,
  TextAction,
  Title,
  hexWithAlpha,
  useSystemRoles,
} from '../../system'
import { ExecuteView } from './ExecuteView'
import { ListCard, MIN_TOUCH, ROW_PRESS } from './TrainingParts'

const LOAD_STEP = 5

function StepButton({
  label,
  disabled,
  onPress,
  children,
  testID,
}: {
  label: string
  disabled?: boolean
  onPress: () => void
  children: React.ReactNode
  testID: string
}) {
  const roles = useSystemRoles()
  return (
    <Pressable
      testID={testID}
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      aria-disabled={Boolean(disabled) || undefined}
      style={({ pressed }): ViewStyle => ({
        flex: 1,
        minHeight: MIN_TOUCH + 4,
        borderRadius: RADIUS_ROLES.container,
        borderWidth: 1,
        borderColor: String(hexWithAlpha(roles.words, DIVIDER_OPACITY)),
        backgroundColor: 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.5 : pressed ? MUTED_OPACITY : 1,
        cursor: Platform.OS === 'web' && !disabled ? 'pointer' : 'auto',
      })}
    >
      <YStack aria-hidden pointerEvents="none">
        {children}
      </YStack>
    </Pressable>
  )
}

/** A value with its own − / + pair. The value is tabular. */
function Stepper({
  value,
  unit,
  label,
  min,
  step,
  onChange,
  testID,
}: {
  value: number
  unit?: string
  label: string
  min: number
  step: number
  onChange: (next: number) => void
  testID: string
}) {
  const roles = useSystemRoles()
  return (
    <YStack flex={1} gap="$2" testID={testID}>
      <ListCard>
        <YStack p="$4" gap="$1" accessible accessibilityLabel={`${value}${unit ? ` ${unit}` : ''} ${label}`}>
          <XStack items="baseline" gap="$1">
            <Title numeric testID={`${testID}-value`}>
              {String(value)}
            </Title>
            {unit ? <Body>{unit}</Body> : null}
          </XStack>
          <Supporting>{label}</Supporting>
        </YStack>
      </ListCard>
      <XStack gap="$2">
        <StepButton
          label={`Fewer ${label}`}
          disabled={value - step < min}
          onPress={() => onChange(value - step)}
          testID={`${testID}-decrement`}
        >
          <Minus size={20} color={roles.words} />
        </StepButton>
        <StepButton label={`More ${label}`} onPress={() => onChange(value + step)} testID={`${testID}-increment`}>
          <Plus size={20} color={roles.words} />
        </StepButton>
      </XStack>
    </YStack>
  )
}

/** What Save hands back. A load of 0 is no load. */
export interface SetEditValue {
  reps: number
  load: number
  rpe: number | null
}

/** "3 reps left": reps in reserve at an RPE. */
function repsLeft(rpe: number): string {
  const left = Math.max(0, 10 - rpe)
  if (left >= 5) return '5 or more reps left'
  return `${left} ${left === 1 ? 'rep' : 'reps'} left`
}

function ChevronRightGlyph() {
  const roles = useSystemRoles()
  return (
    <YStack aria-hidden>
      <ChevronRight size={18} color={roles.words} />
    </YStack>
  )
}

function SetEditFields({
  sport,
  scheme,
  data,
  onSave,
  testID,
}: {
  sport: Sport | string
  scheme: Scheme
  data: SetEditData
  onSave?: (set: SetEditValue) => void
  testID: string
}) {
  const [reps, setReps] = useState(data.reps)
  const [load, setLoad] = useState(data.load)
  const [rpe, setRpe] = useState(data.rpe)

  return (
    <>
      <XStack gap="$3">
        <Stepper value={reps} label="reps" min={1} step={1} onChange={setReps} testID={`${testID}-reps`} />
        <Stepper
          value={load}
          unit={data.loadUnit}
          label="load"
          min={0}
          step={LOAD_STEP}
          onChange={setLoad}
          testID={`${testID}-load`}
        />
      </XStack>

      {rpe !== null ? (
        <ListCard testID={`${testID}-rpe`}>
          {/* One tap is one step harder; after 10 it starts again at 1 */}
          <Pressable
            testID={`${testID}-rpe-change`}
            onPress={() => setRpe(rpe >= 10 ? 1 : rpe + 1)}
            accessibilityRole="button"
            accessibilityLabel={`RPE ${rpe}, ${repsLeft(rpe)}. Change RPE.`}
            style={{ ...ROW_PRESS, minHeight: MIN_TOUCH + 4, justifyContent: 'center' }}
          >
            <XStack px="$4" gap="$3" items="center" pointerEvents="none">
              <Overline>RPE</Overline>
              <Title numeric testID={`${testID}-rpe-value`}>
                {String(rpe)}
              </Title>
              <Supporting flex={1}>{repsLeft(rpe)}</Supporting>
              <ChevronRightGlyph />
            </XStack>
          </Pressable>
        </ListCard>
      ) : null}

      <ActionButton
        label="Save"
        onPress={() => onSave?.({ reps, load, rpe })}
        sport={sport}
        scheme={scheme}
        testID={`${testID}-primary`}
      />
    </>
  )
}

export interface SetEditSheetProps {
  sport: Sport | string
  scheme: Scheme
  open: boolean
  onOpenChange?: (open: boolean) => void
  /** The set being edited. The steppers start from it each time the sheet opens. */
  data: SetEditData
  onSave?: (set: SetEditValue) => void
  testID: string
}

/**
 * The Set edit sheet (a `SystemSheet`), to open over Execute. Steppers for
 * reps and load, the RPE row, and one filled button: Save. No Skip Set.
 */
export function SetEditSheet({ sport, scheme, open, onOpenChange, data, onSave, testID }: SetEditSheetProps) {
  const close = () => onOpenChange?.(false)
  return (
    <SystemSheet
      open={open}
      onOpenChange={(next) => onOpenChange?.(next)}
      sport={sport}
      scheme={scheme}
      title={data.title}
      snapPoints={[62]}
      headerAction={
        <TextAction label="Close" accessibilityLabel="Close set edit" onPress={close} testID={`${testID}-close`} />
      }
      testID={`${testID}-sheet`}
    >
      {/* Keyed by the set, so a different set starts from its own values */}
      <SetEditFields
        key={`${data.title}:${data.reps}:${data.load}:${data.rpe}`}
        sport={sport}
        scheme={scheme}
        data={data}
        onSave={onSave}
        testID={testID}
      />
    </SystemSheet>
  )
}

export interface SetEditScreenProps extends Omit<SetEditSheetProps, 'sport' | 'scheme' | 'open' | 'testID'> {
  sport?: Sport | string
  scheme?: Scheme
  /** Whether the sheet is open. Default true: this is the Set edit state. */
  open?: boolean
  /** Execute, beneath the sheet. */
  execute: ExecuteData
  testID?: string
}

/**
 * Set edit (Instrument). A `SystemSheet` on Execute. No court. Steppers for
 * reps and load, and one filled button: Save. No Skip Set.
 */
export function SetEditScreen({
  sport = DEFAULT_SPORT,
  scheme = 'chalkboard',
  open = true,
  execute,
  testID = 'set-edit',
  ...sheet
}: SetEditScreenProps) {
  return (
    <SystemThemeProvider sport={sport} scheme={scheme}>
      <YStack flex={1}>
        <ExecuteView
          sport={sport}
          scheme={scheme}
          data={execute}
          testID={`${testID}-execute`}
          hiddenFromAccessibility={open}
        />
        <SetEditSheet sport={sport} scheme={scheme} open={open} testID={testID} {...sheet} />
      </YStack>
    </SystemThemeProvider>
  )
}
