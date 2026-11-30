# History

An athlete who has finished a workout sees it on the History tab.

## Sub-features

- `history-lists-gpp-session`: a persona provisioned with `--state with-history` (onboarded, plus completed GPP W1D1 sessions: one now and one at noon UTC on every day of the two Monday-to-Sunday weeks before this one) signs in, opens History (`history-title`, the redesign instrument screen in `components/screens/record/HistoryScreen.tsx`), and sees a session row whose meta line ends with the phase as a word (`Wed, Nov 25 · 45 min · Build`) and reads Done, in the words colour. No row reads "Not finished". History empty (`history-empty`, the board screen with "No workouts logged yet") must not show.
- `history-progress-line`: the same persona sees "15 workouts done · 2 weeks on plan" under the title. Progress lives on History, not on Profile or Today (design audit F06).
- `history-weeks-by-group`: rows are grouped into Monday-to-Sunday weeks in the athlete's local time: This week, Last week, then Week of a Monday (`lib/historyScreen.ts`).
- `history-weeks-on-plan`: weeks on plan (`lib/weeksOnPlan.ts`) counts Monday-to-Sunday weeks in a row where the athlete did at least their scheduled number of workouts, on any days. It shows only from 2 up and only on History. It never reads "0 weeks" or "streak lost": after a short week it just drops out of the line. Today's caption under the phase shows "N workouts done" only.

## How to get to it (user POV)

Sign in as an athlete with completed workouts and tap the `History` tab in the bottom bar (or navigate directly to `/history`).

## Driving it with Maestro

Preconditions: `node scripts/verify/run.mjs doctor` passed, `EXPO_PUBLIC_CONVEX_URL_E2E` is set, and the E2E deployment has current functions (`node scripts/verify/run.mjs deploy`).

- `node scripts/verify/run.mjs all history` creates the `with-history` persona, runs `.maestro/web/history.yaml`, and deletes the persona (its sessions go with it).
- The web entry launches and runs `.maestro/journeys/history.yaml`, which signs in through `.maestro/subflows/_sign-in.yaml`.

## Gotchas

- Regression for PR #105: History previously read the trainer-era `workoutSessions` table, so it was empty for every GPP athlete. It now reads `gppWorkoutSessions.getHistory`.
- Direct cold navigation to `/history` waits for Clerk's `useUser().isLoaded` before evaluating auth redirects so authenticated sessions do not bounce to Today or blank out.
