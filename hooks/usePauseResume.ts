import { useCallback, useEffect, useRef, type MutableRefObject } from 'react'

/**
 * How long Exit waits for the pause before it gives up and keeps the athlete
 * on the workout. A pause that lands later is undone (see `pause`).
 */
export const PAUSE_TIMEOUT_MS = 8000

const TIMED_OUT = Symbol('pause timed out')

/**
 * Pause and resume. Exit pauses the session: the logged sets are saved and
 * Today offers Resume. Opening a paused session ends the pause, so its clock
 * runs again.
 */
export function usePauseResume<TSessionId, TProgress>({
  session,
  endedRef,
  cancelPendingSave,
  scheduleSave,
  pauseSession,
  resumeSession,
  timeoutMs = PAUSE_TIMEOUT_MS,
}: {
  /** The loaded session, or undefined while it loads. */
  session: { _id: TSessionId; pausedAt?: number } | null | undefined
  /** Set here when the athlete exits, so no autosave and no resume follow. */
  endedRef: MutableRefObject<boolean>
  cancelPendingSave: () => void
  /**
   * Arms the debounced autosave again. A failed pause cancelled the pending
   * one, and without this the sets of its window would live only in memory
   * until the athlete logs another.
   */
  scheduleSave: () => void
  pauseSession: (progress: TProgress) => Promise<unknown>
  resumeSession: (args: { sessionId: TSessionId }) => Promise<unknown>
  /** How long a pause may take before it counts as failed. */
  timeoutMs?: number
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

  // The latest save scheduler and session id, for a pause that lands late.
  const scheduleSaveRef = useRef(scheduleSave)
  scheduleSaveRef.current = scheduleSave
  const sessionIdRef = useRef(sessionId)
  sessionIdRef.current = sessionId
  // A late pause landed while a later Exit's pause was still in flight. If
  // that one pauses, it owns the session; if it fails, the athlete stays and
  // the late pause must be undone (see `pause`).
  const latePauseLandedRef = useRef(false)

  const resumeAfterLatePause = useCallback(() => {
    const id = sessionIdRef.current
    if (!id) return
    resumeSession({ sessionId: id }).catch((error) => {
      console.error('Failed to resume after a late pause:', error)
    })
  }, [resumeSession])

  /**
   * Pause with the given progress. Resolves true when the pause is saved.
   * On failure it resolves false and the autosave is armed again, so the
   * caller keeps the athlete on the workout with nothing left unsaved.
   *
   * A pause that hasn't settled within `timeoutMs` counts as failed the
   * same way. If it lands after that, the server holds a pause the athlete
   * never got (they stayed on the workout): it is resumed straight away, so
   * the paused stretch is left out of the clock as on any resume, and the
   * save is armed again so the late pause's older sets don't stand.
   * `updateProgress` accepts a paused session, and `completeSession` clears
   * a pause, so even a resume that fails leaves nothing stuck: Finish still
   * completes it, and a later Exit pauses it again (the first pausedAt is
   * kept). A late pause that lands while a later Exit is in flight waits
   * for that Exit: kept if it pauses, resumed if it fails too.
   */
  const pause = useCallback(
    async (progress: TProgress): Promise<boolean> => {
      endedRef.current = true
      cancelPendingSave()
      let timer: ReturnType<typeof setTimeout> | undefined
      const timeout = new Promise<typeof TIMED_OUT>((resolve) => {
        timer = setTimeout(() => resolve(TIMED_OUT), timeoutMs)
      })
      const request = pauseSession(progress)
      try {
        const outcome = await Promise.race([request, timeout])
        if (outcome !== TIMED_OUT) {
          // This pause owns the session, whatever an earlier one did
          latePauseLandedRef.current = false
          return true
        }
        console.warn(`Pause didn't settle within ${timeoutMs} ms`)
        request.then(
          () => {
            // A later Exit is pausing: it decides (see the failure path below)
            if (endedRef.current) {
              latePauseLandedRef.current = true
              return
            }
            resumeAfterLatePause()
            scheduleSaveRef.current()
          },
          () => {}
        )
      } catch (error) {
        console.warn('Failed to pause workout:', error)
      } finally {
        if (timer) clearTimeout(timer)
      }
      endedRef.current = false
      // An earlier late pause landed while this one was in flight: the
      // athlete is still here, so the session mustn't stay paused
      if (latePauseLandedRef.current) {
        latePauseLandedRef.current = false
        resumeAfterLatePause()
      }
      scheduleSaveRef.current()
      return false
    },
    [endedRef, cancelPendingSave, pauseSession, timeoutMs, resumeAfterLatePause]
  )

  return { pause }
}
