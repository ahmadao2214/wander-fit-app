# Decisions

Routine calls made during the redesign build, one line each, newest last. Calls that need Azhar are not logged here; they wait for him.

- 2026-11-29: Track's sport mark is the approved stadium oval, drawn in one colour like the other 26. Azhar's call.
- 2026-11-29: The staged change to `assets/lottie/sports/track-sprints-jumps.json` was dropped. It did not match its generator, and the sport picker it was made for no longer plays the Lottie.
- 2026-11-29: Record screen titles are sentence case. `RecordShell` forced uppercase, against the type rule in `lib/__tests__/typography.test.ts`.
- 2026-11-29: The ball on a board is the sport's own mark in the words colour. The 16 coloured ball props and the allowed-colour list are gone.
- 2026-11-29: Picking a training day draws or fades one X. The line redraws only when the sport, step, leg, or shot changes.
- 2026-11-29: The build is a stack of pull requests on `redesign/system`, one per slice in `SPEC.md`. Slice branches start from the slice 0 branch.
