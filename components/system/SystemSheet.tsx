import React, { useEffect, useState, type ReactNode } from 'react'
import { Keyboard, Platform } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ScrollView, Sheet, Text, View, XStack, YStack, type ColorTokens } from 'tamagui'
import { RADIUS_ROLES } from '../../lib/spaceScale'
import {
  MUTED_ALPHA,
  resolveSportSlug,
  sportTheme,
  type Scheme,
  type Sport,
} from '../../lib/sportTokens'
import { TYPE_SCALE } from '../../lib/typeScale'

const DEFAULT_SNAP_POINTS = [55]
const DEFAULT_KEYBOARD_SNAP_POINTS = [85]
const GRAB_ALPHA = 0.4

function hexWithAlpha(hex: string, opacity: number): ColorTokens {
  const clean = hex.replace(/^#/, '')
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  const clamped = Math.max(0, Math.min(1, opacity))
  return `rgba(${r}, ${g}, ${b}, ${clamped})` as ColorTokens
}

export interface SystemSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  sport: Sport | string
  scheme: Scheme
  /** Optional section-scale sheet heading (18/24 SemiBold in words). */
  title?: string
  /** Optional trailing header control (e.g. a text-only Close button). */
  headerAction?: ReactNode
  /** Snap points when the software keyboard is hidden. Default `[55]`. */
  snapPoints?: number[]
  /** Snap points while the software keyboard is visible on native. Default `[85]`. */
  keyboardSnapPoints?: number[]
  dismissOnSnapToBottom?: boolean
  testID?: string
  children: ReactNode
}

/**
 * Keyboard-aware bottom sheet following DESIGN.md and AGENTS.md:
 * - Ground: `instrumentBackground` with 16pt top corner radius (`RADIUS_ROLES.sheet`).
 * - Scrim: `instrumentBackground` (chalkboard) or `ink` (whiteboard) at 0.72 opacity.
 * - Grab handle: centered 36x4 pill in words at 0.4 opacity.
 * - Raises snap point on native while keyboard is visible; scrolls with
 *   `keyboardShouldPersistTaps="handled"` and `insets.bottom + 16` bottom padding.
 */
export function SystemSheet({
  open,
  onOpenChange,
  sport,
  scheme,
  title,
  headerAction,
  snapPoints = DEFAULT_SNAP_POINTS,
  keyboardSnapPoints = DEFAULT_KEYBOARD_SNAP_POINTS,
  dismissOnSnapToBottom = true,
  testID,
  children,
}: SystemSheetProps) {
  const insets = useSafeAreaInsets()
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false)

  useEffect(() => {
    if (Platform.OS === 'web') return

    const showSub = Keyboard.addListener('keyboardDidShow', () => {
      setIsKeyboardVisible(true)
    })
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setIsKeyboardVisible(false)
    })

    return () => {
      showSub.remove()
      hideSub.remove()
    }
  }, [])

  const theme = sportTheme(resolveSportSlug(sport), scheme)
  const wordsHex = scheme === 'chalkboard' ? theme.chalk.hex : theme.ink.hex
  const scrimBase = scheme === 'chalkboard' ? theme.instrumentBackground.hex : theme.ink.hex

  const groundColor = theme.instrumentBackground.hex as ColorTokens
  const wordsColor = wordsHex as ColorTokens
  const mutedColor = hexWithAlpha(wordsHex, MUTED_ALPHA)
  const scrimColor = hexWithAlpha(scrimBase, MUTED_ALPHA)
  const grabColor = hexWithAlpha(wordsHex, GRAB_ALPHA)

  const activeSnapPoints = isKeyboardVisible ? keyboardSnapPoints : snapPoints

  return (
    <Sheet
      modal
      open={open}
      onOpenChange={onOpenChange}
      snapPoints={activeSnapPoints}
      dismissOnSnapToBottom={dismissOnSnapToBottom}
    >
      <Sheet.Overlay
        testID={testID ? `${testID}-overlay` : undefined}
        bg={scrimColor}
      />
      <Sheet.Frame
        testID={testID ? `${testID}-frame` : undefined}
        bg={groundColor}
        rounded={RADIUS_ROLES.sheet}
        borderTopLeftRadius={RADIUS_ROLES.sheet}
        borderTopRightRadius={RADIUS_ROLES.sheet}
        borderBottomLeftRadius={0}
        borderBottomRightRadius={0}
        borderTopWidth={1}
        borderColor={mutedColor}
        maxW={402}
        self="center"
        width="100%"
        px="$4"
        pt="$2"
      >
        {open ? (
          <>
            <View
              testID={testID ? `${testID}-handle` : undefined}
              self="center"
              width={36}
              height={4}
              rounded={2}
              bg={grabColor}
              mt="$1"
              mb="$3"
              accessible={false}
              importantForAccessibility="no"
              aria-hidden
            />

            {title || headerAction ? (
              <XStack items="center" justify="space-between" gap="$3" pb="$3">
                {title ? (
                  <Text
                    testID={testID ? `${testID}-title` : undefined}
                    accessibilityRole="header"
                    fontFamily="$body"
                    fontWeight="600"
                    fontSize={TYPE_SCALE.section.size}
                    lineHeight={TYPE_SCALE.section.lineHeight}
                    color={wordsColor}
                    flex={1}
                    shrink={1}
                  >
                    {title}
                  </Text>
                ) : (
                  <View flex={1} />
                )}
                {headerAction ?? null}
              </XStack>
            ) : null}

            <ScrollView
              testID={testID ? `${testID}-scroll` : undefined}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <YStack
                testID={testID ? `${testID}-content` : undefined}
                pb={insets.bottom + 16}
                gap="$4"
              >
                {children}
              </YStack>
            </ScrollView>
          </>
        ) : null}
      </Sheet.Frame>
    </Sheet>
  )
}
