import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Platform, Pressable, TextInput, View as RNView } from 'react-native'
import { Text, View, XStack, YStack, type ColorTokens } from 'tamagui'
import { RADIUS_ROLES, SPACE } from '../../../lib/spaceScale'
import {
  ALL_SPORTS,
  resolveSportSlug,
  type Scheme,
  type Sport,
  type SportSlug,
} from '../../../lib/sportTokens'
import { TYPE_SCALE } from '../../../lib/typeScale'
import { SportIcon } from '../../sport-icon/SportIcon'
import {
  MUTED_OPACITY,
  Supporting,
  hexWithAlpha,
  systemRoles,
} from '../../system'
import { FirstRunShell } from './FirstRunShell'

/** Clean display names for all 27 seeded sports in `ALL_SPORTS`. */
export const SPORT_DISPLAY_NAMES: Readonly<Record<SportSlug, string>> = {
  basketball: 'Basketball',
  soccer: 'Soccer',
  'track-sprints-jumps': 'Track (Sprints/Jumps)',
  football: 'Football',
  baseball: 'Baseball',
  softball: 'Softball',
  volleyball: 'Volleyball',
  tennis: 'Tennis',
  badminton: 'Badminton',
  racquetball: 'Racquetball',
  lacrosse: 'Lacrosse',
  'field-hockey': 'Field Hockey',
  rugby: 'Rugby',
  'ultimate-frisbee': 'Ultimate Frisbee',
  cricket: 'Cricket',
  'ice-hockey': 'Ice Hockey',
  swimming: 'Swimming',
  diving: 'Diving',
  'track-distance': 'Track (Distance)',
  'cross-country': 'Cross Country',
  golf: 'Golf',
  wrestling: 'Wrestling',
  'martial-arts': 'Martial Arts',
  gymnastics: 'Gymnastics',
  cheerleading: 'Cheerleading',
  weightlifting: 'Weightlifting',
  'general-fitness': 'General Fitness',
}

export interface FirstRunSportScreenProps {
  sport: Sport | string
  scheme: Scheme
  onSelectSport: (sport: SportSlug) => void
  onContinue: () => void
  onBack?: () => void
  initialQuery?: string
  testID?: string
}

interface SportOptionRowProps {
  slug: SportSlug
  displayName: string
  selected: boolean
  isTabStop: boolean
  markerColor: ColorTokens
  wordsColor: ColorTokens
  mutedColor: ColorTokens
  boardSurfaceColor: ColorTokens
  onSelect: () => void
}

function SportOptionRow({
  slug,
  displayName,
  selected,
  isTabStop,
  markerColor,
  wordsColor,
  mutedColor,
  boardSurfaceColor,
  onSelect,
}: SportOptionRowProps) {
  const rowRef = useRef<unknown>(null)
  const borderColor: ColorTokens = selected ? markerColor : mutedColor
  const labelColor: ColorTokens = selected ? markerColor : wordsColor

  useEffect(() => {
    if (Platform.OS !== 'web') return
    const node = rowRef.current
    if (!(node instanceof HTMLElement)) return
    node.tabIndex = isTabStop ? 0 : -1
  }, [isTabStop])

  const webProps =
    Platform.OS === 'web'
      ? ({
          tabIndex: isTabStop ? 0 : -1,
          onKeyDown: (event: {
            key: string
            preventDefault: () => void
            currentTarget: unknown
          }) => {
            if (event.key === ' ') {
              event.preventDefault()
              onSelect()
              return
            }
            const isNext = event.key === 'ArrowDown' || event.key === 'ArrowRight'
            const isPrev = event.key === 'ArrowUp' || event.key === 'ArrowLeft'
            if (!isNext && !isPrev) return

            const current =
              event.currentTarget instanceof HTMLElement
                ? event.currentTarget
                : rowRef.current instanceof HTMLElement
                  ? rowRef.current
                  : null
            const group = current?.closest('[role="radiogroup"]')
            if (!current || !group) return

            const enabled = Array.from(
              group.querySelectorAll<HTMLElement>('[role="radio"]:not([aria-disabled="true"])'),
            )
            const index = enabled.indexOf(current)
            if (index === -1 || enabled.length === 0) return

            event.preventDefault()
            const target = enabled[(index + (isNext ? 1 : -1) + enabled.length) % enabled.length]
            target.focus()
            target.click()
          },
        } as Record<string, unknown>)
      : null

  return (
    <Pressable
      ref={rowRef as never}
      testID={`sport-row-${slug}`}
      role="radio"
      accessibilityRole="radio"
      accessibilityLabel={displayName}
      accessibilityState={{ selected }}
      aria-checked={selected}
      {...webProps}
      onPress={onSelect}
      style={({ pressed }) => ({
        minHeight: 48,
        paddingHorizontal: SPACE[3],
        paddingVertical: SPACE[2.5],
        borderRadius: RADIUS_ROLES.container,
        borderWidth: selected ? 2 : 1,
        borderColor: String(borderColor),
        backgroundColor: 'transparent',
        opacity: pressed ? 0.82 : 1,
        justifyContent: 'center',
        cursor: Platform.OS === 'web' ? 'pointer' : 'auto',
      })}
    >
      <XStack gap="$3" items="center" pointerEvents="none">
        <RNView
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          aria-hidden
          style={{ flexShrink: 0 }}
        >
          <SportIcon
            name={displayName}
            size={28}
            mode="still"
            bg={boardSurfaceColor}
            testID={`sport-icon-${slug}`}
          />
        </RNView>

        <Text
          testID={`sport-row-${slug}-label`}
          flex={1}
          shrink={1}
          fontFamily="$body"
          fontSize={TYPE_SCALE.body.size}
          lineHeight={TYPE_SCALE.body.lineHeight}
          fontWeight={selected ? '700' : '500'}
          color={labelColor}
        >
          {displayName}
        </Text>

        <YStack
          width={20}
          height={20}
          rounded={10}
          borderWidth={2}
          borderColor={borderColor}
          bg="transparent"
          items="center"
          justify="center"
          shrink={0}
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          aria-hidden
        >
          {selected ? (
            <View width={10} height={10} rounded={5} bg={markerColor} />
          ) : null}
        </YStack>
      </XStack>
    </Pressable>
  )
}

