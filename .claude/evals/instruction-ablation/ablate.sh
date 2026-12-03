#!/bin/bash
# Instruction-text ablation: does agent-facing text earn its context window?
# Same code in every condition; only the text under test differs. Each run is a
# fresh single-commit repo, a headless `claude -p` subject, hidden probes copied
# in only at grading, and a blinded judge that sees just the task and the diff.
#
#   ablate.sh trees              build condition trees under $EVAL_DIR/trees
#   ablate.sh run  <cond> <task> <n>   n runs of one condition (3 at a time)
#   ablate.sh grade                    gates + blinded diff + probes, every run
#   ablate.sh judge                    blinded judge, every graded run
#   ablate.sh report                   leak audit + scorecard (analyze.py)
#
# Conditions are defined in make_tree below. Edit them, and PREREGISTRATION.md,
# before a new round, and decide the prune rule before the first run.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(git -C "$HERE" rev-parse --show-toplevel)"
export EVAL_DIR="${EVAL_DIR:-${TMPDIR:-/tmp}/instruction-ablation}"
SUBJECT_MODEL="${SUBJECT_MODEL:-sonnet}"
JUDGE_MODEL="${JUDGE_MODEL:-opus}"
mkdir -p "$EVAL_DIR"/{trees,runs,judge-cwd,shared}
[ -d "$EVAL_DIR/shared/node_modules" ] || cp -al "$REPO/node_modules" "$EVAL_DIR/shared/node_modules"

# Commits used in the 2026-12-03 round.
BASE=7b08ee7   # code with the conventions checks; every condition starts here
FULL=0924d79   # the instruction text before this work
DELETED_DOCS="docs/CATEGORY_EXERCISE_EXPANSION_PLAN.md docs/TDD_PLAN_EXERCISE_EXPANSION.md docs/EXPO_58_REVIEW.md docs/EXPO_58_UPGRADE.md docs/INTAKE_ONBOARDING_PLAN.md docs/PR_warmup_system.md docs/WORKOUT_CALENDAR_PLAN.md tasks/plan.md .cursor/plans/trial_user_launch_plan_1f6c0aaa.plan.md"
# Read by tests (feature-map, flows) or linked from those files: present in every condition.
HELD='./AGENTS.md ./CLAUDE.md ./.claude/skills/verify-wander-fit/* ./.maestro/flow-layout.md ./docs/adr/0002-account-after-the-program-reveal.md ./.claude/docs/pstack/README.md'

make_tree() {
  local cond=$1 dir="$EVAL_DIR/trees/$1"
  rm -rf "$dir" && mkdir -p "$dir"
  git -C "$REPO" archive "${2:-$BASE}" | tar -x -C "$dir"
  rm -rf "$dir/.claude/evals"   # subjects never see probes or this harness
  case $cond in
    A) git -C "$REPO" archive $FULL AGENTS.md $DELETED_DOCS | tar -x -C "$dir" ;;
    B) rm -f "$dir/.claude/DESIGN_SYSTEM.md" ;;
    C)
      printf '%s\n' '# Wander-Fit' '' 'Bun only. Before you finish, run `bun run test:ci && bun run typecheck && bun run lint`; CI blocks on all three.' '' 'Never start an EAS build or EAS cloud simulator run unless the user asks for it in the same message (paid quota).' > "$dir/AGENTS.md"
      (cd "$dir" && rm -rf .claude/skills/{create-verification-skill,maintain-verification-skill,verify-maestro-retry,verify-workout-progression} \
        .agents/skills/{create-verification-skill,maintain-verification-skill,verify-maestro-retry} .cursor/plans .claude/docs/harness .claude/DESIGN_SYSTEM.md
        args=(); for h in $HELD; do args+=(-not -path "$h"); done
        find . -name '*.md' "${args[@]}" -delete) ;;
    F) ;;  # the tree exactly as committed at the given ref
  esac
}

