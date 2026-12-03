// Repo conventions that used to live as prose in AGENTS.md, checked by
// scripts/ci/conventions.test.mjs instead. Each check returns a list of
// violation strings; an empty list means the repo follows the rule.
//
// The screen checks follow local imports, because a screen often gets its safe
// area and keyboard handling from a shared frame (e.g. IntakeFrame).
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

const EXTENSIONS = ['.tsx', '.ts', '.js', '.mjs']
const ROOT_DIRS = new Set(['app', 'components', 'hooks', 'lib', 'convex'])
const IMPORT_RE =
  /(?:import|export)\s+(?:[^'";]*?\sfrom\s+)?['"]([^'"]+)['"]|require\(\s*['"]([^'"]+)['"]\s*\)/g

/** Renders a text field: a Tamagui/RN input or the app's code input. */
export const INPUT_RE = /<(Input|TextInput|TextArea|VerificationCodeInput)\b/
/** A component file whose job is a sheet. Sheets handle their own keyboard. */
export const SHEET_FILE_RE = /Sheet(Frame)?\.tsx$/
/** Opt-out for a sheet that opens tall enough for the keyboard instead of
 * raising its snap point when the keyboard shows. Must say why. */
export const KEYBOARD_SAFE_SNAP_RE = /keyboard-safe-snap:\s*\S/

function read(file) {
  return fs.readFileSync(file, 'utf8')
}

function resolveFile(base) {
  if (fs.existsSync(base) && fs.statSync(base).isFile()) return base
  for (const ext of EXTENSIONS) if (fs.existsSync(base + ext)) return base + ext
  for (const ext of EXTENSIONS) {
    const index = path.join(base, `index${ext}`)
    if (fs.existsSync(index)) return index
  }
  return null
}

/** Resolves a specifier to a repo file, or null for packages. */
export function resolveImport(fromFile, spec, repoRoot = root) {
  if (spec.startsWith('.')) return resolveFile(path.resolve(path.dirname(fromFile), spec))
  // tsconfig maps "*" to "./*", so `lib/x` means the repo's lib/x.
  if (ROOT_DIRS.has(spec.split('/')[0])) return resolveFile(path.join(repoRoot, spec))
  return null
}

export function localImports(file, repoRoot = root) {
  const out = []
  for (const m of read(file).matchAll(IMPORT_RE)) {
    const resolved = resolveImport(file, m[1] ?? m[2], repoRoot)
    if (resolved) out.push(resolved)
  }
  return out
}

/** The file plus every local module it reaches. `stop(file)` keeps a module in
 * the set but doesn't walk past it. */
export function closure(file, { repoRoot = root, stop = () => false } = {}) {
  const seen = new Set()
  const walk = (f) => {
    if (seen.has(f)) return
    seen.add(f)
    if (f !== file && stop(f)) return
    for (const next of localImports(f, repoRoot)) walk(next)
  }
  walk(file)
  return seen
}

function anyContains(files, pattern) {
  for (const f of files) if (pattern.test(read(f))) return true
  return false
}

function walkDir(dir, keep) {
  if (!fs.existsSync(dir)) return []
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'node_modules') continue
      out.push(...walkDir(full, keep))
    } else if (keep(full)) out.push(full)
  }
  return out.sort()
}

/** Expo Router route files: everything in app/ but layouts and special files. */
export function screenFiles(repoRoot = root) {
  return walkDir(path.join(repoRoot, 'app'), (f) => {
    const name = path.basename(f)
    return name.endsWith('.tsx') && !name.startsWith('_') && name !== '+html.tsx'
  })
}

/** A screen that only redirects or shows a centered spinner draws no chrome
 * near the notch or home indicator. */
function drawsNoChrome(text) {
  const usesOnlyRedirectOrSpinner =
    /<Redirect\b/.test(text) && !/<(ScrollView|Text|Button)\b/.test(text)
  return usesOnlyRedirectOrSpinner
}

const rel = (repoRoot, f) => path.relative(repoRoot, f)

/** Every screen reaches useSafeAreaInsets (or SafeAreaView), itself or through
 * a frame it imports. */
export function checkSafeArea(repoRoot = root) {
  const violations = []
  for (const screen of screenFiles(repoRoot)) {
    if (drawsNoChrome(read(screen))) continue
    const reach = closure(screen, { repoRoot })
    if (!anyContains(reach, /useSafeAreaInsets|SafeAreaView/)) {
      violations.push(
        `${rel(repoRoot, screen)}: no useSafeAreaInsets() or SafeAreaView, directly or via an imported frame`
      )
    }
  }
  return violations
}

