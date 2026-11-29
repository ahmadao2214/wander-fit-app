import React, { type ReactNode } from 'react'
import { Platform, Pressable } from 'react-native'
import { Bug, Lightbulb, Settings, Sparkles, Star } from '@tamagui/lucide-icons'
import { XStack, YStack } from 'tamagui'
import type { Scheme, Sport } from '../../../lib/sportTokens'
import {
  Caption,
  Divider,
  MUTED_OPACITY,
  Supporting,
  SurfaceCard,
  TextAction,
  Title,
  hexWithAlpha,
  systemRoles,
  type SystemTabId,
} from '../../system'
import { SAMPLE_MAXES, type CoreMax } from './maxes'
import { RecordGroup, RecordRow } from './RecordRow'
import { RecordShell } from './RecordShell'

export interface ProfileFacts {
  name: string
  sport: string
  /** Program skill, the line under the name. */
  skillLevel: string
  phase: 'Build' | 'Train' | 'Sharpen'
  week: number
  /** Sport category name. The stored code stays off the screen. */
  category: string
  daysPerWeek: number
  experience: string
  lastAssessment: string
  email: string
}

export const SAMPLE_PROFILE: ProfileFacts = {
  name: 'Jordan Lee',
  sport: 'Basketball',
  skillLevel: 'Novice',
  phase: 'Build',
  week: 4,
  category: 'Power',
  daysPerWeek: 3,
  experience: '1–2 years',
  lastAssessment: 'Sep 28',
  email: 'jordan.lee@example.com',
}

export type ProfileFeedback = 'rate' | 'bug' | 'feature'

export interface ProfileScreenProps {
  sport: Sport | string
  scheme: Scheme
  profile?: ProfileFacts
  maxes?: readonly CoreMax[]
  onEditMax?: (slug: CoreMax['slug']) => void
  onOpenTrainingScience?: () => void
  onOpenFeedback?: (which: ProfileFeedback) => void
  onOpenSettings?: () => void
  onSignOut?: () => void
  onSelectTab?: (tab: SystemTabId) => void
  /** A sheet on Profile (the Max sheet). */
  overlay?: ReactNode
  testID?: string
}

/**
 * Profile, in the arrangement the app already ships, painted with the system.
 * The name is the title. Sport and phase sit with it. Maxes are one card of
 * tiles. Facts, learn, feedback, and settings are groups. Sign out is text.
 * No play, and no phase fill.
 */
export function ProfileScreen({
  sport,
  scheme,
  profile = SAMPLE_PROFILE,
  maxes = SAMPLE_MAXES,
  onEditMax,
  onOpenTrainingScience,
  onOpenFeedback,
  onOpenSettings,
  onSignOut,
  onSelectTab,
  overlay,
  testID = 'profile',
}: ProfileScreenProps) {
  const roles = systemRoles(sport, scheme)
  const hairline = hexWithAlpha(roles.words, MUTED_OPACITY)

  return (
    <RecordShell
      sport={sport}
      scheme={scheme}
      title={profile.name}
      supporting={`${profile.skillLevel} · ${profile.sport}`}
      activeTab="profile"
      onSelectTab={onSelectTab}
      overlay={overlay}
      testID={testID}
    >
      <XStack justify="space-between" gap="$3" testID={`${testID}-phase-line`}>
        <Supporting testID={`${testID}-phase`}>{profile.phase}</Supporting>
        <Supporting numeric testID={`${testID}-week`}>{`Week ${profile.week}`}</Supporting>
      </XStack>

      <SurfaceCard sport={sport} scheme={scheme} padded={false} testID={`${testID}-maxes`}>
        <XStack>
          {maxes.map((max, index) => (
            <Pressable
              key={max.slug}
              accessibilityRole="button"
              accessibilityLabel={`Edit ${max.name} max, ${max.value} pounds`}
              onPress={onEditMax ? () => onEditMax(max.slug) : undefined}
              testID={`${testID}-max-${max.slug}`}
              style={({ pressed }) => ({
                flex: 1,
                minHeight: 72,
                backgroundColor: 'transparent',
                opacity: pressed ? MUTED_OPACITY : 1,
                cursor: Platform.OS === 'web' ? 'pointer' : 'auto',
              })}
            >
              <YStack
                flex={1}
                minH={72}
                px="$3"
                py="$3"
                gap="$0.5"
                justify="center"
                borderLeftWidth={index > 0 ? 1 : 0}
                borderColor={hairline}
              >
                <XStack items="baseline" gap="$1">
                  <Title numeric testID={`${testID}-max-${max.slug}-value`}>
                    {String(max.value)}
                  </Title>
                  <Caption>lb</Caption>
                </XStack>
                <Caption numberOfLines={2} testID={`${testID}-max-${max.slug}-label`}>
                  {max.name}
                </Caption>
              </YStack>
            </Pressable>
          ))}
        </XStack>
      </SurfaceCard>

      <RecordGroup sport={sport} scheme={scheme} label="Training info" testID={`${testID}-training-info`}>
        <RecordRow label="Category" value={profile.category} testID={`${testID}-category`} />
        <RecordRow
          label="Training days"
          value={`${profile.daysPerWeek} a week`}
          numericValue
          testID={`${testID}-training-days`}
        />
        <RecordRow label="Experience" value={profile.experience} numericValue testID={`${testID}-experience`} />
        <RecordRow
          label="Last assessment"
          value={profile.lastAssessment}
          numericValue
          testID={`${testID}-assessment`}
        />
        <RecordRow label="Email" supporting={profile.email} testID={`${testID}-email`} />
      </RecordGroup>

      <RecordGroup sport={sport} scheme={scheme} label="Learn" testID={`${testID}-learn`}>
        <RecordRow
          icon={Lightbulb}
          label="Training Science"
          supporting="Understand your program"
          onPress={onOpenTrainingScience ?? (() => {})}
          testID={`${testID}-training-science`}
        />
      </RecordGroup>

      <RecordGroup sport={sport} scheme={scheme} label="Feedback & support" testID={`${testID}-feedback`}>
        <RecordRow
          icon={Star}
          label="Rate AsraFit"
          supporting="Share a quick private rating"
          onPress={() => onOpenFeedback?.('rate')}
          testID={`${testID}-feedback-rate`}
        />
        <RecordRow
          icon={Bug}
          label="Report a bug"
          supporting="Flag something broken or off"
          onPress={() => onOpenFeedback?.('bug')}
          testID={`${testID}-feedback-bug`}
        />
        <RecordRow
          icon={Sparkles}
          label="Request a feature"
          supporting="Suggest an improvement"
          onPress={() => onOpenFeedback?.('feature')}
          testID={`${testID}-feedback-feature`}
        />
      </RecordGroup>

      <RecordGroup sport={sport} scheme={scheme} label="Settings" testID={`${testID}-settings`}>
        <RecordRow
          icon={Settings}
          label="App settings"
          onPress={onOpenSettings ?? (() => {})}
          testID={`${testID}-app-settings`}
        />
      </RecordGroup>

      <Divider sport={sport} scheme={scheme} />
      <TextAction label="Sign out" onPress={onSignOut} testID={`${testID}-sign-out`} />
    </RecordShell>
  )
}
