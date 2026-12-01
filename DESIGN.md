# Design

Follow this file. Do not open the decisions log to paint a screen. Colour comes from `sportTheme(sport, scheme)` in `lib/sportTokens.ts`, which generates perceptually uniform OKLCH pairs for all 27 seeded sports across `chalkboard` and `whiteboard` (starting from the 3 reference masters `basketball`, `soccer`, and `track`). A paint role that function does not return does not exist.

`lib/directionB.ts` is old copy and not the system.

Paint with the role tokens. A raw hex in a screen is a bug. Electric Blue `#2563EB` is not a role. A phase has no fill. The phase words are Build, Train, and Sharpen. GPP, SPP, and SSP are those same words, in that order.

**Boards & Source of Truth (Founder Decisions 1B + 2B):**
- **27 bespoke parametric sport boards (1B):** Every seeded sport gets its own `(marker, boardSurface)` OKLCH pair and its own parametric playing-surface drawing compiled through the shared `SLOT_TABLE` grammar in `lib/drawingSlots.ts` (`surface`, `marker`, `finish`, `athlete`, optional `ball`) on the shared `0 0 340 700` portrait coordinate system, keeping the 3-leg play route grammar from `lib/originalPlay.ts`.
- **Figma = Design Intent contract; Storybook = Exhaustive Source of Truth (2B):** Figma file `gK252qSTkr3F7wLEyHXFZ6` stays frozen at 6 variable modes (`Basketball`, `Soccer`, `Track` × `Chalkboard`/`Whiteboard`) and 78 canonical reference frames (respecting Figma's 10-mode-per-collection plan cap). Storybook (`@storybook/react-native-web-vite`) is the living, exhaustive 27-sport × 2-scheme workbench for every component, board, and screen, with iOS Simulator spot-checks for native parity.

Season length, price, and the plan after the first game are undecided. Do not write them into a screen.

## Colour roles

`sportTheme` returns these six roles and no others. Each role is a colour (`Token`: OKLCH plus `hex`).

- `marker` — the sport pen. Use it for the route, the athlete dot, the chosen item (a selected day, a selected radio, the active tab), and Program’s scorebug week number. One sport colour on a screen, in those places.
- `boardSurface` — the board surface, the ground of a board screen, and the ground of a play still or a finish strip. It may carry the sport hue.
- `ink` — neutral dark. Words on a whiteboard. The filled-button label on a chalkboard.
- `chalk` — neutral light. Words on a chalkboard. The filled-button label on a whiteboard.
- `button` — the neutral button, the one filled button’s face. On a chalkboard the face is `chalk`. On a whiteboard the face is `ink`.
- `instrumentBackground` — the ground of an instrument screen, and the fill of a sheet.

Words on a screen are `chalk` when `scheme` is `chalkboard` and `ink` when `scheme` is `whiteboard`. Call that pair “the words.” The filled button’s label is the other neutral: `ink` on a chalkboard, `chalk` on a whiteboard.

In the Figma file `gK252qSTkr3F7wLEyHXFZ6`, collection `Sport` (frozen at 6 reference modes), the same colours are bound under shorter names. `board` is `boardSurface`. `instrument` is `instrumentBackground`. `words` is the words pair. `buttonLabel` is the filled button’s label. Those two are aliases of `chalk` and `ink`, not new paint. Modes are `Basketball Chalkboard`, `Basketball Whiteboard`, `Soccer Chalkboard`, `Soccer Whiteboard`, `Track Chalkboard`, and `Track Whiteboard`. Only `marker` and `board` change with the sport. In Tamagui (`tamagui.config.ts`), register only 2 base schemes (`chalkboard`, `whiteboard`) plus 54 minimal 2-key nested sub-themes (`chalkboard_<sportKey>`, `whiteboard_<sportKey>` overriding `marker` and `boardSurface` only — single-segment sport keys with no internal underscores).

## Type roles

Two faces. Do not add another headline face.

- Headline face is Barlow Condensed. Use it for the one Display on a screen, and for the scorebug week number. Decision: lettering is the app’s normal type, with Barlow Condensed headlines. The First Run’s opening seconds may draw a word or two by hand as the board is drawn. That drawing is not a typeface.
- Body face is Plus Jakarta Sans. Recorded from `bodyFont` in `tamagui.config.ts` (`family: 'PlusJakartaSans'`, weights 400, 500, 600, 700). `components/Typography.tsx` sets Title, SectionTitle, Body, Supporting, and Caption to `$body`, which is that font. The files that load the faces are `tamagui.config.ts` and `app/_layout.tsx`.

`$heading` in `tamagui.config.ts` is Bebas Neue. It is the previous display face. Headlines in this system are Barlow Condensed.

Sizes are `TYPE_SCALE` in `lib/typeScale.ts`, in points:

| Role | Face | Size / leading | When to use |
|---|---|---|---|
| Display | Barlow Condensed | 28 / 34 | The one screen title |
| Title | Plus Jakarta Sans Bold | 24 / 30 | A person’s name, or a detail screen’s heading under the title |
| Section | Plus Jakarta Sans SemiBold | 18 / 24 | A group of content on a screen |
| Body | Plus Jakarta Sans | 16 / 24 | Values, rows, and controls |
| Supporting | Plus Jakarta Sans | 14 / 20 | A secondary line under a row or value |
| Caption | Plus Jakarta Sans | 12 / 16 | A nonessential note. Never below 12 |

Numbers the athlete counts (the scorebug, a load, reps, a set index) use tabular figures. In code that is `numeric` in `components/Typography.tsx` (`fontVariant: ['tabular-nums']`).

## Which screen

A board screen answers yes to “is the athlete looking at the play?” Its ground is `boardSurface`. The parametric board renderer is `SportBoard` (`components/board/SportBoard.tsx` + `lib/sportBoards/`), built on the basketball play route grammar in `renderOriginalPlay` from `lib/originalPlay.ts`. The stroke is `marker` at width 2.8. The athlete’s mark is a plain dot filled with `marker` and no number.

An instrument screen’s ground is `instrumentBackground`. One neutral button uses `button`. It has no `svg`, no route, and no court.

| Screen | Class | What to draw |
|---|---|---|
| Splash | Instrument | A static mark. No play. |
| First Run | Board | The play, as the trip. |
| Sport | Instrument | The sport question. No play. |
| First-game date | Instrument | A date. No week-count chips. No play. |
| Days | Instrument | The days question. No play. |
| About | Instrument | The about question. No play. |
| Sign in | Instrument | No play. |
| Save plan | Instrument | No play. |
| Today | Instrument | No play and no scorebug. One heading row: the date on the left and “Week 4” on the right, both Overline, the week tabular. The workout card names no week and draws no week bars. The tab bar opens Program. |
| Program | Board | The scorebug (the week alone), the season as a slider (the play straightened into one line, Build to Sharpen, with no word at its end), and one week card that follows it. The slider and the week card are the one place the phase shows. No court, no total number of weeks, and no "First game". |
| Workout detail | Instrument | The session’s lifts. No play. |
| Exercise detail | Instrument | One lift. No play. |
| Execute | Instrument | The lift, the set, the reps, the load. No court. |
| Set edit | Instrument | A sheet on Execute. No court. |
| Finish strip | Instrument summary, with a strip | The summary ground is `instrumentBackground`. On it, a strip of the first leg on `boardSurface`, one X in the words colour, and Done. Not a full court. Not its own route. |
| History empty | Board | The play already drawn, before the first session. |
| History | Instrument | A session in the list. No play. |
| Check-in | Instrument | No play. |
| Reassessment | Instrument | The result in words. When the athlete moves on from a new phase, the next leg draws on this same screen. That moment is not a second route. |
| Profile | Instrument | No play. |
| Understanding your numbers | Instrument | The expanded section. Not its own route. No play. |
| Training Science | Instrument | No play. Phases are the words Build, Train, Sharpen. |
| Max sheet | Instrument | A sheet on Profile. No play. |
| Settings | Instrument | No play. |
| Paywall | Instrument | A still of the athlete’s play, on the instrument ground. The still’s own ground is `boardSurface`. |
| Landing | Board | The scene is the play. |

Changing sport, days, or the season redraws the First Run play. It does not add a screen. Reaching the first game is a payoff on the play that already exists. What runs after that game is undecided, so do not design it.

Execute and Set edit never get a court. History empty is the only empty state that gets the board.

## The scorebug

Program only. The week, alone: the label “WEEK” in the words, then the number in `marker`, Barlow Condensed at the Display size, tabular, on one baseline. No box, no fill, and no other cell. It is 44pt tall. The component is `Scorebug` in `components/system/Scorebug.tsx`.

- No Phase cell (owner, 2026-11-30: “PHASE · Build 1/3” didn’t explain itself). On Program the phase shows on the season slider and the week card, and nowhere else at the top.
- No Time cell. Season length and the first-game date are undecided.
- Today has no scorebug (owner, 2026-11-30). Its week is words on the date row: “Week 4” in the date’s Overline style, read with the date as one heading (“Wednesday, Nov 25, week 4”).

The label is uppercase Caption with loosened tracking (`letter-spacing: 0.08em`), in the words at 0.72. The number is tabular. It reads as a plain summary (“Week 4.”). The component still takes an `onPress` (a chevron, “Open Program.”) that no screen uses now. Opening Today plays nothing.

Sport and days-a-week are not shown. The First Run’s scorebug is its own component and keeps its cells.

## Button

One filled button is the one action on the screen. A second action is text in the words colour: no fill, no stroke. The names main, line, and quiet are not variants.

The face is `theme.button`. The label is `theme.ink` on a chalkboard and `theme.chalk` on a whiteboard. Height is 48. Radius is 14. A control is at least 44pt tall.

```tsx
const theme = sportTheme('basketball', 'chalkboard')

<button type="button" style={{ background: theme.button.hex, color: theme.ink.hex }}>Log Set</button>
```

```tsx
const theme = sportTheme('basketball', 'chalkboard')

<button style={{ background: theme.marker.hex }}>Log Set</button>
<button style={{ background: '#2563EB' }}>Log Set</button>
```

The second block is wrong. `marker` is the pen. `#2563EB` is Electric Blue. A phase name is never a fill.

A chosen item uses `marker` as a stroke or as the label colour. It does not get a second filled button.

## Not colour roles

Muted text, dividers, the sheet ground, and the tab bar are not tokens. Use the words, or a ground that already exists.

- Muted text is the words at opacity 0.72. Use it for Supporting lines, section labels, and the key in a fact pair. The headline, the filled button’s label, and a number the athlete lifts to stay at full opacity. 0.72 is the secondary opacity in `lib/run3Harness.ts`. On both schemes it stays above 4.5:1 on `boardSurface` and on `instrumentBackground`.
- A divider is a 1px line in the words at opacity 0.72. Same line weight on a board and on an instrument. It is not a gray.
- The sheet ground is `instrumentBackground`. Radius is 16 (`RADIUS_ROLES.sheet` in `lib/spaceScale.ts`). The scrim behind the sheet is not a token: on a chalkboard it is `instrumentBackground` at opacity 0.72, and on a whiteboard it is `ink` at opacity 0.72 (`lib/programHarness.ts`, `lib/run3Harness.ts`). The grab is the words at opacity 0.4.
- The tab bar is not a token. It has no fill of its own. It sits on the screen’s ground. The four tabs are Today, Program, History, and Profile, and only those screens carry them. The active label is `marker`. An inactive label is the words at opacity 0.72. A tab that becomes active settles its icon in from 84% size and 0.72 opacity in 200 ms (strong ease-out, no overshoot, none under Reduce Motion), with one light selection haptic on iOS.

Status is not a colour role. On the drawing, done is an X in the words colour. In a row, done is the word Done in the words colour. Do not paint a status green, and do not invent an amber or a red. Due and missed stay words until a founder nod adds a role to `sportTheme`.

Chalk texture stays at 5% or less. A label that crosses a line gets an opaque halo of `boardSurface`.

## Motion

Durations live on `MOTION` in `lib/motion.ts`.

- Draw-on is 480 ms, ease `cubic-bezier(0.45, 0, 0.25, 1)`, for one leg. The next leg starts after 442 ms. Three legs take 1364 ms.
- A control already on screen is 180 ms, ease `cubic-bezier(0.65, 0, 0.35, 1)`. Repeated feedback stays under 300 ms.
- Reduced motion is 0 ms. The board is already drawn, fades included. `button.press` animation is `none`.
- Bounce is 0.

One quiet move per action. The First Run trip, and the first-game payoff, are the only moments that may run longer than a single leg.

## Instrument screen

Execute is the instrument. Copy these roles. Add no court.

```tsx
const theme = sportTheme('basketball', 'chalkboard')

<main style={{ background: theme.instrumentBackground.hex, color: theme.chalk.hex }}>
  <h2>Execute</h2>
  <p>Back squat</p>
  <p>Set 2 of 4</p>
  <p>6 reps</p>
  <p>135 lb</p>
  <button type="button" style={{ background: theme.button.hex, color: theme.ink.hex }}>Log Set</button>
</main>
```

## Slots

A drawing uses `SLOT_TABLE` in `lib/drawingSlots.ts`. Shared slots are surface, marker, finish, and the athlete dot. The dot is filled with `marker` and has no number. Ball/scoring sports finish by scoring (hoop, goal, endzone, home plate, net) and may show a ball/puck. The ball is the sport's own drawing from `SPORT_BALLS` in `lib/sportMarks.ts`, filled with `words`, with its seams cut out in `boardSurface`. It carries no colour of its own. Non-scoring sports finish on a line (track, pool, mat/floor) or a flag (cross country, golf) and carry no ball (except golf). Track's picker icon is the founder-approved stadium track oval (the shape of `Icon/Sport/Track` in Figma) rather than a hurdle. In the app it is drawn in one colour like every other sport mark (decided 2026-11-29).

## Read aloud

Each board reads aloud as one plain sentence. The drawing is hidden from the screen reader. A marker move is announced once. No answer or status is shown by the drawing alone. Nothing on the drawing is tappable by itself.
