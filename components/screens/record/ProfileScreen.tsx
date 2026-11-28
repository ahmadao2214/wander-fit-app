import React, { type ReactNode } from 'react'
import { XStack, YStack } from 'tamagui'
import type { Scheme, Sport } from '../../../lib/sportTokens'
import {
  Divider,
  FactRow,
  MUTED_OPACITY,
  SectionTitle,
  SurfaceCard,
  TextAction,
  Title,
  hexWithAlpha,
  systemRoles,
  type SystemTabId,
} from '../../system'
import { SAMPLE_MAXES, formatPounds, type CoreMax } from './maxes'
import { RecordGroup, RecordRow } from './RecordRow'
import { RecordShell } from './RecordShell'

export interface ProfileFacts {
  name: string
  sport: string
  phase: 'Build' | 'Train' | 'Sharpen'
  week: number
  /** Sessions a week. */
  daysPerWeek: number
  experience: string
}

export const SAMPLE_PROFILE: ProfileFacts = {
  name: 'Jordan Lee',
  sport: 'Basketball',
  phase: 'Build',
  week: 4,
  daysPerWeek: 3,
  experience: '1–2 years',
}

export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export interface ProfileScreenProps {
  sport: Sport | string
  scheme: Scheme
  profile?: ProfileFacts
  maxes?: readonly CoreMax[]
  onEditMax?: (slug: CoreMax['slug']) => void
  onOpenTrainingScience?: () => void
  onOpenSettings?: () => void
  onSignOut?: () => void
  onSelectTab?: (tab: SystemTabId) => void
  /** A sheet on Profile (the Max sheet). */
  overlay?: ReactNode
  testID?: string
}

/**
 * Profile (DESIGN.md: Instrument). The athlete, their maxes, Learn, and
 * Settings. Sign out is a text action, not a filled button. No play.
 */
export function ProfileScreen({
  sport,
  scheme,
  profile = SAMPLE_PROFILE,
  maxes = SAMPLE_MAXES,
  onEditMax,
  onOpenTrainingScience,
  onOpenSettings,
  onSignOut,
  onSelectTab,
  overlay,
  testID = 'profile',
}: ProfileScreenProps) {
  const roles = systemRoles(sport, scheme)

  return (
    <RecordShell
      sport={sport}
      scheme={scheme}
      title="Profile"
      activeTab="profile"
      onSelectTab={onSelectTab}
      overlay={overlay}
      testID={testID}
    >
      <SurfaceCard sport={sport} scheme={scheme} testID={`${testID}-athlete`}>
        <YStack gap="$2">
          <XStack items="center" gap="$3" pb="$1">
            <YStack
              width={52}
              height={52}
              rounded={26}
              borderWidth={1}
              borderColor={hexWithAlpha(roles.words, MUTED_OPACITY)}
              items="center"
              justify="center"
              accessible={false}
              importantForAccessibility="no-hide-descendants"
              aria-hidden
            >
              <SectionTitle accessibilityRole="none">{initialsOf(profile.name)}</SectionTitle>
            </YStack>
            <Title testID={`${testID}-name`} flex={1} shrink={1}>
              {profile.name}
            </Title>
          </XStack>
          <Divider sport={sport} scheme={scheme} />
          <YStack>
            <FactRow sport={sport} scheme={scheme} label="Sport" value={profile.sport} testID={`${testID}-sport`} />
            <FactRow sport={sport} scheme={scheme} label="Phase" value={profile.phase} testID={`${testID}-phase`} />
            <FactRow
              sport={sport}
              scheme={scheme}
              label="Week"
              value={String(profile.week)}
              numericValue
              testID={`${testID}-week`}
            />
            <FactRow
              sport={sport}
              scheme={scheme}
              label="Training"
              value={`${profile.daysPerWeek} a week`}
              numericValue
              testID={`${testID}-training`}
            />
            <FactRow
              sport={sport}
              scheme={scheme}
              label="Experience"
              value={profile.experience}
              numericValue
              testID={`${testID}-experience`}
            />
          </YStack>
        </YStack>
      </SurfaceCard>

      <RecordGroup sport={sport} scheme={scheme} label="My maxes" testID={`${testID}-maxes`}>
        {maxes.map((max) => (
          <RecordRow
            key={max.slug}
            label={max.name}
            value={formatPounds(max.value)}
            numericValue
            strongValue
            onPress={onEditMax ? () => onEditMax(max.slug) : undefined}
            accessibilityLabel={`Edit ${max.name} max, ${formatPounds(max.value)}`}
            testID={`${testID}-max-${max.slug}`}
          />
        ))}
      </RecordGroup>

      <RecordGroup sport={sport} scheme={scheme} label="Learn" testID={`${testID}-learn`}>
        <RecordRow
          label="Training Science"
          supporting="Understand your program"
          onPress={onOpenTrainingScience ?? (() => {})}
          testID={`${testID}-training-science`}
        />
      </RecordGroup>

      <RecordGroup sport={sport} scheme={scheme} label="Settings" testID={`${testID}-settings`}>
        <RecordRow
          label="App settings"
          onPress={onOpenSettings ?? (() => {})}
          testID={`${testID}-app-settings`}
        />
      </RecordGroup>

      <TextAction label="Sign out" onPress={onSignOut} testID={`${testID}-sign-out`} />
    </RecordShell>
  )
}
