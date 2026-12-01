import { useCallback, useEffect, useRef, type MutableRefObject } from 'react'

/**
 * How long Exit waits for the pause before it gives up and keeps the athlete
 * on the workout. A pause that lands later is undone (see `pause`).
 */
export const PAUSE_TIMEOUT_MS = 8000

const TIMED_OUT = Symbol('pause timed out')

/** Without a `canResume`, the screen counts as always in front of the athlete. */
const alwaysLive = () => true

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
  canResume = alwaysLive,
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
  /**
   * Whether the athlete is on this screen right now: focused, and the app in
   * the foreground (not a hidden web tab). A pause is resumed only then;
   * otherwise `resumeIfPaused` is called again on the next focus or return.
   */
  canResume?: () => boolean
  /** How long a pause may take before it counts as failed. */
  timeoutMs?: number
}) {
  // Opening a paused session ends the pause. Not after this screen's own
  // Exit: that pause must stand until the athlete taps Resume.
  // A pause from outside while the athlete is on this screen (Today on
  // another device took the workout for one left open) ends the same way.
  // Each pause is told apart by its pausedAt, not by a flag: the session can
  // jump from one pause straight to another (a phone locked between them gets
  // only the latest state on unlock), and that second pause must be resumed
  // too. A resume that fails is forgotten, so the next call tries again.
  // Only while the athlete is on this screen: an Execute left open in a
  // hidden tab or on another device must not undo the athlete's Exit there.
  const resumedPausedAtRef = useRef<number | undefined>(undefined)
  const sessionId = session?._id
  const pausedAt = session?.pausedAt
  const sessionRef = useRef(session)
  sessionRef.current = session
  const canResumeRef = useRef(canResume)
  canResumeRef.current = canResume

  /** Resume the session if it reads paused and the athlete is here to resume it. */
  const resumeIfPaused = useCallback(() => {
    const current = sessionRef.current
    const paused = current?.pausedAt
    if (!current || paused === undefined) return
    if (endedRef.current || resumedPausedAtRef.current === paused) return
    if (!canResumeRef.current()) return
    resumedPausedAtRef.current = paused
    resumeSession({ sessionId: current._id }).catch((error) => {
      if (resumedPausedAtRef.current === paused) resumedPausedAtRef.current = undefined
      console.error('Failed to resume workout:', error)
    })
  }, [endedRef, resumeSession])

  useEffect(() => {
    resumeIfPaused()
  }, [sessionId, pausedAt, resumeIfPaused])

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

  return { pause, resumeIfPaused }
}
