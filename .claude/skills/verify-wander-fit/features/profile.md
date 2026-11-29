# Profile

A signed-in athlete opens Profile and sees who they are, their three core-lift maxes, and Training Science.

## Sub-features

- `profile-redesign-screen`: an `onboarded` persona signs in, taps Profile, and sees the redesign Profile (`components/screens/record/ProfileScreen.tsx`): the name as the title (`profile-title`), the Training info group (its label is uppercase on screen), and the three core lifts by name in one card: Back squat, Bench press, Trap bar deadlift. A lift with no max reads "Not set". App settings and the Feedback rows are not shown: this branch has no logic behind them.
- `profile-max-sheet`: tapping Back squat opens the Max sheet, titled "Back squat 1RM", with the ±5 lb steps and one filled button, Save max. Close dismisses it. The flow saves nothing, so the persona's maxes stay as seeded.
- `profile-training-science`: Training Science opens from the Learn group (`training-science-title`) with the three phases as words. Understanding your numbers opens in place (`understanding-numbers-title`), not as its own route, and Back returns to Training Science.

## Run

- `node scripts/verify/run.mjs all profile` creates an `onboarded` persona, runs `.maestro/web/profile.yaml`, and deletes the persona.
- The web entry launches and runs `.maestro/journeys/profile.yaml`, which signs in through `.maestro/subflows/_sign-in.yaml`.
- Profile and Training Science scroll inside a React Native ScrollView. The journey swipes that view to reach rows below the 625px viewport (`.maestro/flow-layout.md`).

## Why

Redesign slice 5 (`SPEC.md`) moved Profile, the Max sheet, and Training Science onto the approved Storybook screens. This flow is the journey test for that swap. Sign out from Profile stays covered by [Sign in](./sign-in.md).
