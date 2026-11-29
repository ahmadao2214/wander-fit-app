# Workout: no auto-advance after the last set

Regression for the self-starting move to the next exercise. Before PR #106, finishing an exercise's last set started a 1.5-second timer and the screen jumped to the next exercise on its own. Now the athlete stays on the finished exercise until they tap Next.

## Preconditions and driving

- Same setup as [workout reorder](./workout-reorder.md): dedicated iOS simulator, local build, the E2E Convex project, an onboarded athlete on Today whose workout is unlocked and not completed.
- Run `.maestro/native/workout-no-auto-advance.yaml` with the project test runner. It does not launch or sign in.
- The flow taps Start Workout, then Start Workout on the detail (`workout-detail-primary`), and Skip warmup (`warmup-skip`) if a warmup shows. It copies the exercise name (`execute-title`) and taps Log Set (`execute-primary`) once per set, up to six, while the button still reads Log Set. After waiting 3 seconds, it checks that the same name is still on screen, then taps the Next row (`execute-next`) and checks that the name changed.
- Screenshots: `native-no-auto-advance-held`, `native-no-auto-advance-next`.
- The flow starts a workout session and logs sets. Use the E2E account only, never the durable review account.

## Acceptance status

The flow file is a regression asset, moved onto the redesigned screens' testIDs on 2026-11-29 (redesign slice 4) and not run since. A simulator run is still pending: the Mac is waiting on its external-disk migration, and simulator work is paused until that's done.
