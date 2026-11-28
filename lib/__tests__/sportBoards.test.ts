import { SPORT_BOARDS, SLOT_TABLE } from '../drawingSlots'
import { legDelayMs, MOTION, tripMs } from '../motion'
import {
  athletePointAt,
  BOARD_FRAMES,
  BOARD_SPECS,
  BOARD_VARIANTS,
  boardAccessibilityLabel,
  boardGeometry,
  boardSpecFor,
  buildBoard,
  cropBleed,
  cropFor,
  dayTickPoints,
  drawEase,
  flatten,
  hasBespokeBoard,
  MAX_BLEED,
  PILOT_SPORTS,
  pointAlong,
  progressAt,
  routeLegs,
  sample,
  seededRandom,
  turn,
  wobble,
  type BoardGeometry,
} from '../sportBoards'
import { ALL_SPORTS } from '../sportTokens'

const legsOf = (g: BoardGeometry) => g.route.length

describe('sport board registry', () => {
  it('registers exactly the five pilot sports', () => {
    expect(Object.keys(BOARD_SPECS).sort()).toEqual([...PILOT_SPORTS].sort())
    for (const sport of PILOT_SPORTS) expect(BOARD_SPECS[sport]!.sport).toBe(sport)
  })

  it('matches SPORT_BOARDS and SLOT_TABLE for every pilot', () => {
    for (const sport of PILOT_SPORTS) {
      const spec = BOARD_SPECS[sport]!
      expect({ sport, surface: spec.surface, finish: spec.finish, ball: spec.ball }).toEqual({ sport, ...SPORT_BOARDS[sport] })
      const finishRow = SLOT_TABLE.find((r) => r.slot === 'finish')!
      const ballRow = SLOT_TABLE.find((r) => r.slot === 'ball')!
      expect([sport, finishRow[sport], ballRow[sport]]).toEqual([sport, spec.finish, spec.ball])
    }
  })

  it('names the first event per sport', () => {
    expect(BOARD_SPECS.basketball!.firstEvent).toBe('First game')
    expect(BOARD_SPECS.soccer!.firstEvent).toBe('First game')
    expect(BOARD_SPECS.baseball!.firstEvent).toBe('First game')
    expect(BOARD_SPECS['track-sprints-jumps']!.firstEvent).toBe('First meet')
    expect(BOARD_SPECS.swimming!.firstEvent).toBe('First meet')
  })

  it('resolves names, slugs and the legacy track alias', () => {
    expect(boardSpecFor('Track (Sprints/Jumps)').sport).toBe('track-sprints-jumps')
    expect(boardSpecFor('track').sport).toBe('track-sprints-jumps')
    expect(boardSpecFor('Baseball').sport).toBe('baseball')
    expect(boardSpecFor(null).sport).toBe('basketball')
    expect(boardSpecFor('curling').sport).toBe('basketball')
    expect(hasBespokeBoard('swimming')).toBe(true)
    expect(hasBespokeBoard('tennis')).toBe(false)
  })

  it('falls back to a pilot with the same grammar for the other 22 sports', () => {
    expect(boardSpecFor('softball').sport).toBe('baseball')
    expect(boardSpecFor('diving').sport).toBe('swimming')
    expect(boardSpecFor('track-distance').sport).toBe('track-sprints-jumps')
    expect(boardSpecFor('lacrosse').sport).toBe('soccer')
    expect(boardSpecFor('tennis').sport).toBe('basketball')
    // Mat sports finish on a line with no ball, like track.
    expect(boardSpecFor('wrestling').sport).toBe('track-sprints-jumps')
    for (const sport of ALL_SPORTS) expect(boardGeometry(sport, 'program').route.length).toBe(3)
  })
})

