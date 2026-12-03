import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  agentDocFiles,
  checkDocPaths,
  checkInputLabels,
  checkReachableScreens,
  checkScreenTests,
  checkPackageManager,
  checkSafeArea,
  checkScreenKeyboard,
  checkSheets,
  dayNumberedNames,
  orphanTests,
} from './conventions.mjs'
import { DAYS, PHASES, SKILL_LEVELS, WEEKS, generateTemplate } from '../../convex/generateTemplates'

// Each rule runs once against the repo, and once against a fixture that breaks
// it, so a check that silently stops matching anything fails here too.

function fixture(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'conventions-'))
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true })
    fs.writeFileSync(path.join(dir, rel), text)
  }
  return dir
}

const SAFE_SCREEN = `import { useSafeAreaInsets } from 'react-native-safe-area-context'
export default function S() { const insets = useSafeAreaInsets(); return <Text>hi</Text> }`

describe('the repo follows its conventions', () => {
  it('every screen accounts for the safe area', () => {
    expect(checkSafeArea()).toEqual([])
  })

  it('every screen with a text field avoids the keyboard', () => {
    expect(checkScreenKeyboard()).toEqual([])
  })

  it('every sheet with a text field handles the keyboard', () => {
    expect(checkSheets()).toEqual([])
  })

  it('no generated workout template name carries a day number', () => {
    const names = new Set()
    for (const category of [1, 2, 3, 4])
      for (const phase of PHASES)
        for (const skill of SKILL_LEVELS)
          for (const week of WEEKS)
            for (const day of DAYS)
              names.add(generateTemplate(category, phase, skill, week, day).name)
    expect(names.size).toBeGreaterThan(0)
    expect(dayNumberedNames([...names])).toEqual([])
  })

  it('every screen has a way in', () => {
    expect(checkReachableScreens()).toEqual([])
  })

  it('adds no unlabeled text fields, and the baseline only shrinks', () => {
    expect(checkInputLabels()).toEqual([])
  })

  it('every screen has a test, and the untested baseline only shrinks', () => {
    expect(checkScreenTests()).toEqual([])
  })

  it('runs every tracked test file', () => {
    expect(orphanTests()).toEqual([])
  })

  it('uses bun as the only package manager', () => {
    expect(checkPackageManager()).toEqual([])
  })

  it('names only repo paths that exist in agent-facing text', () => {
    const docs = agentDocFiles()
    expect(docs).toContain('AGENTS.md')
    expect(checkDocPaths(docs)).toEqual([])
  })
})

