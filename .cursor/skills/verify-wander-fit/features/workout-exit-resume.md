# Workout: exit pauses, Today resumes

Regression for X → Exit losing the session. Before this fix, Exit marked the session abandoned, so Today offered a fresh Start and the logged sets were gone, although the dialog said "You can resume this workout later." Exit now pauses the session: it stays in progress with its sets saved, Today shows Resume Workout, and the time spent paused is left out of the timer and the workout's duration.

## Behavior

- **Exit** (`execute-exit`, then `execute-pause-primary`, "Pause and exit") saves the logged sets and the exercise order and sets `pausedAt`. The session stays `in_progress`.
- **Today** shows any paused session first, whichever day it is from. For today's workout the card keeps its normal title. For a workout from another day the label reads "Paused workout" and the card shows that workout's name. A line under the title (`today-paused`) says when it was paused ("Paused yesterday · your sets are saved"). The buttons are Resume Workout and Discard (`today-discard`).
- **Discard** asks first (`today-discard-confirm`). It marks the session abandoned; the record and its sets stay in the database, but it can't be resumed.
- **Starting another workout** while one is paused is refused with "You have a paused workout. Resume it or discard it from Today before starting another." The same workout's button (`workout-detail-primary`) reads Resume Workout.
- **Opening** a paused session calls `resumeSession`, which adds the pause to `pausedSeconds` and clears `pausedAt`.
- **Exercise queue**: Queue in the Execute header (`execute-queue`, read as "Open exercise queue") opens the queue drawer (`execute-queue-drawer`); its close button is `execute-queue-close` ("Close queue"). A tap on a lift jumps to it. There is no Previous button: going back to a lift is a jump from the queue.

## Preconditions and driving

- Same setup as [workout reorder](./workout-reorder.md): the iPhone 17 simulator, a local build, the E2E Convex project, and an onboarded athlete on Today whose workout is unlocked, not completed, and not paused.
- Run `.maestro/native/workout-exit-resume.yaml` with the project test runner. It does not launch or sign in. It starts the workout, opens and closes the exercise queue, logs set 1 with Log Set, exits, checks Today shows the paused session with no Start, resumes, and checks set 1 still reads Done on the same exercise.
- Screenshots: `native-exit-paused-today`, `native-exit-resumed`.
- The flow leaves a paused session behind. Discard it on Today, or complete it, before running flows that expect Start Workout. Use an E2E persona only, never the durable review account.

## Web flow

`node scripts/verify/run.mjs all workout-exit-resume` runs `.maestro/web/workout-exit-resume.yaml` with an onboarded persona: it starts today's workout, opens and closes the exercise queue, logs set 1 with Log Set, exits, checks Today shows the paused session with Resume and no Start, resumes, and checks the logged set is still there (`execute-set-1-done`). If Resume opens the next exercise because a one-set exercise was finished, it jumps back from the queue. Web differences: a button reports its accessibility label as its id, so the flow matches `execute-exit|Exit workout`, `execute-queue|Open exercise queue`, `execute-primary|Log Set` and `execute-pause-primary|Pause and exit`. Screenshots: `01a-exercise-list`, `01-set-logged`, `02-exit-dialog`, `03-today-paused`, `04-resumed`.

## Acceptance status

The web flow passed locally on 2026-11-14 against wander-fit-e2e (230 s), on the old screens. Redesign slice 4 moved both flows onto the new screens' testIDs on 2026-11-29; neither has run since. The native flow is a regression asset.

## Unit coverage

- `convex/__tests__/pauseSession.test.ts`: exit → resume keeps the logged sets (the regression), paused time is left out of the duration, a different workout can't start over a paused one, and Discard keeps the record.
- `app/__tests__/workout-exit-pause.test.tsx`: Exit calls `pauseSession` with the logged sets, never `abandonSession`.
- `app/__tests__/today-card.test.tsx`: Resume for today's and an earlier day's paused workout, and Discard only after confirming.
- `lib/__tests__/sessionTiming.test.ts`: the clock and the "Paused …" label.