/** A screen that shows a text field (itself or via a non-sheet component) sits
 * in a KeyboardAvoidingView with a ScrollView that keeps taps. */
export function checkScreenKeyboard(repoRoot = root) {
  const violations = []
  const isSheet = (f) => SHEET_FILE_RE.test(f)
  for (const screen of screenFiles(repoRoot)) {
    const reach = closure(screen, { repoRoot, stop: isSheet })
    const nonSheet = [...reach].filter((f) => !isSheet(f))
    if (!anyContains(nonSheet, INPUT_RE)) continue
    if (!anyContains(reach, /KeyboardAvoidingView/)) {
      violations.push(
        `${rel(repoRoot, screen)}: shows a text field but has no KeyboardAvoidingView`
      )
    }
    if (!anyContains(reach, /keyboardShouldPersistTaps="handled"/)) {
      violations.push(
        `${rel(repoRoot, screen)}: shows a text field but no ScrollView sets keyboardShouldPersistTaps="handled"`
      )
    }
  }
  return violations
}

/** A Tamagui Sheet lives in a *Sheet.tsx or *SheetFrame.tsx file, and a sheet
 * with a text field raises its snap point while the keyboard is up (or says
 * why it doesn't with a `keyboard-safe-snap:` comment). */
export function checkSheets(repoRoot = root) {
  const violations = []
  const files = walkDir(path.join(repoRoot, 'components'), (f) => f.endsWith('.tsx')).concat(
    walkDir(path.join(repoRoot, 'app'), (f) => f.endsWith('.tsx'))
  )
  for (const file of files) {
    const text = read(file)
    if (/<Sheet\b/.test(text) && !SHEET_FILE_RE.test(file)) {
      violations.push(
        `${rel(repoRoot, file)}: renders <Sheet> but isn't named *Sheet.tsx or *SheetFrame.tsx`
      )
    }
    if (!SHEET_FILE_RE.test(file) || !INPUT_RE.test(text)) continue
    const reach = closure(file, { repoRoot })
    if (!anyContains(reach, /keyboardShouldPersistTaps="handled"/)) {
      violations.push(
        `${rel(repoRoot, file)}: sheet with a text field has no ScrollView with keyboardShouldPersistTaps="handled"`
      )
    }
    if (!anyContains(reach, /keyboard(Did|Will)Show/) && !KEYBOARD_SAFE_SNAP_RE.test(text)) {
      violations.push(
        `${rel(repoRoot, file)}: sheet with a text field doesn't raise its snap point on keyboardDidShow (or explain with a "keyboard-safe-snap:" comment)`
      )
    }
  }
  return violations
}

function sourceFiles(repoRoot) {
  const keep = (f) => /\.(tsx?|mjs)$/.test(f)
  return ['app', 'components', 'hooks', 'lib'].flatMap((d) => walkDir(path.join(repoRoot, d), keep))
}

/** The route name a screen is reached by: its last segment that isn't a
 * group, an index or a dynamic param. Null for app/index.tsx and the like. */
function routeName(repoRoot, screen) {
  const segs = rel(repoRoot, screen)
    .replace(/\.tsx$/, '')
    .split('/')
    .slice(1)
  const named = segs.filter(
    (s) => !/^\(.*\)$/.test(s) && !/^\[.*\]$/.test(s) && s !== 'index' && !s.startsWith('+')
  )
  return named.at(-1) ?? null
}

/** A tab a layout shows, i.e. one not hidden with tabBarButton: () => null or href: null. */
function visibleTabs(text) {
  const tabs = new Set()
  for (const m of text.matchAll(/<Tabs\.Screen\b([\s\S]*?)\/>/g)) {
    const name = m[1].match(/name="([^"]+)"/)?.[1]
    if (name && !/tabBarButton:\s*\(\)\s*=>\s*null|href:\s*null/.test(m[1])) tabs.add(name)
  }
  return tabs
}

/** Every screen has a way in: a path string in a non-layout file (a push, a
 * Link, a Redirect, a route table) or a visible tab. Registering a screen in a
 * layout isn't a way in. lib/analyticsRoutes.ts lists every route for
 * analytics, so it doesn't count either. */