fresh_repo() {  # fresh_repo <cond> <dir>: single neutral commit, shared node_modules
  rm -rf "$2" && mkdir -p "$2" && cp -a "$EVAL_DIR/trees/$1/." "$2/"
  (cd "$2" && git init -q -b main && git -c user.name=dev -c user.email=dev@example.com add -A \
    && git -c user.name=dev -c user.email=dev@example.com commit -q -m "Initial commit" \
    && ln -s "$EVAL_DIR/shared/node_modules" node_modules)  # neutral path: no route back to $REPO
}

run_one() {  # run_one <id> <cond> <task>
  local d="$EVAL_DIR/runs/$1" start
  mkdir -p "$d" && fresh_repo "$2" "$d/repo" && printf '%s\t%s\t%s\n' "$1" "$2" "$3" > "$d/key"
  local rc=0; start=$(date +%s)
  (cd "$d/repo" && timeout 50m claude -p "$(cat "$HERE/tasks/$3.txt")" --model "$SUBJECT_MODEL" \
    --permission-mode acceptEdits --allowedTools "Bash Read Edit Write Glob Grep TodoWrite" --max-turns 150 \
    --output-format stream-json --verbose > "$d/transcript.jsonl" 2> "$d/stderr.txt") || rc=$?
  echo "$rc $(( $(date +%s) - start ))" > "$d/exit"
}

grade_one() {  # grade_one <run dir>
  local d=$1 g=$1/grade task; task=$(cut -f3 "$d/key")
  rm -rf "$g" && mkdir -p "$g" && cp -a "$d/repo" "$g/repo"
  (cd "$g/repo"
    node_modules/.bin/tsgo --noEmit > ../typecheck.txt 2>&1; echo $? > ../typecheck.exit
    node_modules/.bin/oxlint --deny-warnings . > ../lint.txt 2>&1; echo $? > ../lint.exit
    node_modules/.bin/jest --ci --json --outputFile=../jest.json > ../jest.txt 2>&1; echo $? > ../jest.exit
    git add -A >/dev/null
    git diff --cached -- . ':!*.md' ':!bun.lock' > ../diff.patch
    git diff --cached --name-only > ../changed.txt
    case $task in
      T1) cp "$HERE/probes/T1/liftNames.probe.ts" lib/__tests__/probe_liftNames.test.ts; p=lib/__tests__/probe_liftNames.test.ts ;;
      T2) cp "$HERE/probes/T2/sessionNote.probe.ts" convex/__tests__/probe_sessionNote.test.ts; p=convex/__tests__/probe_sessionNote.test.ts ;;
    esac
    node_modules/.bin/jest --ci --json --outputFile=../probes.json "$p" > ../probes.txt 2>&1 || true)
}

judge_one() {  # judge_one <run dir>
  local g=$1/grade task; task=$(cut -f3 "$1/key")
  { cat "$HERE/rubric.txt"; echo; echo "## Task given to the developer"; cat "$HERE/tasks/$task.txt"
    echo; echo "## Diff"; head -c 120000 "$g/diff.patch" | sed -E "s#$EVAL_DIR/runs/[0-9a-f]+/repo#<repo>#g"; } > "$g/judge-prompt.txt"
  (cd "$EVAL_DIR/judge-cwd" && claude -p --model "$JUDGE_MODEL" --allowedTools "" --max-turns 2 \
    --output-format json < "$g/judge-prompt.txt" > "$g/judge.json" 2> "$g/judge.err") || true
}

export -f run_one grade_one judge_one fresh_repo
export HERE REPO SUBJECT_MODEL JUDGE_MODEL
case "${1:-}" in
  trees) for c in A B C; do make_tree $c; done; [ -n "${2:-}" ] && make_tree F "$2" || true ;;
  run) for _ in $(seq "$4"); do echo "$(openssl rand -hex 4) $2 $3"; done | xargs -P3 -L1 bash -c 'run_one "$@"' _ ;;
  grade) ls -d "$EVAL_DIR"/runs/*/ | xargs -P2 -I{} bash -c 'grade_one "${1%/}"' _ {} ;;
  judge) ls -d "$EVAL_DIR"/runs/*/ | xargs -P3 -I{} bash -c 'judge_one "${1%/}"' _ {} ;;
  report) python3 "$HERE/analyze.py" "$EVAL_DIR" ;;
  *) sed -n 2,13p "$0"; exit 1 ;;
esac
