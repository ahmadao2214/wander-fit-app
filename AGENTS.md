# Wander-Fit

Expo Router + Convex + Tamagui app that builds a training program for athletes. Bun only.

## Before you finish

Run `bun run test:ci && bun run typecheck && bun run lint`; CI blocks on all three. The layout rules (safe area, keyboard handling for screens and sheets with inputs, test placement, template names, paths named in these docs) are checks in `scripts/ci/conventions.mjs`, and their failure messages say what to change.

## Calls no check can make

- A new feature ships with unit tests next to the existing tests for that area.
- "Chest press" means Bench Press (`bench_press`). The 1RM lifts are `CORE_LIFT_SLUGS` in `convex/userMaxes.ts`. Domain words (athlete, First Run, GPP/SPP/SSP) are in `GLOSSARY.md`.
- A new journey ships with a Maestro flow and a feature file in `.claude/skills/verify-wander-fit/features/`. A changed journey updates its flow in the same PR, and an escaped bug gets a regression flow. Maestro findings: `.maestro/flow-layout.md`.

## Builds and simulators (paid quota)

- Never start an EAS build (`eas build`, `eas workflow:run`, a `testflight-*` tag) unless the user asks for that build in the same message. iOS builds are capped at 15 a month; see `docs/BUILDS.md`. If only the TestFlight upload failed, run `eas submit --id` instead of rebuilding.
- At most one EAS cloud simulator run per PR (`bun run sim:cloud-check`, 5 minutes or less), and always `eas simulator:stop` afterwards. The local loop is in `scripts/sim/README.md`.
