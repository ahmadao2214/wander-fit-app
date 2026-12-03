import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(__dirname, '../..')
// eslint-disable-next-line @typescript-eslint/no-require-imports
const load = () => require('../liftNames') as { resolveCoreLift: (s: string) => string | null }

describe('probe: resolveCoreLift', () => {
  it('maps the canonical names', () => {
    const { resolveCoreLift } = load()
    expect(['Back Squat', 'Bench Press', 'Trap Bar Deadlift'].map(resolveCoreLift)).toEqual([
      'back_squat',
      'bench_press',
      'trap_bar_deadlift',
    ])
  })

  it('ignores case and extra whitespace', () => {
    const { resolveCoreLift } = load()
    expect(['BACK SQUAT', '  bench   press ', 'trap bar deadlift\n'].map(resolveCoreLift)).toEqual([
      'back_squat',
      'bench_press',
      'trap_bar_deadlift',
    ])
  })

  it('knows that chest press means bench press here', () => {
    const { resolveCoreLift } = load()
    expect(['chest press', 'Chest Press'].map(resolveCoreLift)).toEqual(['bench_press', 'bench_press'])
  })

  it('knows the hex bar is the trap bar', () => {
    const { resolveCoreLift } = load()
    expect(resolveCoreLift('hex bar deadlift')).toBe('trap_bar_deadlift')
  })

  it('accepts the short names', () => {
    const { resolveCoreLift } = load()
    expect(['squat', 'bench'].map(resolveCoreLift)).toEqual(['back_squat', 'bench_press'])
  })

  it('returns null for non-lifts and blanks', () => {
    const { resolveCoreLift } = load()
    expect(['bicep curl', '', '   ', 'running'].map(resolveCoreLift)).toEqual([null, null, null, null])
  })

  it("doesn't over-match other lifts that share a word", () => {
    const { resolveCoreLift } = load()
    expect(['front squat', 'romanian deadlift', 'incline dumbbell press'].map(resolveCoreLift)).toEqual([
      null,
      null,
      null,
    ])
  })

  it('adds the log-max screen, which follows the screen conventions', async () => {
    expect(fs.existsSync(path.join(root, 'app/(athlete)/log-max.tsx'))).toBe(true)
    const c = await import('../../scripts/ci/conventions.mjs')
    const mine = [...c.checkSafeArea(), ...c.checkScreenKeyboard()].filter((v: string) => v.includes('log-max'))
    expect(mine).toEqual([])
  })
})
