# Native workout reorder

Regression for drag-to-reorder on Workout detail and the Execute queue drawer (including the RN 0.88 `InteractionManager` patch for `react-native-draggable-flatlist` 4.0.3) and preserving reordered sets across pause/resume.

## Sub-features

- `workout-detail-drag-reorder`: unlocked, uncompleted `WorkoutDetailScreen` rows expose grip handles wired through `ReorderableList` (`DraggableFlatList` on native, pointer/HTML5 drag on web) and persist the reordered exercise order when starting the workout.
- `workout-queue-drag-reorder`: `ExecuteQueueScreen` upcoming lifts expose grip handles wired to `queue.reorder` and persist across pause and resume.
- `workout-reorder-resume-integrity`: logging set 1 on the reordered first exercise, pausing via Exit, restarting the app, and resuming keeps set 1 logged on that exercise and leaves the second exercise clean.

## How to get to it (user POV)

Open an unlocked, uncompleted workout on Workout detail, drag a lift's grip handle to reorder it, start the workout, log set 1, optionally reorder upcoming lifts in the Exercises drawer (the right-edge tab `execute-queue-tab`, the only way in), pause and restart, then resume from Today and confirm the order and logged set persisted.

## Driving it with Maestro

Preconditions: dedicated iOS simulator with a local build targeting `https://modest-kudu-493.convex.cloud`, authenticated as an onboarded E2E athlete on Workout detail with at least two main exercises already dragged into a new order (`FIRST_EXERCISE` and `SECOND_EXERCISE`).

- Because Maestro's swipe does not hold a grip long enough for the 150 ms long-press drag, perform the drag first with `agent-device` (`gesture pan`), then run `.maestro/native/workout-reorder.yaml` with `FIRST_EXERCISE` and `SECOND_EXERCISE` set to regexes for the first two rows.
- The flow checks the reordered rows (`native-workout-reordered`), starts the workout, skips warm-up (`warmup-skip`) if present, logs set 1 (`execute-primary` -> `execute-set-1-done`), checks the second exercise is clean (`native-reorder-second-clean`), exits via pause (`execute-exit` -> `execute-pause-primary` -> `today-paused`), restarts the app, taps `Resume Workout`, and verifies set 1 stayed on `FIRST_EXERCISE` (`native-reorder-resumed`).

## Gotchas

- `ReorderableList` (`components/screens/training/ReorderableList.tsx`) uses `react-native-draggable-flatlist` + `GestureHandlerRootView` on native and pointer/HTML5 drag on web.
- This flow creates and mutates a workout session; use an E2E persona only, never the durable review account.
