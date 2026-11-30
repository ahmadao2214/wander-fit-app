# Workout: start, log, edit, finish

The workout journey on the redesigned screens: Workout detail, redesigned Warm-up, Execute, the Set edit sheet, Lift info cues, and the Finish summary.

## Sub-features

- `workout-detail`: `WorkoutDetailScreen` (`workout-detail`) lists scaled lifts (`workout-detail-lift-<exerciseId>`), drag-to-reorder grips, the warm-up row (`workout-detail-warmup`), and `workout-detail-primary` (Start Workout / Resume Workout).
- `workout-warmup`: `WarmupScreen` (`warmup`) renders on the instrument ground with the warm-up step list, `Skip` (`warmup-skip`), and `Start Workout` (`warmup-complete`).
- `workout-execute`: `ExecuteView` (`execute`) shows the lift (`execute-title`, tappable to open `ExerciseDetailScreen` cues), set indicator (`execute-set`), reps and load cards, set tracker rows (`execute-set-<n>`), rest timer (`execute-rest`, `execute-skip-rest`), queue drawer (`execute-queue`), and `execute-primary` (Log Set / Next Exercise / Finish Workout).
- `workout-set-edit`: `SetEditScreen` (`execute-set-edit-sheet`) supports direct numeric weight input (`execute-set-edit-load-value`), reps stepper, inline RPE selector (`5`–`10`), `Save` (`execute-set-edit-primary`), `Un-log set`, and `Skip set`.
- `workout-finish`: `FinishSummaryScreen` (`finish`) shows elapsed minutes, logged sets, exercise count matching logged checkmarks, top set, first-leg strip (`finish-strip`), and `Done` (`finish-primary`) which saves cleanly to Today without stale autosave errors.

## How to get to it (user POV)

From Today, tap **Start Workout** (or open a workout card), tap **Start Workout** on Workout detail, complete or skip the warm-up, log or edit sets, optionally inspect lift info or reorder the queue, advance through the workout, and tap **Done** on the Finish summary.

## Driving it with Maestro

Preconditions: `node scripts/verify/run.mjs doctor` passed, `EXPO_PUBLIC_CONVEX_URL_E2E` is set, and the E2E deployment has current functions and generated templates (`node scripts/verify/run.mjs deploy`).

- `node scripts/verify/run.mjs all workout-log-finish` runs `.maestro/web/workout-log-finish.yaml` with an onboarded persona.
- It opens today's workout, starts it, skips warm-up if shown, logs set 1, opens set 1 in Set edit, adjusts reps and saves, completes the remaining exercises via the pinned primary button, and taps Done on the Finish summary.
- Screenshots: `01-workout-detail`, `02-set-logged`, `03-set-edit`, `04-finish-summary`, `05-back-on-today`.

## Gotchas

- The flow taps the pinned primary button rather than the Next row because Next can sit below a 625px viewport on high-set exercises.
- Warmup-only placeholder entries must not count as workout progress when resuming before the first main set; partial main-set progress skips warm-up on resume.
- Unit coverage lives in `lib/__tests__/workoutExecution.test.ts`, `lib/__tests__/workoutScreens.test.ts`, `app/__tests__/workout-execution-hooks.test.tsx`, `app/__tests__/workout-execution-order.test.tsx`, `app/__tests__/workout-finish.test.tsx`, `app/__tests__/workout-detail-start.test.tsx`, `app/__tests__/workout-warmup-resume.test.tsx`, and `components/screens/training/__tests__/{WarmupScreen,WorkoutExecute}.test.tsx`.
