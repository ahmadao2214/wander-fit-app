import React, { useState } from 'react'
import { Platform, Pressable, type ViewStyle } from 'react-native'
import { ChevronRight, Minus, Plus } from '@tamagui/lucide-icons'
import { XStack, YStack } from 'tamagui'
import { RADIUS_ROLES } from '../../../lib/spaceScale'
import { DEFAULT_SPORT, type Scheme, type Sport } from '../../../lib/sportTokens'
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
import { EXECUTE_SAMPLE, ExecuteView } from './ExecuteScreen'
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

export interface SetEditScreenProps {
  sport?: Sport | string
  scheme?: Scheme
  /** Whether the sheet is open. Default true: this is the Set edit state. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  initialReps?: number
  initialLoad?: number
  onSave?: (set: { reps: number; load: number }) => void
  testID?: string
}

function SetEditInner({
  sport,
  scheme,
  open,
  onOpenChange,
  initialReps,
  initialLoad,
  onSave,
  testID,
}: Required<Pick<SetEditScreenProps, 'sport' | 'scheme' | 'testID' | 'open' | 'initialReps' | 'initialLoad'>> &
  Pick<SetEditScreenProps, 'onOpenChange' | 'onSave'>) {
  const [reps, setReps] = useState(initialReps)
  const [load, setLoad] = useState(initialLoad)
  const { lift, setIndex, loadUnit } = EXECUTE_SAMPLE
  const close = () => onOpenChange?.(false)

  return (
    <YStack flex={1}>
      <ExecuteView sport={sport} scheme={scheme} testID={`${testID}-execute`} hiddenFromAccessibility={open} />
      <SystemSheet
        open={open}
        onOpenChange={(next) => onOpenChange?.(next)}
        sport={sport}
        scheme={scheme}
        title={`Set ${setIndex} · ${lift.name}`}
        snapPoints={[62]}
        headerAction={
          <TextAction label="Close" accessibilityLabel="Close set edit" onPress={close} testID={`${testID}-close`} />
        }
        testID={`${testID}-sheet`}
      >
        <XStack gap="$3">
          <Stepper
            value={reps}
            label="reps"
            min={1}
            step={1}
            onChange={setReps}
            testID={`${testID}-reps`}
          />
          <Stepper
            value={load}
            unit={loadUnit}
            label="load"
            min={0}
            step={LOAD_STEP}
            onChange={setLoad}
            testID={`${testID}-load`}
          />
        </XStack>

        <ListCard testID={`${testID}-rpe`}>
          <Pressable accessibilityRole="button" accessibilityLabel="RPE 7, 3 reps left. Change RPE." style={{ ...ROW_PRESS, minHeight: MIN_TOUCH + 4, justifyContent: 'center' }}>
            <XStack px="$4" gap="$3" items="center" pointerEvents="none">
              <Overline>RPE</Overline>
              <Title numeric>7</Title>
              <Supporting flex={1}>3 reps left</Supporting>
              <ChevronRightGlyph />
            </XStack>
          </Pressable>
        </ListCard>

        <ActionButton
          label="Save"
          onPress={() => onSave?.({ reps, load })}
          sport={sport}
          scheme={scheme}
          testID={`${testID}-primary`}
        />
      </SystemSheet>
    </YStack>
  )
}

function ChevronRightGlyph() {
  const roles = useSystemRoles()
  return (
    <YStack aria-hidden>
      <ChevronRight size={18} color={roles.words} />
    </YStack>
  )
}

/**
 * Set edit (Instrument). A `SystemSheet` on Execute. No court. Steppers for
 * reps and load, and one filled button: Save. No Skip Set.
 */
export function SetEditScreen({
  sport = DEFAULT_SPORT,
  scheme = 'chalkboard',
  open = true,
  onOpenChange,
  initialReps = EXECUTE_SAMPLE.reps,
  initialLoad = EXECUTE_SAMPLE.loadValue,
  onSave,
  testID = 'set-edit',
}: SetEditScreenProps) {
  return (
    <SystemThemeProvider sport={sport} scheme={scheme}>
      <SetEditInner
        sport={sport}
        scheme={scheme}
        open={open}
        onOpenChange={onOpenChange}
        initialReps={initialReps}
        initialLoad={initialLoad}
        onSave={onSave}
        testID={testID}
      />
    </SystemThemeProvider>
  )
}