/**
 * First Run Step 1 of 5: sport selection across all 27 seeded sports with search.
 */
export function FirstRunSportScreen({
  sport,
  scheme,
  onSelectSport,
  onContinue,
  onBack,
  initialQuery = '',
  testID = 'first-run-sport-screen',
}: FirstRunSportScreenProps) {
  const selectedSlug = resolveSportSlug(sport)
  const roles = systemRoles(selectedSlug, scheme)
  const mutedColor = hexWithAlpha(roles.words, MUTED_OPACITY)
  const [query, setQuery] = useState(initialQuery)

  const filteredSports = useMemo(() => {
    const trimmed = query.trim().toLowerCase()
    if (!trimmed) return [...ALL_SPORTS]
    return ALL_SPORTS.filter((slug) => {
      const name = SPORT_DISPLAY_NAMES[slug].toLowerCase()
      return name.includes(trimmed) || slug.includes(trimmed)
    })
  }, [query])

  const tabStopSlug = useMemo(() => {
    return filteredSports.find((s) => s === selectedSlug) ?? filteredSports[0]
  }, [filteredSports, selectedSlug])

  return (
    <FirstRunShell
      sport={selectedSlug}
      scheme={scheme}
      step={1}
      boardVariant="stage1"
      title="What sport are you training for?"
      supporting="Your play and workouts adapt to your sport."
      primaryLabel="Continue"
      onPrimaryPress={onContinue}
      onBack={onBack}
      testID={testID}
    >
      <YStack gap="$3">
        <TextInput
          testID="sport-search-input"
          value={query}
          onChangeText={setQuery}
          placeholder="Search sports"
          placeholderTextColor={String(mutedColor)}
          accessibilityLabel="Search sports"
          aria-label="Search sports"
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          style={{
            minHeight: 48,
            paddingHorizontal: SPACE[3],
            paddingVertical: SPACE[2.5],
            borderRadius: RADIUS_ROLES.control,
            borderWidth: 1,
            borderColor: String(mutedColor),
            backgroundColor: 'transparent',
            color: String(roles.words),
            fontFamily: 'PlusJakartaSans',
            fontSize: TYPE_SCALE.body.size,
            lineHeight: TYPE_SCALE.body.lineHeight,
          }}
        />

        {filteredSports.length === 0 ? (
          <Supporting testID="sport-search-empty">
            No sports match that search.
          </Supporting>
        ) : (
          <YStack
            gap="$2"
            role="radiogroup"
            accessibilityLabel="Sports"
            testID="sport-radio-group"
          >
            {filteredSports.map((slug) => (
              <SportOptionRow
                key={slug}
                slug={slug}
                displayName={SPORT_DISPLAY_NAMES[slug]}
                selected={slug === selectedSlug}
                isTabStop={slug === tabStopSlug}
                markerColor={roles.marker}
                wordsColor={roles.words}
                mutedColor={mutedColor}
                boardSurfaceColor={roles.boardSurface}
                onSelect={() => onSelectSport(slug)}
              />
            ))}
          </YStack>
        )}
      </YStack>
    </FirstRunShell>
  )
}
