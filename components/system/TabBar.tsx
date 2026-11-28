import React from 'react'
import { Platform, Pressable, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ClipboardList, Dumbbell, History as HistoryIcon, User } from '@tamagui/lucide-icons'
import { Text, XStack, YStack, type ColorTokens } from 'tamagui'
import { SPACE } from '../../lib/spaceScale'
import { MUTED_ALPHA, resolveSportSlug, sportTheme, type Scheme, type Sport } from '../../lib/sportTokens'
import { TYPE_SCALE } from '../../lib/typeScale'

export const SYSTEM_TABS = ['today', 'program', 'history', 'profile'] as const
export type SystemTabId = (typeof SYSTEM_TABS)[number]

type IconProps = React.ComponentProps<typeof User>
type TabIcon = React.ComponentType<IconProps>

const TAB_CONFIG: readonly { id: SystemTabId; label: string; Icon: TabIcon }[] = [
  { id: 'today', label: 'Today', Icon: Dumbbell },
  { id: 'program', label: 'Program', Icon: ClipboardList },
  { id: 'history', label: 'History', Icon: HistoryIcon },
  { id: 'profile', label: 'Profile', Icon: User },
]

function hexToRgba(hex: string, alpha: number): ColorTokens {
  const clean = hex.replace(/^#/, '')
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})` as ColorTokens
}

export interface TabBarProps {
  activeTab: SystemTabId
  onSelect: (tab: SystemTabId) => void
  sport: Sport | string
  scheme: Scheme
  testID?: string
}

/**
 * Ground-flush 4-tab bar (DESIGN.md).
 * Carries no fill of its own (`bg="transparent"`) and sits directly on the
 * screen's ground (`instrumentBackground` or `boardSurface`) beneath a 1px
 * hairline divider in the words colour at 0.72 opacity.
 */
export function TabBar({ activeTab, onSelect, sport, scheme, testID }: TabBarProps) {
  const insets = useSafeAreaInsets()
  const theme = sportTheme(resolveSportSlug(sport), scheme)
  const wordsHex = scheme === 'chalkboard' ? theme.chalk.hex : theme.ink.hex
  const words = wordsHex as ColorTokens
  const marker = theme.marker.hex as ColorTokens
  const dividerColor = hexToRgba(wordsHex, MUTED_ALPHA)

  return (
    <XStack
      testID={testID ?? 'tab-bar'}
      accessibilityRole="tablist"
      width="100%"
      bg="transparent"
      borderTopWidth={1}
      borderTopColor={dividerColor}
      pt="$1.5"
      pb={Math.max(insets.bottom, SPACE[2])}
      px="$2"
      items="stretch"
    >
      {TAB_CONFIG.map(({ id, label, Icon }) => {
        const isActive = activeTab === id
        const tint = isActive ? marker : words
        const opacity = isActive ? 1 : MUTED_ALPHA

        return (
          <Pressable
            key={id}
            onPress={() => onSelect(id)}
            testID={`tab-${id}`}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: isActive }}
            aria-selected={isActive}
            style={({ pressed }): ViewStyle => ({
              flex: 1,
              minHeight: 44,
              cursor: Platform.OS === 'web' ? 'pointer' : 'auto',
              opacity: pressed ? MUTED_ALPHA : 1,
            })}
          >
            <YStack flex={1} minH={44} items="center" justify="center" gap="$1" py="$1">
              <YStack
                opacity={opacity}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
              >
                <Icon size={22} color={tint} />
              </YStack>
              <Text
                testID={`tab-${id}-label`}
                fontFamily="$body"
                fontSize={TYPE_SCALE.caption.size}
                lineHeight={TYPE_SCALE.caption.lineHeight}
                fontWeight={isActive ? '700' : '500'}
                color={tint}
                opacity={opacity}
                selectable={false}
              >
                {label}
              </Text>
            </YStack>
          </Pressable>
        )
      })}
    </XStack>
  )
}

export default TabBar