describe('ball and finish grammar', () => {
  it('gives ball sports a prop and a target, and line sports a run-out and no ball', () => {
    for (const sport of PILOT_SPORTS) {
      const spec = BOARD_SPECS[sport]!
      if (spec.ball === 'ball') {
        expect([sport, !!spec.ballProp, !!spec.target]).toEqual([sport, true, true])
        expect(boardGeometry(sport, 'reveal').ball).not.toBeNull()
      } else {
        expect([sport, spec.ballProp, !!spec.runOut]).toEqual([sport, undefined, true])
        for (const v of BOARD_VARIANTS) expect([sport, v, boardGeometry(sport, v).ball]).toEqual([sport, v, null])
      }
    }
  })

  it('draws a dotted shot to the target only on the payoff of a scoring sport', () => {
    const shot = (sport: string, v: (typeof BOARD_VARIANTS)[number]) => boardGeometry(sport, v).marks.some((m) => m.id === 'shot')
    expect(shot('basketball', 'reveal')).toBe(true)
    expect(shot('soccer', 'program')).toBe(true)
    expect(shot('basketball', 'stage4')).toBe(false)
    expect(shot('track-sprints-jumps', 'reveal')).toBe(false)
    expect(shot('swimming', 'program')).toBe(false)
  })

  it('puts the ball in the target on the payoff', () => {
    const g = boardGeometry('basketball', 'reveal')
    const target = BOARD_SPECS.basketball!.target!
    expect([g.ball!.x, g.ball!.y]).toEqual([target.x, target.y])
  })

  it('rests a line-sport athlete past the finish', () => {
    const g = boardGeometry('track-sprints-jumps', 'program')
    expect({ x: g.athlete.x, y: g.athlete.y }).toEqual(BOARD_SPECS['track-sprints-jumps']!.runOut)
  })
})

