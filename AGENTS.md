# Wander-Fit

Bun only. Before you finish, run `bun run test:ci && bun run typecheck && bun run lint`; CI blocks on all three.

## Builds and simulators (paid quota)

- Never start an EAS build (`eas build`, `eas workflow:run`, a `testflight-*` tag) unless the user asks for that build in the same message. iOS builds are capped at 15 a month; see `docs/BUILDS.md`. If only the TestFlight upload failed, run `eas submit --id` instead of rebuilding.
- At most one EAS cloud simulator run per PR (`bun run sim:cloud-check`, 5 minutes or less), and always `eas simulator:stop` afterwards. The local loop is in `scripts/sim/README.md`.
