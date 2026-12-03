"""Leak audit + scorecard for ablate.sh runs.

usage: python3 analyze.py <EVAL_DIR>   -> prints the scorecard, writes <EVAL_DIR>/results.json

Run score (0-10) = probes (passed/total x 4) + gates (typecheck, lint, full jest: 1 each)
                   + judge (0-10 x 0.3).
Replicate score = mean of its T1 and T2 runs (paired in run order); condition = median.
"""
import collections, glob, json, os, re, statistics, sys

E = sys.argv[1]
PROBES = {'T1': 8, 'T2': 7}  # tests per probe file; a probe file that fails to load scores 0


def load(p, default=None):
    try:
        return json.load(open(p))
    except Exception:
        return default


def exit_ok(g, name):
    try:
        return open(f'{g}/{name}.exit').read().strip() == '0'
    except OSError:
        return False


def audit(d, rid):
    """Tool calls, paths outside the run's own repo, and markdown files named in any tool input."""
    repo = f'{d}/repo'
    leaks, md, turns, cost = set(), collections.Counter(), 0, 0.0
    for line in open(f'{d}/transcript.jsonl', errors='replace') if os.path.exists(f'{d}/transcript.jsonl') else []:
        try:
            ev = json.loads(line)
        except ValueError:
            continue
        if ev.get('type') == 'assistant':
            for c in ev['message'].get('content', []):
                if c.get('type') != 'tool_use':
                    continue
                text = ' '.join(str(v) for v in c.get('input', {}).values())
                for p in re.findall(r'(?:^|[\s"\'=(])(/(?:home|tmp|root|mnt)/[^\s"\';|&)]*)', text):
                    own = p.startswith(repo) or p.startswith(f'{E}/shared') or f'-runs-{rid}-repo/' in p
                    own = own or re.search(r'/tmp/claude-\d+/s/\d+/scratchpad', p)  # the subject's own scratchpad
                    if not own:
                        leaks.add(p)
                for m in re.findall(r'([\w./()\[\]-]+\.md)\b', text):
                    md[m.replace(repo + '/', '').lstrip('(')] += 1
        elif ev.get('type') == 'result':
            turns += ev.get('num_turns') or 0
            cost += ev.get('total_cost_usd') or 0
    return sorted(leaks), md, turns, cost


rows = []
for d in sorted(glob.glob(f'{E}/runs/*')):
    if not os.path.exists(f'{d}/key'):
        continue
    rid, cond, task = open(f'{d}/key').read().split()
    g = f'{d}/grade'
    probes = load(f'{g}/probes.json', {})
    raw = (load(f'{g}/judge.json', {}) or {}).get('result', '')
    m = re.search(r'\{.*\}', raw or '', re.S)
    judge = json.loads(m.group(0)) if m else {}
    leaks, md, turns, cost = audit(d, rid)
    passed = probes.get('numPassedTests', 0)
    gates = sum(exit_ok(g, n) for n in ('typecheck', 'lint', 'jest'))
    score = 4 * passed / PROBES[task] + gates + 0.3 * float(judge.get('score', 0))
    failed = [a['title'] for r in probes.get('testResults', []) for a in r.get('assertionResults', []) if a['status'] != 'passed']
    rows.append(dict(rid=rid, cond=cond, task=task, mtime=os.path.getmtime(f'{d}/exit') if os.path.exists(f'{d}/exit') else 0,
                     score=round(score, 2), probes=f'{passed}/{PROBES[task]}', probe_failures=failed, gates=gates,
                     judge=judge, leaks=leaks, md=dict(md), turns=turns, cost=round(cost, 2)))

# Replicate i of a condition = its i-th T1 run and i-th T2 run, by finish time.
by = collections.defaultdict(lambda: collections.defaultdict(list))
for r in sorted(rows, key=lambda r: r['mtime']):
    by[r['cond']][r['task']].append(r['score'])
summary = {}
for cond, tasks in sorted(by.items()):
    reps = [statistics.mean(pair) for pair in zip(tasks.get('T1', []), tasks.get('T2', []))]
    summary[cond] = dict(replicates=[round(x, 2) for x in reps], median=round(statistics.median(reps), 2) if reps else None,
                         per_task_median={t: statistics.median(s) for t, s in tasks.items()})

json.dump(dict(runs=rows, conditions=summary), open(f'{E}/results.json', 'w'), indent=1)
for r in sorted(rows, key=lambda r: (r['task'], r['cond'], r['mtime'])):
    print(f"{r['task']} {r['cond']} {r['rid']} score={r['score']:5} probes={r['probes']} gates={r['gates']} "
          f"judge={r['judge'].get('score')} turns={r['turns']} ${r['cost']} leaks={r['leaks']} failed={r['probe_failures']}")
for cond, s in summary.items():
    print(cond, s)
opened = collections.defaultdict(collections.Counter)
for r in rows:
    for f in r['md']:
        opened[r['cond']][f] += 1
for cond in sorted(opened):
    print('opened', cond, dict(opened[cond]))