export function checkReachableScreens(repoRoot = root) {
  const files = sourceFiles(repoRoot).filter(
    (f) =>
      !path.basename(f).startsWith('_layout') && !f.endsWith(path.join('lib', 'analyticsRoutes.ts'))
  )
  const texts = new Map(files.map((f) => [f, read(f)]))
  const tabs = new Set(
    walkDir(path.join(repoRoot, 'app'), (f) => path.basename(f) === '_layout.tsx').flatMap((f) => [
      ...visibleTabs(read(f)),
    ])
  )
  const violations = []
  for (const screen of screenFiles(repoRoot)) {
    const name = routeName(repoRoot, screen)
    if (!name || tabs.has(name)) continue
    const escaped = name.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&')
    const linked = new RegExp(`['"\`]/[^'"\`\\s]*?\\b${escaped}(?=[/?#'"\`$])`)
    const hasWayIn = [...texts].some(([f, text]) => f !== screen && linked.test(text))
    if (!hasWayIn) {
      violations.push(
        `${rel(repoRoot, screen)}: nothing links to "${name}"; add a push, Link or tab so athletes can reach it`
      )
    }
  }
  return violations
}

/** Inputs that had no accessible label when this check started. The check
 * fails if a file gains one (label it: accessibilityLabel, aria-label or id
 * with a <Label htmlFor>) and also when a file loses one, so the number here
 * only goes down. Adding a label can change what a Maestro flow matches. */
export const UNLABELED_INPUT_BASELINE = {
  'app/(reassessment)/maxes.tsx': 1,
  'app/(reassessment)/self-assessment.tsx': 1,
  'components/OneRepMaxSheet.tsx': 2,
  'components/VerificationCodeInput.tsx': 1,
  'components/feedback/BugReportSheet.tsx': 2,
  'components/feedback/FeatureRequestSheet.tsx': 2,
  'components/feedback/RatingFeedbackSheet.tsx': 1,
  'components/workout/SetEditSheet.tsx': 1,
}

/** Counts <Input>/<TextInput>/<TextArea> elements with no label prop. */
export function unlabeledInputs(text) {
  let count = 0
  for (const m of text.matchAll(/<(Input|TextInput|TextArea)\b/g)) {
    let i = m.index + m[0].length
    let depth = 0
    for (; i < text.length; i++) {
      const ch = text[i]
      if (ch === '{') depth++
      else if (ch === '}') depth--
      else if (ch === '>' && depth === 0) break
    }
    const element = text.slice(m.index, i)
    if (
      !/\b(accessibilityLabel|aria-label|aria-labelledby|accessibilityLabelledBy|id)=/.test(element)
    )
      count++
  }
  return count
}

export function checkInputLabels(repoRoot = root, baseline = UNLABELED_INPUT_BASELINE) {
  const violations = []
  const files = ['app', 'components'].flatMap((d) =>
    walkDir(path.join(repoRoot, d), (f) => f.endsWith('.tsx'))
  )
  const seen = new Set()
  for (const file of files) {
    const key = rel(repoRoot, file)
    const count = unlabeledInputs(read(file))
    const allowed = baseline[key] ?? 0
    if (count > 0 || allowed > 0) seen.add(key)
    if (count > allowed) {
      violations.push(
        `${key}: ${count - allowed} text field(s) with no accessibilityLabel, aria-label or id`
      )
    } else if (count < allowed) {
      violations.push(
        `${key}: now has ${count} unlabeled field(s); lower UNLABELED_INPUT_BASELINE in scripts/ci/conventions.mjs to ${count}`
      )
    }
  }
  for (const key of Object.keys(baseline)) {
    if (!seen.has(key))
      violations.push(`${key}: gone or fully labeled; remove it from UNLABELED_INPUT_BASELINE`)
  }
  return violations
}

/** Screens no test in app/__tests__ imported when this check started. Like
 * the label baseline, it only shrinks: a new screen needs a test, and a listed
 * screen that gains one must come off the list. */
export const UNTESTED_SCREEN_BASELINE = [
  'app/(athlete)/workout/[id].tsx',
  'app/(auth)/google-save-callback.tsx',
  'app/(first-run)/index.tsx',
  'app/(reassessment)/maxes.tsx',
]

/** Every screen is imported by a test in app/__tests__ (by its path, e.g.
 * `../(athlete)/profile`). */
