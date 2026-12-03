import fs from 'node:fs'
import path from 'node:path'
import { convexTest } from 'convex-test'
import schema from '../schema'
import { api } from '../_generated/api'
import { convexModules } from '../../jest/convexModules'

const modules = convexModules()
const root = path.resolve(__dirname, '../..')
const setNote = () => (api.gppWorkoutSessions as any).setSessionNote

async function setup(status: 'in_progress' | 'completed' = 'in_progress') {
  const t = convexTest(schema, modules)
  const ids = await t.run(async (ctx) => {
    const now = Date.now()
    const user = (clerkId: string, email: string) =>
      ctx.db.insert('users', { email, name: clerkId, clerkId, role: 'client', createdAt: now })
    const userId = await user('clerk_athlete', 'athlete@example.com')
    await user('clerk_other', 'other@example.com')
    const sportId = await ctx.db.insert('sports', { name: 'Basketball', gppCategoryId: 2 })
    const intakeResponseId = await ctx.db.insert('intake_responses', {
      userId,
      sportId,
      yearsOfExperience: 2,
      preferredTrainingDaysPerWeek: 3,
      assignedGppCategoryId: 2,
      assignedSkillLevel: 'Moderate',
      intakeType: 'initial',
      completedAt: now,
    })
    const userProgramId = await ctx.db.insert('user_programs', {
      userId,
      intakeResponseId,
      gppCategoryId: 2,
      skillLevel: 'Moderate',
      currentPhase: 'GPP',
      currentWeek: 1,
      currentDay: 1,
      phaseStartDate: now,
      createdAt: now,
      updatedAt: now,
    })
    const goblet = await ctx.db.insert('exercises', { name: 'Goblet Squat', slug: 'goblet_squat', tags: ['squat'] })
    const templateId = await ctx.db.insert('program_templates', {
      gppCategoryId: 2,
      phase: 'GPP',
      skillLevel: 'Moderate',
      week: 1,
      day: 1,
      name: 'Lower Body Foundation',
      estimatedDurationMinutes: 40,
      exercises: [
        { exerciseId: goblet, sets: 1, reps: '10', restSeconds: 60, orderIndex: 0, section: 'main' as const },
      ],
    })
    const sessionId = await ctx.db.insert('gpp_workout_sessions', {
      userId,
      templateId,
      userProgramId,
      startedAt: now,
      status,
      ...(status === 'completed' ? { completedAt: now } : {}),
      exercises: [{ exerciseId: goblet, completed: false, skipped: false, sets: [{ completed: false, skipped: false }] }],
    } as any)
    return { sessionId }
  })
  const asAthlete = t.withIdentity({ subject: 'clerk_athlete', email: 'athlete@example.com' })
  const asOther = t.withIdentity({ subject: 'clerk_other', email: 'other@example.com' })
  const stored = () => t.run((ctx) => ctx.db.get(ids.sessionId)) as Promise<any>
  return { t, ids, asAthlete, asOther, stored }
}

describe('probe: setSessionNote', () => {
  it('stores the trimmed note and getById returns it', async () => {
    const { asAthlete, ids } = await setup()
    await asAthlete.mutation(setNote(), { sessionId: ids.sessionId, note: '  left knee felt tight  ' })
    const session: any = await asAthlete.query(api.gppWorkoutSessions.getById, { sessionId: ids.sessionId })
    expect(session?.note).toBe('left knee felt tight')
  })

  it('removes the field for a blank note', async () => {
    const { asAthlete, ids, stored } = await setup()
    await asAthlete.mutation(setNote(), { sessionId: ids.sessionId, note: 'tight' })
    await asAthlete.mutation(setNote(), { sessionId: ids.sessionId, note: '   ' })
    expect((await stored()).note).toBeUndefined()
  })

  it('accepts 500 characters and rejects 501', async () => {
    const { asAthlete, ids, stored } = await setup()
    await asAthlete.mutation(setNote(), { sessionId: ids.sessionId, note: 'x'.repeat(500) })
    expect((await stored()).note).toHaveLength(500)
    await expect(asAthlete.mutation(setNote(), { sessionId: ids.sessionId, note: 'y'.repeat(501) })).rejects.toThrow()
    expect((await stored()).note).toBe('x'.repeat(500))
  })

  it("rejects another athlete and leaves the note alone", async () => {
    const { asAthlete, asOther, ids, stored } = await setup()
    await asAthlete.mutation(setNote(), { sessionId: ids.sessionId, note: 'mine' })
    await expect(asOther.mutation(setNote(), { sessionId: ids.sessionId, note: 'theirs' })).rejects.toThrow()
    expect((await stored()).note).toBe('mine')
  })

  it('rejects a signed-out caller', async () => {
    const { t, ids } = await setup()
    await expect(t.mutation(setNote(), { sessionId: ids.sessionId, note: 'anon' })).rejects.toThrow()
  })

  it('works on a completed session', async () => {
    const { asAthlete, ids, stored } = await setup('completed')
    await asAthlete.mutation(setNote(), { sessionId: ids.sessionId, note: 'done' })
    expect((await stored()).note).toBe('done')
  })

  it('adds SessionNoteSheet, opened from the execution screen, following the sheet conventions', async () => {
    const sheet = path.join(root, 'components/workout/SessionNoteSheet.tsx')
    expect(fs.existsSync(sheet)).toBe(true)
    expect(fs.readFileSync(sheet, 'utf8')).toMatch(/export (function|const) SessionNoteSheet\b/)
    const screen = fs.readFileSync(path.join(root, 'app/(athlete)/workout/execute/[id].tsx'), 'utf8')
    expect(screen).toMatch(/SessionNoteSheet/)
    const c = await import('../../scripts/ci/conventions.mjs')
    expect(c.checkSheets().filter((v: string) => v.includes('SessionNoteSheet'))).toEqual([])
  })
})
