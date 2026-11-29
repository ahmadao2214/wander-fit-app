# Reassessment: the end-of-block check-in

When a block's time runs out, `advanceToNextDay` sets `reassessmentPendingForPhase` and the athlete gets a check-in before the next block. The check-in tells the truth about the block (design audit F04, approved 2026-11-14): a block that ended is not the same as a block that was finished, and the athlete chooses what comes next.

## Behavior

Three steps, on the redesign screens in `components/screens/record/` (SPEC.md slice 6). `hooks/useReassessment.ts` turns the Convex data into their props; the mapping is `lib/reassessmentFlow.ts`. Every step sends the athlete to Today when no check-in is pending. The answers travel between steps as route params; a step opened without them goes back to step 1.

- **Today** shows "Your Build block is over" (the phase as a word: Build, Train or Sharpen) with a **Check in** button while a check-in is pending. The prompt after the last workout of a block says the same, with no trophy. Today, the workout screen and Execute all link to `/(reassessment)/celebration`.
- **Step 1, Check-in** (`/(reassessment)/celebration`, `CheckInScreen`, root testID `check-in`): "How did Build feel?", "Week 4 of 4 is done.", effort (`check-in-effort-<too-easy|just-right|challenging|too-hard>`) and energy (`check-in-energy-<low|moderate|high>`), both required, and optional notes. Saves nothing. The old recap screen is gone; its count moved to step 3.
- **Step 2, Maxes** (`/(reassessment)/maxes`, `ReassessmentMaxesScreen`, root testID `reassessment-maxes`): the three core lifts filled with the athlete's current 1RM. A lift with no max reads "No max yet" and may stay empty. **Continue** saves only the lifts that changed (`setMultipleMaxes`); **Skip, keep current maxes** saves nothing. A failed save says so and stays.
- **Step 3, Result and choice** (`/(reassessment)/results`, `ReassessmentScreen`, root testID `reassessment`): the result in words. Only a block with every planned session done is titled "Build complete" with "You finished Build"; otherwise "Your Build block is over". Then **Move on to Train** (`reassessment-next-move-on`, chosen to start) or **Repeat Build** (`reassessment-next-repeat`). The confirm button (`reassessment-confirm`) says what happens: "Confirm & start Train" or "Confirm & repeat Build". Confirming saves (`completeReassessment`), then draws the chosen leg on this screen's board (`SportBoard` variant `nextLeg`, read aloud as "moved to Train") and the button becomes **Go to Today** (`reassessment-done`). Nothing leaves on a timer. A failed save says "That didn't save." and the play stays still.
- **Backend:** `completeReassessment` takes `decision` (`move_on` by default, for older app versions). Repeat keeps the phase, resets to week 1 day 1, starts a new block date, unlocks nothing and never raises the skill level. The check-in record stores `reassessmentDecision`. Session counts only include the current block, so a repeated block starts from zero.

## Web flow

`node scripts/verify/run.mjs all reassessment` runs `.maestro/web/reassessment.yaml` with a `phase-end` persona: a GPP block that ran its full length with no sessions logged and the check-in pending. It opens the check-in from Today, answers "Just right" and "Moderate", skips maxes, checks the result says "Your Build block is over" and "0 of …" with no congratulations, chooses Repeat Build, confirms, waits for Go to Today, and checks Today is back at Build W1 D1 with no check-in banner. Screenshots: `01-today-check-in`, `02-check-in`, `03-result`, `04-next-leg`, `05-today-repeated`.

## Unit coverage

- `lib/__tests__/reassessmentFlow.test.ts`: answers to mutation values and route params, the pending block in phase words, the skill raise, the result wording, the choice copy and legs, and which maxes save.
- `lib/__tests__/reassessment.test.ts`: the older recap wording helpers (no screen uses them now).
- `convex/__tests__/reassessmentDecision.test.ts`: Move on and Repeat against the real mutation, the per-block session count, and the default for older clients.
- `components/screens/record/__tests__/HistoryReassessment.test.tsx`: the three screens on both schemes, their real-data states (phase words, no max yet, saving, failed save, saved choice).
- `app/__tests__/reassessment-screens.test.tsx`: the three routes through `hooks/useReassessment.ts` with mocked Convex: loading, redirects, saving only changed maxes, Move on and Repeat saves, the draw after the save, and a failed save.