export function checkScreenTests(repoRoot = root, baseline = UNTESTED_SCREEN_BASELINE) {
  const testDir = path.join(repoRoot, 'app', '__tests__')
  const tests = fs.existsSync(testDir)
    ? fs
        .readdirSync(testDir)
        .filter((f) => /\.test\.tsx?$/.test(f))
        .map((f) => read(path.join(testDir, f)))
        .join('\n')
    : ''
  const violations = []
  const screens = screenFiles(repoRoot).map((f) => rel(repoRoot, f))
  for (const screen of screens) {
    const importPath = screen.replace(/^app\//, '').replace(/\.tsx$/, '')
    const tested = new RegExp(
      `['"]\\.\\./${importPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"]`
    ).test(tests)
    const listed = baseline.includes(screen)
    if (!tested && !listed) violations.push(`${screen}: no test in app/__tests__ imports it`)
    if (tested && listed)
      violations.push(`${screen}: now tested; remove it from UNTESTED_SCREEN_BASELINE`)
  }
  for (const screen of baseline) {
    if (!screens.includes(screen))
      violations.push(`${screen}: gone; remove it from UNTESTED_SCREEN_BASELINE`)
  }
  return violations
}

/** Workout templates get reordered, so a name never carries a day number. */
export function dayNumberedNames(names) {
  return names.filter((name) => /\bday\s*\d/i.test(name))
}

/** Bun is the only package manager. */
export function checkPackageManager(repoRoot = root) {
  const violations = []
  for (const lock of ['package-lock.json', 'yarn.lock', 'pnpm-lock.yaml']) {
    if (fs.existsSync(path.join(repoRoot, lock)))
      violations.push(`${lock}: use bun (bun.lock) only`)
  }
  const pkg = JSON.parse(read(path.join(repoRoot, 'package.json')))
  if (!String(pkg.packageManager ?? '').startsWith('bun@'))
    violations.push('package.json: packageManager must be bun@…')
  return violations
}

/** A test file outside every Jest project's testMatch never runs, and nothing
 * says so. Compares tracked *.test.* files with `jest --listTests`. */
export function orphanTests(repoRoot = root) {
  const listed = new Set(
    execFileSync(path.join(repoRoot, 'node_modules/.bin/jest'), ['--listTests'], { cwd: repoRoot })
      .toString()
      .split('\n')
      .filter(Boolean)
      .map((f) => path.relative(repoRoot, f))
  )
  return execFileSync('git', ['ls-files', '*.test.ts', '*.test.tsx', '*.test.mjs', '*.test.js'], {
    cwd: repoRoot,
  })
    .toString()
    .split('\n')
    .filter((f) => f && !listed.has(f))
    .map((f) => `${f}: no Jest project runs it; move it under a directory jest.config.js matches`)
}

/** Runtime output such as e2e-artifacts/ is gitignored and absent in a clean checkout. */
function isGitIgnored(p, repoRoot) {
  try {
    execFileSync('git', ['check-ignore', '-q', '--no-index', p], { cwd: repoRoot, stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}

/** Agent-facing text: root instructions, skills, and package READMEs. */
export function agentDocFiles(repoRoot = root) {
  const out = execFileSync(
    'git',
    [
      'ls-files',
      'AGENTS.md',
      'CLAUDE.md',
      'README.md',
      '*/README.md',
      '.claude/*.md',
      '.claude/**/*.md',
    ],
    {
      cwd: repoRoot,
    }
  )
    .toString()
    .split('\n')
    .filter(Boolean)
  // Vendored pstack text uses paths relative to the pstack plugin, not this repo.
  // An eval's pre-registration records the repo as it was, so it may name deleted files.
  return out.filter(
    (f) =>
      !f.startsWith('.claude/docs/') && !f.startsWith('.claude/evals/') && !f.startsWith('landing/')
  )
}

/** Repo paths named in agent-facing text must exist, so the text can't rot
 * silently. Covers inline-code paths like `components/workout/SetEditSheet.tsx`. */
export function checkDocPaths(docFiles, repoRoot = root) {
  const violations = []
  const topDirs = new Set(
    fs
      .readdirSync(repoRoot, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
  )
  topDirs.delete('node_modules')
  // `path/like/this` or `/path/like/this` inside backticks, no spaces or globs.
  const PATH_RE = /`\/?([^`\s*<>]+\/[^`\s*<>]*)`/g
  for (const doc of docFiles) {
    const full = path.join(repoRoot, doc)
    if (!fs.existsSync(full)) continue
    for (const m of read(full).matchAll(PATH_RE)) {
      const p = m[1].replace(/\/$/, '')
      // Only paths rooted in a real top-level directory of this repo; that skips
      // home paths, package names and placeholders.
      if (!topDirs.has(p.split('/')[0])) continue
      if (fs.existsSync(path.join(repoRoot, p)) || isGitIgnored(p, repoRoot)) continue
      violations.push(`${doc}: names \`${p}\`, which doesn't exist`)
    }
  }
  return violations
}
