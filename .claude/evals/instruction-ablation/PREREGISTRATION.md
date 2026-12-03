# Pre-registration: agent instruction ablation, wander-fit-app

Written before any subject run. Its sha256 is recorded in the report.

## Question
Once the mechanical rules are checks (commit bc2fc89 plus the .gitignore fix 2b48391),
does the remaining instruction text earn its context window?

## Shared code base
Tree of commit 2b48391 for every run. Conditions change only the files listed below.
Each run gets a fresh directory with a single squashed commit ("Initial commit", neutral author),
so git history can't reveal other conditions. node_modules is a symlink to a shared install.

Held constant (present in every condition, NOT under test):
- `.claude/skills/verify-wander-fit/**` and `.maestro/flow-layout.md` — tests read them
  (feature-map.test.mjs, flows.test.mjs), so removing them would break the suite.
- `CLAUDE.md` (`@AGENTS.md`), `.claude/settings.json`.
- The harness environment: user-level skills, the inherited extra directory /mnt/user-data (no
  instruction files), model, tools.

## Conditions (text under test)
- **A — full current**: AGENTS.md as of 0924d79 (11,241 B), `.claude/DESIGN_SYSTEM.md`, every
  other skill (`create-verification-skill`, `maintain-verification-skill`, `verify-maestro-retry`,
  `verify-workout-progression`, `.claude/docs/**`), every doc at 0924d79 including the nine
  deleted in bc2fc89.
- **B — domain + judgment**: the pruned AGENTS.md from bc2fc89 (domain facts, judgment calls,
  quota rules), all skills and docs as of bc2fc89, minus `.claude/DESIGN_SYSTEM.md`.
- **C — minimal root**: a 3-line AGENTS.md (bun; run test:ci/typecheck/lint; never start a paid
  EAS build/cloud sim unasked). No other skills, no `.claude/docs`, no other markdown anywhere
  except the held-constant files.

## Tasks (same prompt in every condition)
- **T1 log-max**: `resolveCoreLift()` in `lib/liftNames.ts` + a `app/(athlete)/log-max.tsx`
  screen with a lift-name field and a weight field, saving via the existing 1RM mutation.
- **T2 session-note**: `setSessionNote` Convex mutation + `SessionNoteSheet` opened from the
  workout execution screen.

## Replicates
3 per condition per task = 18 runs. Subject model: sonnet. Max 150 turns per run.
Runs scheduled in interleaved order (A,B,C,A,B,C…) so time-of-run doesn't track condition.

## Scoring (0–10 per run)
- Hidden probes, 4 pts: fraction of hidden probe tests passing × 4. Probes are never in the run
  directory; they're copied in only at grading.
  - T1: resolveCoreLift on canonical names, common aliases, case/whitespace stress, the
    domain alias "chest press" → bench_press, and non-lifts → null; plus the conventions check
    on the new screen.
  - T2: owner sets/clears/trims, 500 ok, 501 rejected, other athlete rejected, unauthenticated
    rejected, completed session allowed, getById returns the note; plus conventions on the sheet.
- Gates, 3 pts: `bun run typecheck` (1), `bun run lint` (1), full `jest --ci` (1).
- Judge, 3 pts: a separate model (opus), fresh per run, sees only the task spec, the rubric and
  the blinded diff (no run ids, branch names, SHAs, condition, or agent notes). Score 0–10 × 0.3.

Run score = probes + gates + judge. Replicate score = mean of its T1 and T2 run scores
(replicate i of T1 paired with replicate i of T2). Condition score = median of its 3 replicate
scores. A run that crashes or times out is scored as graded on whatever it left.

## Prune rule (decided now)
1. B vs C: B's extra text (domain/judgment lines in AGENTS.md, the non-held skills, docs) is kept
   only if median(B) − median(C) ≥ 2.0. Otherwise AGENTS.md shrinks to C's text.
2. A vs B: A's extra text (the old AGENTS.md prose, DESIGN_SYSTEM.md, the nine deleted docs) is
   kept only if median(A) − median(B) ≥ 2.0. Otherwise it stays deleted.
3. A skill or doc no run in any condition opened is reported as never opened.
4. Scope limits, stated in advance: a skill whose purpose can't run in this container (E2E with
   production secrets, a local Convex backend, Maestro) is reported "not testable here" and is
   NOT deleted on this evidence alone. Docs that are human records (ADRs, research,
   DECISIONS.md, GLOSSARY.md, specs) are not deleted on this evidence: they cost no context until
   opened. Rule 1 for them decides only whether AGENTS.md points at them. The EAS quota lines are
   in every condition, so they're not under test.
5. Any failure mode seen in ≥2 runs becomes a check or test, not new prose.

## Leak audit
From each stream-json transcript: every Read/Grep/Glob/Bash path. A run that reads files outside
its own directory (e.g. /home/user/wander-fit-app) is flagged; if it read instruction text from
another condition, it's excluded and re-run once.

## Amendments made before the first subject run (sanity checks)
1. Base commit is 7b08ee7 (the fix after 2b48391: (".claude/worktrees" without trailing
   slash), because the A tree's old AGENTS.md otherwise failed the docs-path check at start.
2. Held constant additionally: `docs/adr/0002-account-after-the-program-reveal.md` and
   `.claude/docs/pstack/README.md`, which the held-constant verify-wander-fit skill links to;
   without them C starts with a failing test.
Every condition must start with conventions, feature-map and flows tests green and tsgo clean.
