# Workout: start, log, edit, finish

The workout journey on the redesigned screens: Workout detail, redesigned Warm-up, Execute, the Set edit sheet, Lift info cues, and the Finish summary.

## Sub-features

- `workout-detail`: `WorkoutDetailScreen` (`workout-detail`) lists scaled lifts (`workout-detail-lift-<exerciseId>`), drag-to-reorder grips, the warm-up row (`workout-detail-warmup`), and `workout-detail-primary` (Start Workout / Resume Workout).
- `workout-warmup`: `WarmupScreen` (`warmup`) renders on the instrument ground with the warm-up step list, `Skip` (`warmup-skip`, label `Skip warm-up`), and `Start Workout` (`warmup-complete`).
- `workout-execute`: `ExecuteView` (`execute`) has a header of Exit (`execute-exit`) and the workout clock (`execute-clock`: active time as `m:ss`, `h:mm:ss` past an hour, tabular figures, read aloud as "Workout time 12 minutes"; it counts from the session's start, warm-up included, stands still while paused and leaves paused time out, so it matches the saved duration), and no Exercises action or position line. It shows the lift (`execute-title`, tappable to open `ExerciseDetailScreen` cues) with no "Set 2 of 4" line under it (the highlighted set row is the set in hand, read aloud as `Set 2, 6 reps, 135 lb, Current`), reps and load cards (a lift with no load reads "+ Add load" over "Bodyweight" or "Load"; the card opens Set edit, label `Add load, bodyweight`), set tracker rows (`execute-set-<n>`; each opens Set edit, the current one carries a pencil cue `execute-set-<n>-edit-cue`), a quiet "+ Add set" text action under them (`execute-add-set`, words colour, label `Add set <n>`; hidden at 4 extra sets), rest timer (`execute-rest`, `execute-skip-rest`), the exercise drawer from the right-edge tab only (`execute-queue-tab`, "2/5", label `Exercises, 2 of 5. Open list to reorder.`, hidden while a drawer or sheet is open), and `execute-primary` (Log Set / Next Exercise / Finish Workout).
- `workout-set-edit`: `SetEditScreen` (`execute-set-edit-sheet`) supports direct numeric weight input (`execute-set-edit-load-value`), reps stepper, inline RPE selector (`5`–`10`), the primary button (`execute-set-edit-primary`), `Un-log set`, and `Skip set`. On a logged set the button reads Save and corrects what was logged. Opened from the row of the set in hand, it reads Log Set and logs the set at the reps and load entered (RPE only if chosen) and starts the rest, so a set typed in is never left "Not logged" (playtest, 2026-11-30). From the load card ("+ Add load"), or on a later unlogged set, it reads Save and plans the set instead: no set is logged and no rest starts; the load card and that set's row show the new load, later unlogged sets planned at the same load take it too, and Log Set then logs the set at it.
- `workout-add-set`: "+ Add set" appends one open set at the last set's reps and load (logged or planned); it becomes the set in hand, so after every set is logged the primary button reads Log Set again. A logged extra set counts in the log, the finish summary, the saved session and the History review (a lift with 2 prescribed and 3 logged reads Done); it never changes the template or the progression. An added set left unlogged is dropped when the athlete leaves the lift (Next, a swipe, a drawer jump), finishes, or pauses, so it never makes a lift Partial or blocks the finish. At most 4 extra sets per lift.
- `workout-finish`: `FinishSummaryScreen` (`finish`) shows elapsed minutes, logged sets, exercise count matching logged checkmarks, top set, first-leg strip (`finish-strip`), and `Done` (`finish-primary`) which saves cleanly to Today without stale autosave errors.

## How to get to it (user POV)

From Today, tap **Start Workout** to start straight away, or tap the card's title row to open Workout detail and tap **Start Workout** there; complete or skip the warm-up, log or edit sets, optionally inspect lift info or reorder the queue, advance through the workout, and tap **Done** on the Finish summary.

## Driving it with Maestro

Preconditions: `node scripts/verify/run.mjs doctor` passed, `EXPO_PUBLIC_CONVEX_URL_E2E` is set, and the E2E deployment has current functions and generated templates (`node scripts/verify/run.mjs deploy`).

- `node scripts/verify/run.mjs all workout-log-finish` runs `.maestro/web/workout-log-finish.yaml` with an onboarded persona.
- It opens today's workout from the card's title row (`today-open-workout`), starts it on Workout detail, skips warm-up if shown, logs set 1, opens set 1 in Set edit, adjusts reps and saves, opens set 2 (the set in hand) and logs it from the sheet with one rep fewer, adds a set with "+ Add set", completes the remaining exercises via the pinned primary button, and taps Done on the Finish summary.
- Screenshots: `01-workout-detail`, `02-set-logged`, `03-set-edit`, `03b-set-added`, `04-finish-summary`, `05-back-on-today`.

## Gotchas

- Web gives a control's accessibility label precedence over its testID, so the warm-up Skip is matched as `id: "warmup-skip|Skip warm-up"`; by id alone the flow stalls at the warm-up.
- The flow taps the pinned primary button rather than the Next row because Next can sit below a 625px viewport on high-set exercises.
- Warmup-only placeholder entries must not count as workout progress when resuming before the first main set; partial main-set progress skips warm-up on resume.
- Unit coverage lives in `lib/__tests__/workoutExecution.test.ts`, `lib/__tests__/workoutScreens.test.ts`, `app/__tests__/workout-execution-hooks.test.tsx`, `app/__tests__/workout-execution-order.test.tsx`, `app/__tests__/workout-finish.test.tsx`, `app/__tests__/workout-detail-start.test.tsx`, `app/__tests__/workout-warmup-resume.test.tsx`, and `components/screens/training/__tests__/{WarmupScreen,WorkoutExecute}.test.tsx`.