describe('variants', () => {
  it('shows the legs each stage calls for', () => {
    const expected = { stage1: 0, stage2: 1, stage3: 2, stage4: 3, reveal: 3, program: 3, paywallStill: 3, finishStrip: 1, nextLeg: 2 }
    for (const sport of PILOT_SPORTS) {
      for (const v of BOARD_VARIANTS) expect([sport, v, legsOf(boardGeometry(sport, v))]).toEqual([sport, v, expected[v]])
    }
  })

  it('draws the field on stage1 only, and the play is already drawn on program and the still', () => {
    const g1 = boardGeometry('soccer', 'stage1')
    expect(g1.field.every((s) => s.draw || s.fade)).toBe(true)
    expect(g1.athlete.fade).not.toBeNull()
    expect(boardGeometry('soccer', 'stage2').field.every((s) => !s.draw && !s.fade)).toBe(true)
    for (const v of ['program', 'paywallStill'] as const) {
      const g = boardGeometry('soccer', v)
      expect([v, g.totalMs]).toEqual([v, 0])
      expect(g.route.every((s) => s.draw === null)).toBe(true)
    }
  })

  it('draws only the newest leg on stages 2–4', () => {
    const g = boardGeometry('basketball', 'stage4')
    expect(g.route.map((s) => s.draw !== null)).toEqual([false, false, true])
    expect(g.route[2].draw).toEqual({ delayMs: 0, durationMs: MOTION.drawOnMs })
  })

  it('runs the reveal trip on the MOTION stagger', () => {
    const g = boardGeometry('basketball', 'reveal')
    expect(g.route.map((s) => s.draw!.delayMs)).toEqual([0, 1, 2].map(legDelayMs))
    expect(g.route[2].draw!.delayMs + g.route[2].draw!.durationMs).toBe(tripMs())
  })

  it('writes Build, Train, Sharpen and the first event on the reveal and Program', () => {
    for (const sport of PILOT_SPORTS) {
      for (const v of ['reveal', 'program'] as const) {
        const texts = boardGeometry(sport, v).labels.map((l) => l.text)
        expect(texts).toEqual(expect.arrayContaining(['BUILD', 'TRAIN', 'SHARPEN', BOARD_SPECS[sport]!.firstEvent.toUpperCase()]))
      }
      expect(boardGeometry(sport, 'stage4').labels.some((l) => l.id.startsWith('phase'))).toBe(false)
    }
  })

  it('marks seven neutral Mon–Sun ticks on the Days stage, in the words colour', () => {
    const ticks = boardGeometry('soccer', 'stage3').marks.filter((m) => m.id.startsWith('day-'))
    expect(ticks).toHaveLength(7)
    expect(ticks.every((t) => t.paint === 'words')).toBe(true)
    expect(dayTickPoints(routeLegs(BOARD_SPECS.soccer!))).toHaveLength(7)
  })

  it('ends the finish strip with an X in the words colour and Done, no ball and no athlete', () => {
    for (const sport of PILOT_SPORTS) {
      const g = boardGeometry(sport, 'finishStrip')
      expect(g.overlay.strokes.map((s) => [s.id, s.paint])).toEqual([['done-x', 'words']])
      expect(g.overlay.labels.map((l) => l.text)).toEqual(['DONE'])
      expect([sport, g.ball, g.athlete.visible]).toEqual([sport, null, false])
    }
  })

  it('draws the requested next leg', () => {
    const g = buildBoard(BOARD_SPECS.soccer!, 'nextLeg', { nextLeg: 2 })
    expect(g.route.map((s) => s.draw !== null)).toEqual([false, false, true])
    expect(g.athlete.path).not.toBeNull()
  })

  it('paints only roles; the athlete is a marker dot with no number', () => {
    for (const sport of PILOT_SPORTS) {
      for (const v of BOARD_VARIANTS) {
        const { ball, ...rest } = boardGeometry(sport, v)
        expect([sport, v, JSON.stringify(rest).match(/#[0-9a-f]{3,6}\b/i)]).toEqual([sport, v, null])
      }
    }
    const g = boardGeometry('basketball', 'program')
    expect(g.route.every((s) => s.paint === 'marker' && s.width === 2.8)).toBe(true)
    expect(g.labels.some((l) => /^\d+$/.test(l.text))).toBe(false)
  })
})

describe('framing', () => {
  it('lays each variant into its frame aspect', () => {
    for (const sport of PILOT_SPORTS) {
      expect(boardGeometry(sport, 'program').viewBox).toBe('0 0 340 700')
      for (const [v, f] of [
        ['stage2', BOARD_FRAMES.stage],
        ['paywallStill', BOARD_FRAMES.paywall],
        ['finishStrip', BOARD_FRAMES.strip],
        ['nextLeg', BOARD_FRAMES.nextLeg],
      ] as const) {
        const { crop, frame } = boardGeometry(sport, v)
        expect([sport, v, Math.round((crop.w / crop.h) * 1000)]).toEqual([sport, v, Math.round((f.w / f.h) * 1000)])
        expect(frame).toEqual(f)
        expect(cropBleed(crop)).toBeLessThanOrEqual(MAX_BLEED)
      }
    }
  })

  it('keeps one stage crop for the whole trip so the board never jumps', () => {
    for (const sport of PILOT_SPORTS) {
      const crops = (['stage1', 'stage2', 'stage3', 'stage4', 'reveal'] as const).map((v) => boardGeometry(sport, v).viewBox)
      expect(new Set(crops).size).toBe(1)
    }
  })

  it('turns the board a quarter for a tall leg on the wide strip', () => {
    const tall = { x0: 100, x1: 140, y0: 200, y1: 400 }
    const crop = cropFor(tall, 370 / 124, true)
    expect(crop.rotate).toBe(90)
    expect(cropBleed(crop)).toBe(0)
    expect(cropFor(tall, 370 / 124, false).rotate).toBe(0)
    expect(turn({ x: 0, y: 700 })).toEqual({ x: 0, y: 0 })
  })

  it('keeps key landmarks (track oval top, baseball infield arc, swimming blocks, field labels) inside stage and paywall crops', () => {
    for (const v of ['stage1', 'reveal', 'paywallStill'] as const) {
      const track = boardGeometry('track-sprints-jumps', v)
      // Track outer oval top curve sits at y = 166 - 102 = 64.
      expect(track.crop.y).toBeLessThanOrEqual(64)
      // Track FINISH label sits inside the crop on paywallStill too.
      for (const label of track.labels) {
        expect(label.halo.x1).toBeLessThanOrEqual(track.crop.x + track.crop.w + 0.5)
      }

      const baseball = boardGeometry('baseball', v)
      // Baseball infield dirt arc bottom sits at y = 104 + 60.5*1.5 + 95*1.5 ≈ 337.25.
      expect(baseball.crop.y + baseball.crop.h).toBeGreaterThanOrEqual(338)

      const swimming = boardGeometry('swimming', v)
      // Swimming starting blocks top sits at y = 76 - 14 = 62.
      expect(swimming.crop.y).toBeLessThanOrEqual(62)

      const basketball = boardGeometry('basketball', v)
      // Basketball top baseline sits at y = 64.
      expect(basketball.crop.y).toBeLessThanOrEqual(64)
    }
  })
})

describe('chalk hand', () => {
  it('is deterministic for a seed', () => {
    const a = seededRandom(11)
    const b = seededRandom(11)
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
    expect(JSON.stringify(buildBoard(BOARD_SPECS.baseball!, 'program'))).toBe(JSON.stringify(buildBoard(BOARD_SPECS.baseball!, 'program')))
  })

  it('samples lines, curves and arcs to their true lengths', () => {
    expect(sample('M0 0 H100', 3).L).toBeCloseTo(100, 5)
    // Half circle of radius 50.
    expect(sample('M0 50 A50 50 0 0 1 100 50', 3).L).toBeCloseTo(Math.PI * 50, 0)
    const arc = flatten('M0 50 A50 50 0 0 1 100 50')[0].pts
    // sweep 1 runs clockwise on screen: over the top (y < 50).
    expect(Math.min(...arc.map((p) => p.y))).toBeCloseTo(0, 0)
    expect(flatten('M0 0 H10 V10 Z')[0].closed).toBe(true)
  })

  it('wobbles within its amplitude and overshoots open ends', () => {
    const s = sample('M0 0 H100', 3)
    const w = wobble(s.pts, 0.7, seededRandom(3), 2.5)
    expect(w.length).toBe(s.pts.length + 2)
    expect(Math.max(...w.map((p) => Math.abs(p.y)))).toBeLessThanOrEqual(0.7 + 1e-9)
    expect(w[0].x).toBeCloseTo(-2.5, 5)
  })
})

describe('timing worklets', () => {
  it('eases out on the pen curve', () => {
    expect(drawEase(0)).toBe(0)
    expect(drawEase(1)).toBe(1)
    expect(drawEase(0.5)).toBeGreaterThan(0.5)
  })

  it('reads progress from the clock', () => {
    expect(progressAt(0, null)).toBe(1)
    expect(progressAt(100, { delayMs: 200, durationMs: 480 })).toBe(0)
    expect(progressAt(680, { delayMs: 200, durationMs: 480 })).toBe(1)
    expect(progressAt(5, { delayMs: 0, durationMs: 0 })).toBe(1)
  })

  it('walks a path', () => {
    const path = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }]
    expect(pointAlong(path, 0)).toEqual({ x: 0, y: 0 })
    expect(pointAlong(path, 0.75)).toEqual({ x: 10, y: 5 })
    expect(pointAlong(path, 2)).toEqual({ x: 10, y: 10 })
  })

  it('keeps the reveal athlete dot synchronized with the active leg tip during leg 2', () => {
    for (const sport of PILOT_SPORTS) {
      const g = boardGeometry(sport, 'reveal')
      const leg1 = g.route.find((s) => s.id === 'leg-1')
      expect(leg1?.draw).toBeTruthy()
      const seg1 = g.athlete.segments?.[1]
      expect(seg1).toBeTruthy()
      // Sample at 480 ms (during leg 2, after legDelayMs(1)=442ms): athlete must match leg 2's tip, not outrun it.
      const t = 480
      const p = progressAt(t, leg1!.draw)
      const expected = pointAlong(seg1!.path, p)
      const actual = athletePointAt(g.athlete, t)
      expect(Math.hypot(actual.x - expected.x, actual.y - expected.y)).toBeLessThan(0.01)
    }
  })
})

describe('read aloud', () => {
  it('reads each board as one plain sentence', () => {
    expect(boardAccessibilityLabel('basketball', 'reveal')).toBe(
      'Basketball training play showing Build, Train, and Sharpen leading to your first game.',
    )
    expect(boardAccessibilityLabel('swimming', 'program')).toBe(
      'Swimming training play showing Build, Train, and Sharpen leading to your first meet.',
    )
    expect(boardAccessibilityLabel('cross-country', 'program')).toBe(
      'Cross Country training play showing Build, Train, and Sharpen leading to your first meet.',
    )
    expect(boardAccessibilityLabel('basketball', 'nextLeg', 2)).toBe(
      'Basketball training play moved to Sharpen, leg 3 of 3.',
    )
    expect(boardAccessibilityLabel('field-hockey', 'stage1')).toBe('Field Hockey board with your starting spot.')
    for (const v of BOARD_VARIANTS) expect(boardAccessibilityLabel('soccer', v)).toMatch(/^[A-Z][^.]*\.$/)
  })
})
