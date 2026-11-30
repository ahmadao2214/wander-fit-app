# Workout: exit pauses, Today resumes

Regression for X → Exit losing the session. Exit now pauses the session: it stays in progress with its sets saved, Today shows Resume Workout, and paused time is excluded from workout duration.

## Sub-features

- `workout-exit-pause`: Exit (`execute-exit`, then `execute-pause-primary`, "Pause and exit") saves logged sets and exercise order and sets `pausedAt` while keeping the session `in_progress`.
- `workout-today-paused`: Today renders `TodayPausedScreen` (`today-paused`) with "In progress · Paused", workout name, progress/elapsed summary, next lift, session lift status list, `Resume Workout`, and `Discard workout` (`today-paused-discard`).
- `workout-discard-confirm`: Discard asks for confirmation (`today-paused-discard-confirm`; `Keep it` cancels), marking the session abandoned while keeping its record in Convex.
- `workout-resume-intact`: Opening a paused session calls `resumeSession`, adds the pause interval to `pausedSeconds`, clears `pausedAt`, and restores logged sets and exercise order.

## How to get to it (user POV)

Start a workout, log at least one set, tap **Exit** in the top bar, choose **Pause and exit**, verify Today shows the paused workout card, and tap **Resume Workout** (or **Discard workout** → **Discard**).

## Driving it with Maestro

Preconditions: `node scripts/verify/run.mjs doctor` passed, `EXPO_PUBLIC_CONVEX_URL_E2E` is set, and an onboarded persona has an unlocked, uncompleted, unpaused workout.

- Web: `node scripts/verify/run.mjs all workout-exit-resume` runs `.maestro/web/workout-exit-resume.yaml`, logging set 1, opening/closing the queue, pausing via Exit, verifying Today paused, resuming, and confirming set 1 remains logged. Screenshots: `01a-exercise-list`, `01-set-logged`, `02-exit-dialog`, `03-today-paused`, `04-resumed`.
- Native: `.maestro/native/workout-exit-resume.yaml` drives the same journey on an iOS simulator with a local build targeting `wander-fit-e2e` (without launching or signing in). Screenshots: `native-exit-paused-today`, `native-exit-resumed`.

## Gotchas

- Starting a different workout while one is paused is refused until the paused session is resumed or discarded from Today.
- Native flows leave a paused session behind; discard or complete it before running flows that expect `Start Workout`, and use an E2E persona only.
- Unit coverage lives in `convex/__tests__/pauseSession.test.ts`, `app/__tests__/workout-exit-pause.test.tsx`, `app/__tests__/today-card.test.tsx`, and `lib/__tests__/sessionTiming.test.ts`.
