# Workout: exit pauses, Today resumes

Regression for X → Exit losing the session. Exit now pauses the session: it stays in progress with its sets saved, Today shows Resume Workout, and paused time is excluded from workout duration.

## Sub-features

- `workout-exit-pause`: Exit (`execute-exit`, then `execute-pause-primary`, "Pause and exit") saves logged sets and exercise order and sets `pausedAt` while keeping the session `in_progress`. A pause that fails, or hasn't settled in 8 seconds, keeps the athlete on the workout with a "Couldn't pause" alert and arms the autosave again, so the sets of the last debounce window still save. A pause that lands after the 8 seconds is resumed at once (the athlete stayed), and the save is armed again so its older sets don't stand; if it lands while a second Exit is in flight, it stands only if that Exit pauses, and is resumed if that Exit fails too. On the web the "Couldn't pause" message is the browser's alert.
- `workout-today-paused`: Today renders `TodayPausedScreen` (`today-paused`), the Today scoreboard for a session under way: `PAUSED` (`today-paused-status`) with the active-time clock standing still (`today-paused-clock`) once the athlete paused it, or `LIVE` with it ticking for a session left running; the workout name, `Exercise 3/5` (`today-paused-exercise`), the next lift on the ticker (`today-paused-next`), `Resume Workout`, and `Discard workout` (`today-paused-discard`). No lift list, no progress bars.
- `workout-discard-confirm`: Discard asks for confirmation (`today-paused-discard-confirm`; `Keep it` cancels), marking the session abandoned while keeping its record in Convex.
- `workout-resume-intact`: Opening a paused session calls `resumeSession`, adds the pause interval to `pausedSeconds`, clears `pausedAt`, and restores logged sets and exercise order.
- `workout-warmup-stays-done`: Skipping or finishing the warm-up saves the session at once with the warm-up records completed and skipped; a session opened again (Resume, a refocus, or the app reopened) skips the warm-up when those records are done or a lift has a logged set. A Back from the warm-up before finishing it saves the records open, so the warm-up shows again.
- `workout-no-swipe-back`: The workout stack's `execute` screen has the iOS swipe-back gesture off (`gestureEnabled: false`), so a right swipe from the left edge is the lift swipe (previous lift) and never pops the workout without pausing it. Leaving is Exit (pauses) or the warm-up's Back.
- `workout-resume-saves`: After Resume, sets logged are saved, Next moves through every lift, Finish completes the session, and a second Exit pauses again. The router hands back the Execute screen the pause left mounted, so the route starts a fresh visit (state reloaded from the saved session) whenever it regains focus after the athlete left it.

## How to get to it (user POV)

Start a workout, log at least one set, tap **Exit** in the top bar, choose **Pause and exit**, verify Today's scoreboard reads PAUSED, and tap **Resume Workout** (or **Discard workout** → **Discard**).

## Driving it with Maestro

Preconditions: `node scripts/verify/run.mjs doctor` passed, `EXPO_PUBLIC_CONVEX_URL_E2E` is set, and an onboarded persona has an unlocked, uncompleted, unpaused workout.

- Web: `node scripts/verify/run.mjs all workout-exit-resume` runs `.maestro/web/workout-exit-resume.yaml` (the journey is `.maestro/journeys/workout-exit-resume.yaml`): Start Workout on Today, skip the warm-up if shown, pause via Exit before logging and resume (the warm-up must not come back), open/close the exercise drawer from the right-edge tab (`execute-queue-tab`, the only way in; the header has Exit and the workout clock), log set 1, pause via Exit, verify Today paused, resume, and confirm set 1 remains logged. Then, when the lift has a second set, it logs set 2, pauses and resumes again, and confirms set 2 is still logged (the regression for sets lost after Resume). Screenshots: `00-resumed-past-warmup`, `01a-exercise-list`, `01-set-logged`, `02-exit-dialog`, `03-today-paused`, `04-resumed`, `05-resumed-again`.
- Native: `.maestro/native/workout-exit-resume.yaml` drives the same journey on an iOS simulator with a local build targeting `wander-fit-e2e` (without launching or signing in), plus a right swipe from the left edge on the first lift that must leave Execute in place (the swipe-back regression), and the edge tab. Screenshots: `native-exit-paused-today`, `native-exit-resumed`.

## Gotchas

- Starting a different workout while one is paused is refused until the paused session is resumed or discarded from Today.
- Native flows leave a paused session behind; discard or complete it before running flows that expect `Start Workout`, and use an E2E persona only.
- Web gives a control's accessibility label precedence over its testID, so the warm-up Skip is matched as `id: "warmup-skip|Skip warm-up"`; by id alone the flow stalls at the warm-up.
- Unit coverage lives in `convex/__tests__/pauseSession.test.ts`, `app/__tests__/workout-exit-pause.test.tsx`, `app/__tests__/workout-resume-after-exit.test.tsx` (Back → Resume on one mounted screen, from Today and from Workout detail; a finished or skipped warm-up stays done across Exit, Resume and a remount), `app/__tests__/workout-layout.test.tsx` (no swipe back on Execute), `lib/__tests__/workoutExecution.test.ts` (warm-up done read and written), `app/__tests__/today-card.test.tsx`, and `lib/__tests__/sessionTiming.test.ts`.
