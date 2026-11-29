import {
  groupHistoryWeeks,
  historySummary,
  sessionMinutes,
  toHistorySessions,
  type HistorySessionRow,
} from '../historyScreen'

const row = (overrides: Partial<HistorySessionRow>): HistorySessionRow => ({
  _id: 's1',
  // Wed Nov 25 2026, 9am local
  startedAt: new Date(2026, 10, 25, 9).getTime(),
  status: 'completed',
  templateName: 'Lower Body Foundation',
  templateSnapshot: { name: 'Lower Body Foundation', phase: 'GPP' },
  totalDurationSeconds: 45 * 60,
  ...overrides,
})

// Thu Nov 26 2026, noon local: the week runs Mon Nov 23 to Sun Nov 29
const NOW = new Date(2026, 10, 26, 12)

describe('sessionMinutes', () => {
  it('rounds down to whole minutes, at least 1', () => {
    expect([sessionMinutes(45 * 60 + 59), sessionMinutes(30), sessionMinutes(0), sessionMinutes(undefined)]).toEqual([
      45,
      1,
      null,
      null,
    ])
  })
})

describe('toHistorySessions', () => {
  it('maps a finished session to the row History shows', () => {
    expect(toHistorySessions([row({})])).toEqual([
      {
        id: 's1',
        name: 'Lower Body Foundation',
        dateLabel: 'Wed, Nov 25',
        minutes: 45,
        phase: 'Build',
        status: 'done',
      },
    ])
  })

  it('leaves out a session still in progress', () => {
    expect(toHistorySessions([row({ status: 'in_progress' })])).toEqual([])
  })

  it('reads an abandoned session as not finished', () => {
    expect(toHistorySessions([row({ status: 'abandoned' })])[0].status).toBe('not-finished')
  })

  it('falls back to the template name and phase when there is no snapshot', () => {
    const [session] = toHistorySessions([
      row({ templateSnapshot: undefined, templateName: 'Upper Push/Pull', phase: 'SSP' }),
    ])
    expect([session.name, session.phase]).toEqual(['Upper Push/Pull', 'Sharpen'])
  })

  it('leaves the phase off when neither the snapshot nor the template has one', () => {
    expect(toHistorySessions([row({ templateSnapshot: null, phase: undefined })])[0].phase).toBeNull()
  })

  it('sorts newest first', () => {
    const ids = toHistorySessions([
      row({ _id: 'old', startedAt: new Date(2026, 10, 20).getTime() }),
      row({ _id: 'new', startedAt: new Date(2026, 10, 25).getTime() }),
    ]).map((s) => s.id)
    expect(ids).toEqual(['new', 'old'])
  })
})

describe('groupHistoryWeeks', () => {
  it('groups by Monday-to-Sunday week: This week, Last week, then Week of a Monday', () => {
    const weeks = groupHistoryWeeks(
      [
        row({ _id: 'mon', startedAt: new Date(2026, 10, 23, 8).getTime() }),
        row({ _id: 'wed', startedAt: new Date(2026, 10, 25, 8).getTime() }),
        row({ _id: 'sun', startedAt: new Date(2026, 10, 22, 20).getTime() }),
        row({ _id: 'old', startedAt: new Date(2026, 10, 11, 8).getTime() }),
      ],
      NOW,
    )
    expect(weeks.map((w) => [w.label, w.sessions.map((s) => s.id)])).toEqual([
      ['This week', ['wed', 'mon']],
      ['Last week', ['sun']],
      ['Week of Nov 9', ['old']],
    ])
  })

  it('has no weeks with no finished sessions', () => {
    expect(groupHistoryWeeks([row({ status: 'in_progress' })], NOW)).toEqual([])
  })
})

describe('historySummary', () => {
  it('states workouts done and weeks on plan from two up', () => {
    expect(historySummary({ daysCompleted: 15, weeksOnPlan: 2 }, 15)).toBe('15 workouts done · 2 weeks on plan')
    expect(historySummary({ daysCompleted: 4, weeksOnPlan: 1 }, 4)).toBe('4 workouts done')
  })

  it('counts the rows before the first finished workout', () => {
    expect(historySummary({ daysCompleted: 0, weeksOnPlan: 0 }, 1)).toBe('1 workout logged')
    expect(historySummary(null, 3)).toBe('3 workouts logged')
  })
})