describe('the checks catch violations', () => {
  it('flags a screen with no safe area, and accepts one that gets it from a frame', () => {
    const dir = fixture({
      'app/(g)/bare.tsx': `export default function S() { return <Text>hi</Text> }`,
      'app/(g)/framed.tsx': `import { Frame } from '../../components/Frame'\nexport default function S() { return <Frame /> }`,
      'app/(g)/redirect.tsx': `import { Redirect } from 'expo-router'\nexport default () => <Redirect href="/" />`,
      'app/(g)/_layout.tsx': `export default function L() { return null }`,
      'components/Frame.tsx': SAFE_SCREEN,
    })
    expect(checkSafeArea(dir)).toEqual([
      'app/(g)/bare.tsx: no useSafeAreaInsets() or SafeAreaView, directly or via an imported frame',
    ])
  })

  it('flags a screen with an input but no KeyboardAvoidingView; ignores inputs inside sheets', () => {
    const dir = fixture({
      'app/form.tsx': `${SAFE_SCREEN}\nconst x = <Input />`,
      'app/withSheet.tsx': `${SAFE_SCREEN}\nimport { NameSheet } from '../components/NameSheet'`,
      'components/NameSheet.tsx': `const s = <Sheet><Input /></Sheet>`,
    })
    expect(checkScreenKeyboard(dir)).toEqual([
      'app/form.tsx: shows a text field but has no KeyboardAvoidingView',
      'app/form.tsx: shows a text field but no ScrollView sets keyboardShouldPersistTaps="handled"',
    ])
  })

  it('flags an input sheet with no keyboard snap, and a Sheet outside a *Sheet file', () => {
    const dir = fixture({
      'components/NameSheet.tsx': `<Sheet><ScrollView keyboardShouldPersistTaps="handled"><Input /></ScrollView></Sheet>`,
      'components/TallSheet.tsx': `// keyboard-safe-snap: opens at 90 on input steps\n<Sheet><ScrollView keyboardShouldPersistTaps="handled"><Input /></ScrollView></Sheet>`,
      'components/GoodSheet.tsx': `Keyboard.addListener('keyboardDidShow', f)\n<Sheet><ScrollView keyboardShouldPersistTaps="handled"><Input /></ScrollView></Sheet>`,
      'components/Panel.tsx': `<Sheet />`,
    })
    expect(checkSheets(dir)).toEqual([
      expect.stringContaining('components/NameSheet.tsx: sheet with a text field doesn'),
      "components/Panel.tsx: renders <Sheet> but isn't named *Sheet.tsx or *SheetFrame.tsx",
    ])
  })

  it('flags a screen nothing links to; a push, a visible tab or a route table counts', () => {
    const dir = fixture({
      'app/(g)/_layout.tsx': `<Tabs><Tabs.Screen name="home" /><Tabs.Screen name="hidden" options={{ tabBarButton: () => null }} /><Tabs.Screen name="orphan" options={{ href: null }} /></Tabs>`,
      'app/(g)/home.tsx': `router.push('/(g)/pushed')`,
      'app/(g)/pushed.tsx': '',
      'app/(g)/hidden.tsx': '',
      'app/(g)/orphan.tsx': '',
      'app/(g)/tabled.tsx': '',
      'app/(g)/thing/[id].tsx': '',
      'lib/routes.ts': "export const R = { tabled: '/(g)/tabled', thing: `/thing/${id}` }",
      'lib/analyticsRoutes.ts': "export const ALL = ['/hidden', '/orphan']",
    })
    expect(checkReachableScreens(dir)).toEqual([
      'app/(g)/hidden.tsx: nothing links to "hidden"; add a push, Link or tab so athletes can reach it',
      'app/(g)/orphan.tsx: nothing links to "orphan"; add a push, Link or tab so athletes can reach it',
    ])
  })

  it('ratchets unlabeled text fields: no new ones, and the baseline must shrink', () => {
    const dir = fixture({
      'components/A.tsx': '<Input value={x} />\n<Input accessibilityLabel="Weight" />',
      'components/B.tsx': '<TextInput id="email" onChangeText={(t) => set(t)} />',
      'components/C.tsx': '<Input />',
    })
    expect(
      checkInputLabels(dir, {
        'components/A.tsx': 1,
        'components/B.tsx': 1,
        'components/Gone.tsx': 1,
      })
    ).toEqual([
      'components/B.tsx: now has 0 unlabeled field(s); lower UNLABELED_INPUT_BASELINE in scripts/ci/conventions.mjs to 0',
      'components/C.tsx: 1 text field(s) with no accessibilityLabel, aria-label or id',
      'components/Gone.tsx: gone or fully labeled; remove it from UNLABELED_INPUT_BASELINE',
    ])
  })

  it('flags a screen no test imports, and a baseline entry that has gained one', () => {
    const dir = fixture({
      'app/(g)/tested.tsx': '',
      'app/(g)/new.tsx': '',
      'app/(g)/old.tsx': '',
      'app/(g)/fixed.tsx': '',
      'app/__tests__/screens.test.tsx':
        "import T from '../(g)/tested'\nimport F from '../(g)/fixed'",
    })
    expect(
      checkScreenTests(dir, ['app/(g)/old.tsx', 'app/(g)/fixed.tsx', 'app/(g)/gone.tsx'])
    ).toEqual([
      'app/(g)/fixed.tsx: now tested; remove it from UNTESTED_SCREEN_BASELINE',
      'app/(g)/new.tsx: no test in app/__tests__ imports it',
      'app/(g)/gone.tsx: gone; remove it from UNTESTED_SCREEN_BASELINE',
    ])
  })

  it('flags day numbers in template names', () => {
    expect(
      dayNumberedNames(['Upper Push/Pull', 'Lower Body - Day 1', 'Day 2: Upper', 'Sunday Mobility'])
    ).toEqual(['Lower Body - Day 1', 'Day 2: Upper'])
  })

  it('flags a second lockfile', () => {
    const dir = fixture({
      'package.json': '{"packageManager":"bun@1.3.5"}',
      'package-lock.json': '{}',
    })
    expect(checkPackageManager(dir)).toEqual(['package-lock.json: use bun (bun.lock) only'])
  })

  it('flags a doc path that does not exist, and skips non-repo paths', () => {
    const dir = fixture({
      'lib/real.ts': '',
      'AGENTS.md':
        'See `lib/real.ts`, `lib/gone.ts`, `~/.claude/x.md`, `owner/repo` and `@types/jest`.',
    })
    expect(checkDocPaths(['AGENTS.md'], dir)).toEqual([
      "AGENTS.md: names `lib/gone.ts`, which doesn't exist",
    ])
  })
})
