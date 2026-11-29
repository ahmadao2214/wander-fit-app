import type { ComponentProps } from 'react'
import { Tabs } from 'expo-router'
import { YStack } from 'tamagui'
import { AthleteOnlyRoute } from '../../components/AuthGuard'
import { TabBar, systemRoles } from '../../components/system'
import { useSportScheme } from '../../hooks/useSportScheme'
import {
  ATHLETE_TAB_ROUTE_NAMES,
  SCREENS_WITH_OWN_TAB_BAR,
  tabForRoute,
} from '../../lib/athleteTabs'
import { DEFAULT_SPORT } from '../../lib/sportTokens'

type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0]

/**
 * The system tab bar for routes that don't draw their own. Today and Program
 * draw it inside the screen, on their own ground (DESIGN.md: the tab bar has
 * no fill and sits on the screen's ground), so here it is nothing for them.
 * The rest have not moved to the new screens yet; their bar sits on the
 * instrument ground.
 */
export function AthleteTabBar({ state, navigateToTab }: Pick<BottomTabBarProps, 'state' | 'navigateToTab'>) {
  const scheme = useSportScheme()
  const routeName = state.routes[state.index]?.name ?? 'index'
  if (SCREENS_WITH_OWN_TAB_BAR.includes(routeName)) return null
  const roles = systemRoles(DEFAULT_SPORT, scheme)
  return (
    <YStack bg={roles.instrumentBackground} testID="athlete-tab-bar">
      <TabBar
        activeTab={tabForRoute(routeName)}
        onSelect={(tab) => {
          const route = state.routes.find((r) => r.name === ATHLETE_TAB_ROUTE_NAMES[tab])
          if (route) navigateToTab(route.key)
        }}
        sport={DEFAULT_SPORT}
        scheme={scheme}
      />
    </YStack>
  )
}

/**
 * Athlete Tab Layout
 *
 * The main navigation for authenticated athletes who have completed intake.
 *
 * Tabs: Today, Program, History, Profile (the system TabBar,
 * components/system/TabBar). Workout, Training Science, and Settings are routes
 * in the navigator with no tab of their own; Workout detail screens are a Stack
 * in app/(athlete)/workout/_layout.tsx, following Expo Router's pattern for
 * stacks inside tabs.
 */
export default function AthleteLayout() {
  return (
    <AthleteOnlyRoute>
      <Tabs tabBar={(props) => <AthleteTabBar {...props} />} screenOptions={{ headerShown: false }}>
        <Tabs.Screen name="index" options={{ title: 'Today' }} />
        <Tabs.Screen name="program" options={{ title: 'Program' }} />
        <Tabs.Screen name="history" options={{ title: 'History' }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
        {/* Workout stack is nested - has its own _layout.tsx */}
        <Tabs.Screen name="workout" options={{ title: 'Workout' }} />
        {/* Training Science Stack - accessed via Profile, not a tab */}
        <Tabs.Screen name="training-science" options={{ title: 'Training Science' }} />
        {/* App Settings - opened from Profile, not a tab. */}
        <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
      </Tabs>
    </AthleteOnlyRoute>
  )
}
