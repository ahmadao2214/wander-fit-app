import { useEffect, useState } from 'react'
import { AccessibilityInfo, Platform } from 'react-native'

function initialReducedMotion(): boolean | null {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }
  return null
}

/**
 * The system's Reduce Motion setting (iOS, Android, and prefers-reduced-motion
 * on web through react-native-web).
 *
 * Reads matchMedia synchronously on web to prevent a first-paint flash. On
 * native, returns `null` until the first async answer arrives; callers should
 * treat `null` like `true` for anything that would start moving.
 */
export function useReducedMotion(): boolean | null {
  const [reduced, setReduced] = useState<boolean | null>(initialReducedMotion)

  useEffect(() => {
    let active = true
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (active) setReduced(value)
      })
      .catch(() => {
        // Unknown platform support: assume motion is fine.
        if (active) setReduced(false)
      })
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
      if (active) setReduced(value)
    })
    return () => {
      active = false
      subscription?.remove()
    }
  }, [])

  return reduced
}
