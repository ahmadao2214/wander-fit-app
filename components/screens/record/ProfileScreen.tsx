import React, { useState, type ReactNode } from 'react'
import { Platform, Pressable } from 'react-native'
import {
  Bug,
  CalendarDays,
  ClipboardCheck,
  FlaskConical,
  Mail,
  Plus,
  Settings,
  Sparkles,
  Star,
  Target,
  TrendingUp,
} from '@tamagui/lucide-icons'
import { XStack, YStack } from 'tamagui'
import type { Scheme, Sport } from '../../../lib/sportTokens'
import {
  Body,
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

/**
 * What Profile states about the athlete. Everything past the name is optional:
 * before a program or an assessment exists, its rows are left off rather than
 * shown empty.
 */
export interface ProfileFacts {
  name: string
  sport?: string | null
  /** Program skill, the line under the name. */
  skillLevel?: string | null
  phase?: 'Build' | 'Train' | 'Sharpen' | null
  week?: number | null
  /** Sport category name. The stored code stays off the screen. */
  category?: string | null
  daysPerWeek?: number | null
  experience?: string | null
  lastAssessment?: string | null
  email?: string | null
}

/** A core-lift max on Profile. `value` is null until the athlete sets it. */
export interface ProfileMax extends Omit<CoreMax, 'value'> {
  value: number | null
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

/** Worst case for the stories: a long name, no program facts yet, no maxes set. */
export const SAMPLE_PROFILE_NEW_ATHLETE: ProfileFacts = {
  name: 'Alexandra Montgomery-Okonkwo',
  email: 'alexandra.montgomery-okonkwo@example.com',
}

export const SAMPLE_UNSET_MAXES: readonly ProfileMax[] = SAMPLE_MAXES.map((max) => ({ ...max, value: null }))

export type ProfileFeedback = 'rate' | 'bug' | 'feature'

export interface ProfileScreenProps {
  sport: Sport | string
  scheme: Scheme
  profile?: ProfileFacts
  maxes?: readonly ProfileMax[]
  onEditMax?: (slug: CoreMax['slug']) => void
  onOpenTrainingScience?: () => void
  /** The Feedback & support group shows only when this is wired. */
  onOpenFeedback?: (which: ProfileFeedback) => void
  /** The Settings group shows only when this is wired. */
  onOpenSettings?: () => void
  onSignOut?: () => void
  onSelectTab?: (tab: SystemTabId) => void
  /** The host navigator draws the tab bar under this screen, so the screen does not (until slice 3 swaps it). */
  hostTabBar?: boolean
  /** A sheet on Profile (the Max sheet). */
  overlay?: ReactNode
  testID?: string
}


/** Past this many characters an address no longer fits beside its label on a phone. */
const EMAIL_FITS = 24

/**
 * The athlete's email, on one line like the other facts. A long address is
 * clipped in the middle, so its start and its domain both stay readable, and
 * a tap shows it in full underneath (clipping with no way to read the rest
 * would hide the athlete's own data). The screen reader always hears all of it.
 */
function EmailRow({ email, testID }: { email: string; testID: string }) {
  const [full, setFull] = useState(false)
  const long = email.length > EMAIL_FITS
  if (!long) {
    return <RecordRow icon={Mail} label="Email" value={email} accessibilityLabel={`Email, ${email}`} testID={testID} />
  }
  return (
    <RecordRow
      icon={Mail}
      label="Email"
      value={full ? undefined : email}
      clipValue
      supporting={full ? email : undefined}
      onPress={() => setFull((shown) => !shown)}
      expanded={full}
      hideTrail
      accessibilityLabel={`Email, ${email}`}
      testID={testID}
    />
  )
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
  hostTabBar = false,
  overlay,
  testID = 'profile',
}: ProfileScreenProps) {
  const roles = systemRoles(sport, scheme)
  const hairline = hexWithAlpha(roles.words, MUTED_OPACITY)
  const supporting = [profile.skillLevel, profile.sport].filter(Boolean).join(' · ')
  const hasTrainingInfo = Boolean(
    profile.category || profile.daysPerWeek || profile.experience || profile.lastAssessment || profile.email,
  )

  return (
    <RecordShell
      sport={sport}
      scheme={scheme}
      title={profile.name}
      supporting={supporting || undefined}
      activeTab="profile"
      hostTabBar={hostTabBar}
      onSelectTab={onSelectTab}
      overlay={overlay}
      testID={testID}
    >
      {profile.phase ? (
        <XStack justify="space-between" gap="$3" testID={`${testID}-phase-line`}>
          <Supporting testID={`${testID}-phase`}>{profile.phase}</Supporting>
          {profile.week ? (
            <Supporting numeric testID={`${testID}-week`}>{`Week ${profile.week}`}</Supporting>
          ) : null}
        </XStack>
      ) : null}

      <SurfaceCard sport={sport} scheme={scheme} padded={false} testID={`${testID}-maxes`}>
        <XStack>
          {maxes.map((max, index) => (
            <Pressable
              key={max.slug}
              accessibilityRole="button"
              accessibilityLabel={
                max.value === null ? `Add ${max.name} max` : `Edit ${max.name} max, ${max.value} pounds`
              }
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
                {max.value === null ? (
                  // An empty max is an action, not a status: "+ Add max" in the marker.
                  // It measures ~86pt at 16pt SemiBold, inside the ~89pt a third of a
                  // 375pt screen leaves, so it stays on one line there. minH matches
                  // the Title line so empty and set tiles line up.
                  <XStack minH={30} items="center" gap="$0.5">
                    <Plus size={16} strokeWidth={2.5} color={roles.marker} testID={`${testID}-max-${max.slug}-add`} />
                    <Body
                      fontWeight="600"
                      color={roles.marker}
                      shrink={1}
                      testID={`${testID}-max-${max.slug}-value`}
                    >
                      Add max
                    </Body>
                  </XStack>
                ) : (
                  <XStack items="baseline" gap="$1">
                    <Title numeric testID={`${testID}-max-${max.slug}-value`}>
                      {String(max.value)}
                    </Title>
                    <Caption>lb</Caption>
                  </XStack>
                )}
                <Caption numberOfLines={2} testID={`${testID}-max-${max.slug}-label`}>
                  {max.name}
                </Caption>
              </YStack>
            </Pressable>
          ))}
        </XStack>
      </SurfaceCard>

      {hasTrainingInfo ? (
        <RecordGroup sport={sport} scheme={scheme} label="Training info" testID={`${testID}-training-info`}>
          {profile.category ? (
            <RecordRow icon={Target} label="Category" value={profile.category} testID={`${testID}-category`} />
          ) : null}
          {profile.daysPerWeek ? (
            <RecordRow
              icon={CalendarDays}
              label="Training days"
              value={`${profile.daysPerWeek} a week`}
              numericValue
              testID={`${testID}-training-days`}
            />
          ) : null}
          {profile.experience ? (
            <RecordRow
              icon={TrendingUp}
              label="Experience"
              value={profile.experience}
              numericValue
              testID={`${testID}-experience`}
            />
          ) : null}
          {profile.lastAssessment ? (
            <RecordRow
              icon={ClipboardCheck}
              label="Last assessment"
              value={profile.lastAssessment}
              numericValue
              testID={`${testID}-assessment`}
            />
          ) : null}
          {profile.email ? (
            <EmailRow email={profile.email} testID={`${testID}-email`} />
          ) : null}
        </RecordGroup>
      ) : null}

      <RecordGroup sport={sport} scheme={scheme} label="Learn" testID={`${testID}-learn`}>
        <RecordRow
          icon={FlaskConical}
          label="Training Science"
          supporting="Understand your program"
          onPress={onOpenTrainingScience ?? (() => {})}
          testID={`${testID}-training-science`}
        />
      </RecordGroup>

      {onOpenFeedback ? (
        <RecordGroup sport={sport} scheme={scheme} label="Feedback & support" testID={`${testID}-feedback`}>
          <RecordRow
            icon={Star}
            label="Rate AsraFit"
            supporting="Share a quick private rating"
            onPress={() => onOpenFeedback('rate')}
            testID={`${testID}-feedback-rate`}
          />
          <RecordRow
            icon={Bug}
            label="Report a bug"
            supporting="Flag something broken or off"
            onPress={() => onOpenFeedback('bug')}
            testID={`${testID}-feedback-bug`}
          />
          <RecordRow
            icon={Sparkles}
            label="Request a feature"
            supporting="Suggest an improvement"
            onPress={() => onOpenFeedback('feature')}
            testID={`${testID}-feedback-feature`}
          />
        </RecordGroup>
      ) : null}

      {onOpenSettings ? (
        <RecordGroup sport={sport} scheme={scheme} label="Settings" testID={`${testID}-settings`}>
          <RecordRow
            icon={Settings}
            label="App settings"
            onPress={onOpenSettings}
            testID={`${testID}-app-settings`}
          />
        </RecordGroup>
      ) : null}

      <Divider sport={sport} scheme={scheme} />
      <TextAction label="Sign out" onPress={onSignOut} testID={`${testID}-sign-out`} />
    </RecordShell>
  )
}
