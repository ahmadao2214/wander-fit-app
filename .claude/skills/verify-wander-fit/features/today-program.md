# Today and Program

A signed-in athlete lands on Today (the redesigned instrument screen), opens Program from the scorebug, looks at the week schedule, and comes back to Today from the tab bar.

## Sub-features

- `today-scorebug`: Today shows the date heading (`today-heading`), the scorebug (week in the marker colour, the phase as `Build 1/3`, and the time cell), and the workout card (`today-workout-card`) with `Start Workout`, the one filled button.
- `today-up-next`: when the calendar has a later session, an Up next row (`today-up-next`) opens that workout.
- `today-paused`: a paused session shows Today paused (`today-paused`) with Resume Workout and a `Discard workout` text action that asks first (`today-paused-discard-confirm`). Covered by the workout exit and resume journey.
- `program-board`: tapping the scorebug opens Program: the play already drawn (`program-board`), the scorebug, and the current phase's weeks in words (`Build phase · Weeks 1–4` for four-week phases). Done weeks read Done; the current week reads `Current · N sessions`. No calendar sits on the play.
- `program-week-schedule`: `View week schedule` shows the calendar week, Sunday to Saturday, with `Week N of M` under the dates. `Move` on today's session turns free days from today on into `Drop here to reschedule to …` targets; tapping one calls `moveWorkoutToDate`.
- `program-month`: the Month segment shows the month grid with today ringed and the selected day's workout.
- `program-welcome`: right after the First Run saves, Program shows one line under the scorebug (`program-notice`): `Up next · <day> · <workout>`, or the kept-plan message. Leaving the tab clears it.
- `tab-bar`: the system tab bar (`tab-today`, `tab-program`, `tab-history`, `tab-profile`). Today and Program draw it on their own ground; the athlete layout draws it for History, Profile, Workout, and Training Science.

## How to get to it (user POV)

- Sign in with an onboarded account. Today opens. Tap the scorebug or the Program tab.

## Driving it with Maestro

Preconditions: `node scripts/verify/run.mjs doctor` passed, and `node scripts/verify/run.mjs launch` is serving the export.

- `node scripts/verify/run.mjs all today-program` runs `.maestro/web/today-program.yaml`, which launches and runs `.maestro/journeys/today-program.yaml` with an onboarded persona.
- The journey signs in, waits for `today-heading` and `today-workout-card`, asserts `Build 1/3` and `Start Workout`, taps `Build 1/3` (inside the scorebug) to open Program, waits for `program-board`, asserts the phase weeks line and `Current · …`, opens `View week schedule`, asserts the helper line and `Week N of M`, goes back with `Program board`, and returns to Today with the `Today` tab.
- Proof is `01-today`, `02-program`, `03-week-schedule`, `04-today-again`, and `startRecording/recording.mp4` under `e2e-artifacts/today-program/web/`.

## Gotchas

- The scorebug and the tab bar carry accessibility labels; Maestro web reports a labelled element by its label. The journey taps the phase text (`Build 1/3`) inside the scorebug rather than the scorebug's long label.
- Program and the schedule are one route. Week, month, and the board are local state, so the URL does not change between them.
- Season length is not decided. No screen writes a total number of weeks; counts come from the program's data.
- Not yet run on CI or a simulator as of the pull request that added it.
