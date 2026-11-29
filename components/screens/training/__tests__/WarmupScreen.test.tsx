import React from 'react'
import { StyleSheet } from 'react-native'
import { fireEvent, render } from '@testing-library/react-native'
import { TamaguiProvider } from 'tamagui'
import config from '../../../../tamagui.config'
import { sportTheme } from '../../../../lib/sportTokens'
import { WarmupScreen } from '../WarmupScreen'

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))
jest.mock('../../../../hooks/useReducedMotion', () => ({ useReducedMotion: () => true }))

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <TamaguiProvider config={config}>{children}</TamaguiProvider>
)

const STEPS = [
  {
    exerciseId: 'w1',
    name: 'Foam Roll Quads',
    sets: 1,
    reps: '60s',
    restSeconds: 0,
    warmupPhase: 'foam_roll',
    section: 'warmup' as const,
    orderIndex: 0,
  },
  {
    exerciseId: 'w2',
    name: 'World Greatest Stretch',
    sets: 2,
    reps: '5 each side',
    restSeconds: 0,
    warmupPhase: 'mobility',
    section: 'warmup' as const,
    orderIndex: 1,
  },
]

describe('WarmupScreen', () => {
  it.each(['chalkboard', 'whiteboard'] as const)(
    'paints on instrumentBackground with step list, Skip, and Start Workout on %s',
    (scheme) => {
      const onComplete = jest.fn()
      const onBack = jest.fn()
      const { getByTestId, getByText } = render(
        <WarmupScreen
          sport="basketball"
          scheme={scheme}
          steps={STEPS}
          minutes={8}
          onComplete={onComplete}
          onBack={onBack}
        />,
        { wrapper },
      )

      const theme = sportTheme('basketball', scheme)
      expect(StyleSheet.flatten(getByTestId('warmup-screen').props.style).backgroundColor).toBe(
        theme.instrumentBackground.hex,
      )
      expect(getByText('Warm-up')).toBeTruthy()
      expect(getByText('~8 min · 2 exercises')).toBeTruthy()
      expect(getByText('Foam Roll Quads')).toBeTruthy()
      expect(getByText('World Greatest Stretch')).toBeTruthy()
      expect(getByText('2 × 5 each side')).toBeTruthy()

      fireEvent.press(getByTestId('warmup-skip'))
      expect(onComplete).toHaveBeenLastCalledWith({ skipped: true, completedPhases: 0, totalPhases: 2 })

      fireEvent.press(getByTestId('warmup-complete'))
      expect(onComplete).toHaveBeenLastCalledWith({ skipped: false, completedPhases: 2, totalPhases: 2 })

      fireEvent.press(getByTestId('warmup-screen-back'))
      expect(onBack).toHaveBeenCalledTimes(1)
    },
  )
})
