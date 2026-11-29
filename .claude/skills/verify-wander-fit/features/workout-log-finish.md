# Workout: start, log, edit, finish

The workout journey on the redesigned screens (redesign slice 4): Workout detail, Execute, the Set edit sheet, and the finish summary.

## Behavior

- **Workout detail** (`workout-detail`) lists the session's lifts (`workout-detail-lift-<exerciseId>`) with their scaled prescription and load, the warm-up as one row (`workout-detail-warmup`), and one filled button (`workout-detail-primary`): Start Workout, or Resume Workout for a paused session. A locked phase shows a notice (`workout-detail-notice`) and no button. A lift opens into Exercise detail (`exercise-detail`), which starts the workout on that lift.
- **Execute** (`execute`) is an instrument screen: the lift (`execute-title`), the set in hand (`execute-set`, "Set 2 of 4"), reps and load, and one row per set (`execute-set-<n>`). The filled button (`execute-primary`) reads Log Set while a set is left. It logs the set at the prescribed reps and the planned load (the last load logged for this lift, or the prescribed one). Once every set is logged it reads Next Exercise, or Finish Workout on the last lift.
- **A logged set** reads Done on its row (`execute-set-<n>-done`). Logging a set starts the rest timer (`execute-rest`) unless it was the lift's last set; Skip (`execute-skip-rest`) ends it.
- **Set edit**: the load card, or a set's row (`execute-set-<n>-edit`), opens the sheet (`execute-set-edit-sheet`). Steppers change reps and load (`execute-set-edit-reps-increment`, `execute-set-edit-load-decrement`), the RPE row steps one harder per tap, and Save (`execute-set-edit-primary`) writes the set as logged. There is no Skip Set, and a logged set cannot be unlogged.
- **Moving on**: the Next row (`execute-next`) moves to the next lift without logging what is left; on the last lift it reads "Finish workout". Queue (`execute-queue`) opens the queue drawer (`execute-queue-drawer`), where a tap jumps to a lift (`execute-queue-item-<exerciseId>`).
- **Finish**: past the last lift the finish summary shows (`finish`): minutes, sets, the top set, the first-leg strip (`finish-strip`), and what was logged. Done (`finish-primary`) completes the session and advances the program, then goes to Today. If the block's time is up, a dialog offers the check-in (`finish-prompt-primary`) or later (`finish-prompt-keep-going`).
- **Exit** pauses; see [workout exit and resume](./workout-exit-resume.md).

## Web flow

`node scripts/verify/run.mjs all workout-log-finish` runs `.maestro/web/workout-log-finish.yaml` with an onboarded persona. It opens today's workout, starts it, skips the warm-up if there is one, logs set 1, opens set 1 in the Set edit sheet, adds a rep and saves, checks that no second set was logged, then taps the filled button until the finish summary shows, and taps Done. Screenshots: `01-workout-detail`, `02-set-logged`, `03-set-edit`, `04-finish-summary`, `05-back-on-today`.

The loop taps the filled button because it is pinned under the scroll. The Next row can sit below the 625px viewport on a lift with many sets, where a tap fails with `move target out of bounds`.

## Acceptance status

Not run. The flow was written with the screens in redesign slice 4, under a no-simulator, no-dev-server rule, so neither the web flow nor a native run has passed yet. The first run should check three things the unit tests cannot: that web reports `execute-set-1-edit` by its label, that the settle wait copes with the rest timer ticking once a second, and that Today shows no Resume after Done. Its evidence upload step is in `.github/workflows/checks.yml`.

## Unit coverage

- `lib/__tests__/workoutExecution.test.ts`, `lib/__tests__/restTimer.test.ts`: the session start, the set log, the queue order, the save payload, the rest reading.
- `lib/__tests__/workoutScreens.test.ts`: the screen data built from a session, including a set with no weight, a one-set lift and a partly logged finish.
- `app/__tests__/workout-execution-hooks.test.tsx`: the clock, queue, set log and autosave, warm-up, pause and resume, and rest timer hooks.
- `app/__tests__/workout-execution-order.test.tsx`: logging, editing, the queue and the rest timer through the Execute route.
- `app/__tests__/workout-finish.test.tsx`: the finish summary, Done, the check-in prompt.
- `app/__tests__/workout-detail-start.test.tsx`: start, resume, Exercise detail, the completed review, a locked phase.
- `components/screens/training/__tests__/WorkoutExecute.test.tsx`: the eight screens with the approved sample and the worst-case fixtures.
