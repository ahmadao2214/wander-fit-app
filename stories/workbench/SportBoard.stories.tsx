import React from 'react'
import { ScrollView } from 'react-native'
import type { Meta, StoryObj } from '@storybook/react-native-web-vite'
import { Text, View, XStack, YStack } from 'tamagui'
import { expect, within } from 'storybook/test'
import { SportBoard } from '../../components/board/SportBoard'
import { BOARD_VARIANTS, PILOT_SPORTS, boardSpecFor, type BoardVariant } from '../../lib/sportBoards'
import { sportTheme } from '../../lib/sportTokens'
import { figmaDesign } from './frame/design'
import { SPORT_NAMES } from './frame/sports'
import { useFrame, type FrameColor } from './frame/StoryFrame'

function PilotContactSheet() {
  const { scheme, palette } = useFrame()

  return (
    <ScrollView
      testID="pilot-contact-sheet"
      contentContainerStyle={{ padding: 14, paddingTop: 68, paddingBottom: 42, gap: 12 }}
    >
      <YStack gap="$1">
        <Text
          fontFamily="$display"
          fontSize={28}
          lineHeight={34}
          fontWeight="700"
          color={palette.text}
        >
          5-SPORT PILOT BOARDS
        </Text>
        <Text fontSize={13} color={palette.text} opacity={0.72}>
          {scheme === 'chalkboard' ? 'Chalkboard' : 'Whiteboard'} · Gate 2 grammar check
        </Text>
      </YStack>

      <YStack gap="$3">
        {PILOT_SPORTS.map((slug) => {
          const spec = boardSpecFor(slug)
          const t = sportTheme(slug, scheme)
          return (
            <YStack
              key={slug}
              testID={`pilot-card-${slug}`}
              gap="$2"
              p="$2.5"
              rounded="$3"
              bg={t.boardSurface.hex as FrameColor}
              borderWidth={1}
              borderColor={palette.text}
            >
              <XStack items="center" justify="space-between">
                <Text fontSize={14} fontWeight="700" color={palette.text}>
                  {SPORT_NAMES[slug]}
                </Text>
                <Text fontSize={12} fontWeight="600" color={t.marker.hex as FrameColor}>
                  {spec.surface} · {spec.finish}
                </Text>
              </XStack>
              <View rounded="$2" overflow="hidden">
                <SportBoard
                  sport={slug}
                  scheme={scheme}
                  variant="program"
                  testID={`pilot-board-${slug}`}
                />
              </View>
            </YStack>
          )
        })}
      </YStack>
    </ScrollView>
  )
}

function ActiveSportProgram() {
  const { sport, scheme, sportName, palette } = useFrame()
  const t = sportTheme(sport, scheme)

  return (
    <YStack flex={1} bg={t.boardSurface.hex as FrameColor} px="$4" pt={68} pb={38} gap="$3">
      <YStack gap="$1">
        <Text
          fontFamily="$display"
          fontSize={28}
          lineHeight={34}
          fontWeight="700"
          color={palette.text}
        >
          {sportName.toUpperCase()}
        </Text>
        <Text fontSize={13} color={palette.text} opacity={0.72}>
          Program board · {scheme}
        </Text>
      </YStack>
      <View rounded="$3" overflow="hidden">
        <SportBoard sport={sport} scheme={scheme} variant="program" testID="active-program-board" />
      </View>
      <View rounded="$2" overflow="hidden">
        <SportBoard sport={sport} scheme={scheme} variant="finishStrip" testID="active-finish-strip" />
      </View>
    </YStack>
  )
}

function ActiveSportAllVariants() {
  const { sport, scheme, sportName, palette } = useFrame()

  return (
    <ScrollView
      testID="all-variants-list"
      contentContainerStyle={{ padding: 14, paddingTop: 68, paddingBottom: 42, gap: 12 }}
    >
      <Text
        fontFamily="$display"
        fontSize={28}
        lineHeight={34}
        fontWeight="700"
        color={palette.text}
      >
        {sportName.toUpperCase()} · 9 VARIANTS
      </Text>
      {BOARD_VARIANTS.map((variant: BoardVariant) => (
        <YStack key={variant} gap="$1.5">
          <Text fontSize={12} fontWeight="600" color={palette.text} opacity={0.72}>
            {variant}
          </Text>
          <View rounded="$2" overflow="hidden">
            <SportBoard
              sport={sport}
              scheme={scheme}
              variant={variant}
              testID={`variant-board-${variant}`}
            />
          </View>
        </YStack>
      ))}
    </ScrollView>
  )
}

const meta = {
  title: 'Workbench/SportBoard',
  component: ActiveSportProgram,
  parameters: figmaDesign('43-1369'),
} satisfies Meta<typeof ActiveSportProgram>

export default meta

export const ProgramAndStrip: StoryObj<typeof meta> = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByTestId('active-program-board')).toBeVisible()
    await expect(canvas.getByTestId('active-finish-strip')).toBeVisible()
  },
}

export const PilotContactSheetStory: StoryObj<typeof meta> = {
  name: 'Pilot Contact Sheet (5 Sports)',
  render: () => <PilotContactSheet />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByTestId('pilot-contact-sheet')).toBeVisible()
    for (const slug of PILOT_SPORTS) {
      await expect(canvas.getByTestId(`pilot-board-${slug}`)).toBeVisible()
    }
  },
}

export const AllNineVariants: StoryObj<typeof meta> = {
  name: 'All 9 Variants',
  render: () => <ActiveSportAllVariants />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByTestId('all-variants-list')).toBeVisible()
    for (const variant of BOARD_VARIANTS) {
      await expect(canvas.getByTestId(`variant-board-${variant}`)).toBeVisible()
    }
  },
}
