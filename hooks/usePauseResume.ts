import { useCallback, useEffect, useRef, type MutableRefObject } from 'react'

/**
 * Pause and resume. Exit pauses the session: the logged sets are saved and
 * Today offers Resume. Opening a paused session ends the pause, so its clock
 * runs again.
 */
export function usePauseResume<TSessionId, TProgress>({
  session,
  endedRef,
  cancelPendingSave,
  pauseSession,
  resumeSession,
}: {
  /** The loaded session, or undefined while it loads. */
  session: { _id: TSessionId; pausedAt?: number } | null | undefined
  /** Set here when the athlete exits, so no autosave and no resume follow. */
  endedRef: MutableRefObject<boolean>
  cancelPendingSave: () => void
  pauseSession: (progress: TProgress) => Promise<unknown>
  resumeSession: (args: { sessionId: TSessionId }) => Promise<unknown>
}) {
  // Opening a paused session ends the pause. Not after this screen's own
  // Exit: that pause must stand until the athlete taps Resume.
  const resumeRequestedRef = useRef(false)
  const sessionId = session?._id
  const pausedAt = session?.pausedAt
  useEffect(() => {
    if (!sessionId || pausedAt === undefined || resumeRequestedRef.current) return
    if (endedRef.current) return
    resumeRequestedRef.current = true
    resumeSession({ sessionId }).catch((error) => {
      console.error('Failed to resume workout:', error)
    })
  }, [sessionId, pausedAt, resumeSession, endedRef])

  /**
   * Pause with the given progress. Resolves when the pause is saved or has
   * failed; either way the athlete leaves, so the caller navigates after it.
   */
  const pause = useCallback(
    async (progress: TProgress): Promise<boolean> => {
      endedRef.current = true
      cancelPendingSave()
      try {
        await pauseSession(progress)
        return true
      } catch (error) {
        console.error('Failed to pause workout:', error)
        return false
      }
    },
    [endedRef, cancelPendingSave, pauseSession],
  )

  return { pause }
}
