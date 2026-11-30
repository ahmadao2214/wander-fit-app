# Reassessment: the end-of-block check-in

When a block's time runs out, `advanceToNextDay` sets `reassessmentPendingForPhase` and the athlete gets a check-in before the next block. The check-in tells the truth about the block (design audit F04): a block that ended is not the same as a block that was finished, and the athlete chooses what comes next.

## Sub-features

- `reassessment-entry`: Today shows "Your Build block is over" (the phase as a word: Build, Train or Sharpen) with a **Check in** button while a check-in is pending; Today, Workout detail, and Execute all link to `/(reassessment)/celebration`.
- `reassessment-check-in`: Step 1 (`/(reassessment)/celebration`, `CheckInScreen`, `check-in`) asks "How did Build feel?" with required effort (`check-in-effort-*`) and energy (`check-in-energy-*`) choices and optional notes.
- `reassessment-maxes`: Step 2 (`/(reassessment)/maxes`, `ReassessmentMaxesScreen`, `reassessment-maxes`) shows the three core lifts ("No max yet" when empty); **Continue** saves only changed lifts via `setMultipleMaxes`, **Skip, keep current maxes** saves nothing.
- `reassessment-results`: Step 3 (`/(reassessment)/results`, `ReassessmentScreen`, `reassessment`) states the truthful outcome ("Build complete" only if all planned sessions were completed; otherwise "Your Build block is over"), offers **Move on to Train** (`reassessment-next-move-on`) or **Repeat Build** (`reassessment-next-repeat`), saves via `completeReassessment`, draws the chosen leg on `<SportBoard variant="nextLeg" />`, and offers **Go to Today** (`reassessment-done`).

## How to get to it (user POV)

When a training block ends, tap **Check in** from the banner on Today (or from the end-of-block finish prompt), answer effort and energy, update or skip 1RM maxes, then confirm **Move on** or **Repeat** and tap **Go to Today**.

## Driving it with Maestro

Preconditions: `node scripts/verify/run.mjs doctor` passed, `EXPO_PUBLIC_CONVEX_URL_E2E` is set, and the E2E deployment runs current functions (`node scripts/verify/run.mjs deploy`).

- `node scripts/verify/run.mjs all reassessment` runs `.maestro/web/reassessment.yaml` with a `phase-end` persona (a GPP block that ran its full length with no sessions logged and check-in pending).
- It opens Check-in from Today, answers "Just right" and "Moderate", skips maxes, checks "Your Build block is over" and "0 of …" with no congratulations, chooses Repeat Build, confirms, waits for Go to Today, and checks Today is back at Build W1 D1 with no check-in banner.
- Screenshots: `01-today-check-in`, `02-check-in`, `03-result`, `04-next-leg`, `05-today-repeated`.

## Gotchas

- `hooks/useReassessment.ts` gates the `notPending` redirect behind `useIsFocused()` so mounted background stack steps (`celebration`, `maxes`) never hijack navigation away from Step 3 while the next-leg board draws.
- Unit coverage lives in `lib/__tests__/reassessmentFlow.test.ts`, `convex/__tests__/reassessmentDecision.test.ts`, `components/screens/record/__tests__/HistoryReassessment.test.tsx`, and `app/__tests__/reassessment-screens.test.tsx`.
