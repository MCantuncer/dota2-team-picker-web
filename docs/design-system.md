# Design system

This is the site's one design system. Every screen, component and email follows it.

- **Values live in code.** Tokens and shared classes are in `src/app/globals.css`. That file is the single source of
  truth: change a value there, never in a component.
- **The browsable reference** (tokens, type, components with live previews) is the Design System artifact:
  https://claude.ai/artifact/SS5UPqgKyMUEyUr79g6t1m. It mirrors `globals.css`; when a token or class changes here,
  update the artifact in the same piece of work.
- **The full specs** behind it (audit, sizes per component, flows, the draft screen wireframe) are the designer notes
  this system was built from. This page is the short version a contributor needs.

## Principles

1. **Calm and serious (direction C, "Codex").** A warm near black page, hairlines and space instead of boxes, one
   dimmed hero render per page, real hero, item and ability art. No all-caps text (capitalisation rule under Writing) and no
   wide letter spacing. Nothing that would fit on a League tool (tier badges, candy colours, pill chips).
2. **The portrait is the hero.** Heroes are shown by their art first. Names are the backup and are never truncated.
3. **Colour is a signal.** Radiant green means your side, Dire red the enemy, copper means focus, selected or "do
   this", amber means risk. Everything else is warm grey. No rainbow or per-item colours, no per-position colours.
4. **Thirty seconds, one input.** On the pick path: one focused field, Enter to commit, Tab to move, results on every
   keystroke. No modal, spinner or confirm dialog; offer Undo instead.
5. **One grid, one rhythm.** 4px base, three control heights, four radii, one type scale. Edges line up on the page
   column.
6. **Hierarchy by size, not chrome.** What matters now is the biggest and brightest thing. Secondary material steps
   down in size and to `text-muted`; it does not get another box.
7. **Respect the expert.** Short plain words ("Banned", "My team"). Never explain the game, only our own behaviour.

Not allowed: neon glow, fake metal, angled "gamer" shapes, purple gradients, emoji, Valve logos or layouts copied one
to one.

## Colour tokens

Use them as Tailwind utilities (`bg-surface`, `text-muted`, `border-line`, `ring-accent`) or as `var(--name)` in
`globals.css`. Never write a raw hex value or a Tailwind palette colour (`zinc-800`, `red-500`) in a component.

| Token | Use |
|---|---|
| `bg` | Page background, flat |
| `surface` | Cards and panels, menus |
| `raised` | Fields, nested blocks, chips, hovered rows |
| `hover`, `hover-strong` | Hover fills; `hover-strong` only for secondary button hover |
| `line`, `line-strong`, `line-hover` | Card borders, control borders, hovered control borders |
| `line-control` | The outline of an empty slot (`CutOutline`) |
| `frame-edge` | The lit 1px edge of a Lane Cut frame |
| `stage` | The stage light behind a hero render (`.hero-stage`). A gradient, so `var(--stage)` only |
| `lane-line` | The Team Plan's mid lane and the ring of an open node (`.lane-spine`, `.lane-node-open`) |
| `fg` | Main text |
| `muted` | The one grey for text: secondary text, labels, captions, placeholders |
| `subtle` | Off states and small marks only: an unchosen position digit, a passed option, a hover outline, the tick on a bar. Never a tone for text you read (`text-subtle` fails the build) |
| `accent`, `accent-hover`, `accent-bright`, `accent-deep` | Copper: focus ring, primary button, the recommended answer, selected underline |
| `accent-tint` | Fill behind a selected or "best" item |
| `on-accent` | Text on a copper fill |
| `radiant`, `radiant-strong`, `radiant-tint` | Your team: label text, bars and borders, column wash |
| `dire`, `dire-strong`, `dire-tint` | Enemy, errors: label text, bars and borders, column wash |
| `warn`, `warn-tint` | Risk only, such as "Gamble: Anti-Mage still available" |
| `danger`, `danger-hover`, `on-strong` | Solid fill for the final step of an action that can't be undone, and its text |
| `ban` | Ban slash and outline on greyed portraits. Never text |
| `attr-str`, `attr-agi`, `attr-int`, `attr-uni` | 12px attribute glyphs only, always next to the word |
| `rank-0` to `rank-7` | Rank badge ramp, Herald to Immortal |
| `steam`, `steam-hover` | The Steam sign-in button only |
| `scrim` | The dim over the page around a Page Tour's lit control. Nothing else |

`radiant-strong` and `dire-strong` are for borders and bars, never text. Never rely on red and green alone: pair them
with a label, a position or the column they sit in.

## Type

One family: Geist, for all text and titles (`font-sans`; `font-heading` is the same face). Titles are 600 with tight
tracking (-0.02em). Never `uppercase`, never wide tracking. All numbers use tabular figures.

| Style | Class | Use |
|---|---|---|
| Display 40/40 | `text-2xl font-semibold` | The one big number or name of a page: the best pick's score, the landing headline |
| Page title 28/32 | `.page-title` | One per page |
| Stat 28/32 | `text-xl font-semibold` | A score or count that leads its card |
| Section title 20/24 | `.section-title` | Panel and column headings |
| Hero name 20/26 | `text-lg font-semibold` | Hero name on a suggestion, member name |
| Lead 16/24 | `text-base` | A card's opening line, large controls |
| Body 14/21 | (default), `text-sm` | Default text, reasons, helper text, form labels, buttons and fields |
| Number 14/20 | `.num` | Scores, win rates, counts |
| Label 12/16 | `.label-caps` | Field and group labels (never caps; the class name is historical) |
| Micro 12/16 | `.micro`, `text-xs` | Key hints, position digits, badges, "+N" |

Six sizes and no others: 12, 14, 16, 20, 28 and 40 px, as `text-xs`, `text-sm`, `text-base`, `text-lg`, `text-xl` and
`text-2xl`. They are set in `globals.css`, which clears Tailwind's own sizes, so `text-3xl` and up set nothing. No
arbitrary sizes (`text-[13px]`). `src/app/type-scale.test.ts` fails on a size outside the scale. No `font-mono`: digits
use `.num` or `.micro`. Percentages have one decimal (`54.1%`); gaps are signed with a real minus sign (`+2.1`, `−3.4`).

## Spacing, radius, elevation

- **Spacing** on a 4px base. Panels and cards: 20 padding (`p-5`), 24 on big cards (`p-6`), 20 between blocks in a
  card (`gap-5`). 16 between cards (`gap-4`), 24 between page sections (`gap-6`), 10 between reason lines
  (`gap-2.5`), 8 between side by side buttons and chips (`gap-2`), 4 between portraits. A face inline in a sentence
  gets room around it (`ml-1`, `gap-2`). 16 phone gutter, 24 from 640px, 32 page top padding, 48 page bottom. Rows
  are `px-4 py-3`. Use `gap` on flex and grid, not margins between siblings.
- **Corners**: `rounded-xl` (12) panels, cards and menus, `rounded-lg` (8) buttons, fields and tiles, `rounded-md` (6)
  icons, chips, badges and anything else that holds text or art, down to a count badge. `rounded-xs` (2) is for
  marks only: bars, ticks, legend squares, pips. `.card`, `.btn`, `.field` and `.lane-seg` already have them.
  `rounded-full` only for avatars, status dots and the green You pill. Hero frames use the Lane Cut instead. Bare
  `rounded`, `rounded-sm` and sizes in brackets are not used, and `corner-scale.test.ts` fails the build if one
  comes back. A flag has no box at all (see Flags).
- **Elevation**: page, then `.card` (one level, never a card inside a card), then `raised` blocks inside a card, then
  menus and toasts on `surface` with a `line-strong` border and a shadow. A selected item gets a copper underline or
  edge, not a shadow. Prefer hairline rows (`border-t border-line`) over cards.

## Shared classes

| Class | What |
|---|---|
| `page` | The page column. Header, footer and every page use it so edges line up |
| `.btn` + `.btn-primary`, `.btn-secondary`, `.btn-ghost` | Buttons. One primary per region |
| `.btn-sm`, `.btn-lg` | 32px and 44px buttons (default 36px) |
| `.btn-icon` | Square ghost button with one 16px icon; needs `aria-label` |
| `.btn-danger-quiet` | Destructive action that is not the final step ("Remove" in a menu) |
| `.btn-danger` | The final step of something that can't be undone. One on screen, small size. Prefer Undo |
| `.field`, `.field-lg` | Inputs and selects, 36px and 44px. `aria-invalid="true"` shows the error ring |
| `.card` | A quiet panel: hairline border, flat fill. Use only where rows and space are not enough |
| `.section-title`, `.page-title`, `.label-caps`, `.num`, `.micro` | Type styles above |
| `.kbd` | Key hint (`Enter`, `Tab`, `Esc`). Show the key next to every keyboard action |
| `.notice` + `.notice-error`, `-warn`, `-done` | Page or panel message; edge colour and icon carry the meaning |
| `.row-link` | Makes a whole row or card one click target: on the row's main link (the name); the row is `relative`, buttons inside it add `relative z-10`. See Links below |
| `.stack-banner` + `.stack-render` | A Stack's head: surface with faint Radiant and Dire corners and a hairline split, and one hero render on the right with a round fade (so spell effects in a render's corners drop away). One per page. The line over the name is flags (Your Stack, Owner, Manager, Open to Requests), each with its own symbol |
| `.lane-cut`, `.lane-cut-enemy`, `.lane-cut-you`, `.hero-stage` | The Lane Cut hero frame, its Dire edge, the green edge of the player's own hero, and the stage behind a render. Use them through the components in Lane Cut Frame below |
| `.lane-seg` + `.lane-seg-sm` | The site's one segmented control: a group of plain buttons, the chosen one (`aria-pressed`) takes the grey Lane Cut. `.lane-seg` (32px tabs) for a switch that stands alone: view tabs, Win Rate or Pick Rate, Sort, Build Role, the Skill Order view. `.lane-seg-sm` (26px tabs) for a row of settings: Plan For, Role, Rank, the side switch, a filter. `.is-radiant` and `.is-dire` colour a side switch. A button with an icon adds `inline-flex items-center gap-2`; on a phone a wide switch tightens with `max-sm:[&>button]:px-3`. There is no other switch look |
| `.lane-digits` + `.lane-digit` | Position digits under a hero on a rail: the chosen one (`aria-checked`) is a small Lane Cut tile, a guess (`data-guess`) is dashed |
| `.lane-spine` + `.lane-node` | The Team Plan's mid lane: one bright line through the position cards, a node per card. `.lane-node-open` is a ring, `.lane-node-done` filled (picked), `.lane-node-now` the copper dot, only for Pick First |
| `.lane-check` | Lane Mark, our on/off checkbox (`<input type="checkbox" className="lane-check">` inside its `<label>`): a tile with the mid lane that lights copper with the logo dot when on. For settings that apply at once, never for a list of choices |
| `.tour-button`, `.tour-dot`, `.tour-ring`, `.tour-tip`, `.tour-sheet` | The Page Tour: the ? button and its unseen dot, the lit ring, the tip card and its phone sheet. Use them through `PageTour`, see Page Tour below |

Reuse these before writing a new style. If a screen needs something new, add it here and to `globals.css` as a token
or class in its own small PR, then use it.

## Page Opening

A reading page opens with the Stage, `PageStage` (`src/components/page-stage.tsx`), and says its finding first:

- **Name line**: the page's name in 14px semibold with short facts beside it (the patch number in copper, the day, how many
  games the numbers come from).
- **Title**: the finding, calculated from the page's data on every load and Title Cased ("Meepo Leads Mid at
  57.0%"). It is the `h1`; the page's name is read before it for screen readers. 40px from `sm`, 28px on a phone.
  Never a typed slogan: if the data cannot back a finding, the title falls back to what the page is.
- **Line**: one or two sentences with the numbers behind the title.
- **Hero**: the render of the hero the title names, dimmed (`HeroRender`), on the right from `lg`. Below `lg` it is a
  faint backdrop that fades out at the section's foot. One per page. A title that names no hero keeps no empty room
  for one.
- **Figure**: a page whose finding names no hero passes its own `figure` instead. It stands on the right from `md`
  and, being data, moves under the text below that, never behind it.
- **Button**: at most one main button (`actions`), under the line.
- **Corner button**: a small button such as the page tour goes in `aside`. It has its own column beside the name
  line, so the facts wrap beside it, and from `lg` it sits in the page's corner above the hero.

Meta is on the Stage (`metaVerdict` in `src/lib/meta-verdict.ts` writes its title for the chosen Role and Rank), and
so is Proof: its question is the name line and its title the answer (`proofVerdict` in `src/lib/proof.ts`: "Yes, by
5.1 Points", "No, by ..." or "Too Close to Call" when the margin crosses zero). Draft keeps its compact working head
and Home its landing layout.

The player's own pages open the same way. My Heroes names the pool hero they played most in six months
(`poolVerdict` in `src/lib/pool-verdict.ts`); its Stage is `PoolStage`, which reads the lists as they are on screen,
so the title, the facts and the hero change with every add or remove. Your Profile names the Best Hero of the
chosen period (`profileVerdict` in `src/lib/profile-verdict.ts`), with the rank and the period as its facts; the
player's Steam name sits under the line in place of a main button.

Your Games counts the wins of the last 14 days and names the hero played most (`gamesVerdict` in
`src/lib/games-verdict.ts`); a Back button and the tour button sit in a row above its Stage, as on a Stack page.
Friends speaks about the friend who is open: the win rate together and the hero the player wins on most beside them
(`friendsVerdict` in `src/lib/friends-verdict.ts`). The friend link is its control, and below the desktop layout the
Stage steps aside while a friend's detail is open.

## Sections

The site has four sections, and every signed-in page shows them: **Draft**, **You** (Heroes, Games, Profile),
**Meta** (This Patch, Do Our Picks Win?) and **Team** (Friends, Stacks). They are listed once, in
`src/components/sections.ts`; a new page joins a section there and nowhere else.

- **Top bar** (`PrimaryNav`): the four sections with their icons, names from desktop width. A section opens its
  first page and stays lit on all of its pages. Team counts what waits in Friends and Stacks together. A count is
  a Count Tile (`COUNT_TILE`, `NavBadge`): an 18px solid copper square with `rounded-md` corners and the number in
  `on-accent`, 8px after the name or the icon. It is a counter on the bar, not a flag, so it keeps its fill; a loose
  copper number beside a word read as a stray character. On a phone's bottom bar it sits on the icon's top right
  corner with a 2px rim in the bar's color.
- **Section Row** (`SectionRow`): one slim row (44px) under the top bar with the pages of the open section, the
  current one in `fg` with the accent line under it. It is one click to any page of the section and always says
  where you are. It scrolls away with the page; only the top bar stays. A page's own count sits after its name.
  Draft has one page, so it has no row; Home, Sign In and the admin pages are outside the sections and have none.
- **Phones** (`SectionDock`): the four sections sit in a bar at the bottom of the screen, under the thumb; the row
  stays under the top bar. The page keeps room for the bar (`--dock`), and a card fixed to the bottom of the screen
  uses `bottom-dock`, so it rests on the bar and never covers it.

A page under another page belongs to the closest one above it (one game is under Games). A page with no place in
a row can still belong to a section (`also`): a draft's report keeps Draft lit.

## Flags

A flag is a short word on a hero, a pick or a line: Top Carry, Rising, Your Best, New (Marked Word, Can 2026-11-29:
"better flags with no pill design", on every page).

- **A mark and the word, in the flag's color, set as text** (`Flag` in `src/components/flag.tsx`). No fill, no
  outline, no box, no rounded shape behind the word.
- **The mark's shape says the kind**, so it reads without its color: a star for a best (Top Carry, Most Picked,
  Your Best), a triangle up or down for a move (Rising, Up 3.1 Since 7.41, Falling but Strong), a bar for steady, a
  diamond for a note (New).
- **Color by kind**: copper for a best and a note, green for a rise, red for a fall, amber for a warning, and for
  steady a grey mark with the word in the text color. A best that is about winning is green (Highest Win Rate), set with `tone`.
- **A flag with a symbol of its own shows it in place of the mark** (`icon`): the warning sign of Risk and Weak
  Here, the lane mark of In Team Plan, a play style's icon, a team's faces.
- **A flag takes the text size of its line**, and its mark grows with it. It sits in a line of text, never on hero
  art, where bare text cannot be read.
- **What is not a flag**: a flag that can be pressed is a small button (`.btn-sm`); a version or a count inside a line
  is plain text (the patch number beside a page's name is copper and semibold); a count on the nav is a Count Tile
  (see Sections); a role is its symbol and name (`PositionLabel`), with no box around it.
- The old boxed tag (`.chip`) is gone. `src/components/no-boxed-tags.test.ts` fails the build when the class comes
  back, or when a small tinted or outlined box stands behind a short word. A small box that holds a face, or is the
  face of a control, is listed in that test with its reason; a new entry needs one as good.

## Role and Rank

Two controls, the same on every page:

- **Role** is a row of tiles (symbol over the name, the chosen tile takes the Lane Cut) where the role switches what
  the page shows: Meta's role tabs and My Heroes' five roles, both from `roleTile` (`src/components/role-tile.ts`). A
  tile may carry one small line under the name (My Heroes' hero count) and status dots at its top left, clear of the
  cut corner. The tiles stay in one row; on a phone My Heroes shows the symbol and the count only, and below `md`
  Meta shows its six as symbols too (Six Across), with All Roles as the word All like the rank row's. A tile that
  drops its name keeps it for a screen reader and as its tooltip. Where the role is one setting among others
  (Draft), it is the compact `.lane-seg` row of position symbols.
- **Rank** is always `RankRow` (`src/components/rank-row.tsx`) behind a "Rank" label: a `.lane-seg-sm` row with a text
  choice first ("All Ranks", or "Planner's Rank" in a party) and one medal per rank or rank group; the chosen medal
  shows its name. On a phone the names are left out ("All", "Planner") and the medals share the row's width. Never a
  select, never a second style. `lockedWhy` locks the row and says why in the tooltip.
- **A setting chosen once folds into a Setting Menu** (`SettingMenu`, `src/components/setting-menu.tsx`; Can picked
  "Role Open, Two Menus" for Draft, 2026-11-29): a secondary button that shows the value (Rank's medal and name, "Plan
  For Just Me") with a chevron, and opens a `surface` panel under it holding the setting's own control, so Rank in a
  menu is still `RankRow`. A setting that changes while the page is used (Draft's Role) stays open as its row. The
  button is named "Rank: Ancient"; opening puts focus on the chosen value; a choice, Esc, a click outside or a Tab out
  closes it. The panel moves left as far as it must to stay inside the page's content (`data-menu-bounds`), and a
  locked setting writes its reason under the control, since a phone can't hover.
- **Draft's head is two lines** from `md`: the title with the page's buttons, then Role, Rank and Plan For. On a
  phone it is three: Plan For sits beside the title, the buttons take the second line, and Role shares the third with
  Rank's medal. The chosen role keeps its name at every width and the other four share the room that is left, so
  Hard Support fits a 360px phone; from `lg` all five are named.

## Panel Titles

A panel or section that has a finding says it as its title, `VerdictHead` (`src/components/verdict-head.tsx`):

- **Label line**: what the panel is, 14px semibold muted, with its facts beside it in a few words (the measure, the
  role, the dates, how many games).
- **Title**: the finding, calculated from the panel's data on every load and Title Cased ("Monkey King Is Up 5.5
  Points, Outworld Devourer Down 6.1"). It is the heading; the label is read before it for screen readers. It
  follows the page's filters. One rule per panel, with tests (`src/lib/meta-verdict.ts` for Meta, the `...Title`
  functions in `src/lib/proof.ts` for Proof). A title compares the numbers the panel shows, so a reader can check
  it against the rows under it.
- **No finding**: when the data cannot back one (too few games, a tie), the label is the title and the facts sit
  under it. Never a typed slogan.
- **Tools keep labels**: a panel the user works in (Meta Map, Every Hero, How We Test) has no finding to state.

## Links

No underlined or plain text links anywhere. Every link is a designed control, picked by what it does:

| Link | Control |
| --- | --- |
| Back to the page above ("Back to My Heroes") | `.btn .btn-ghost .btn-sm` with `chevronLeft`, at the top left, `-ml-3` so the text lines up with the title |
| To another page from a hint ("Suggestions lean toward the heroes you pick") | The sentence, then a `.btn-secondary .btn-sm` at the end of the line that says what it does ("Edit My Heroes"). Sign in is `<SteamButton small />` |
| To another site (OpenDota, Steam) | `<ExternalButton>` or `<OpenDotaButton>`: a small ghost button ending in the `external` arrow, opening a new tab. Match numbers stay plain text |
| An action ("Answer Now", "Show Details", "Clear") | A real button; a disclosure gets `chevronDown` that turns over when open |
| A row or card in a list (a game, a Stack) | The whole row is the target: `.row-link` on its name, hover fill, `chevronRight` at the end when nothing else sits there. No per-row links to other sites |
| Paging ("Newer Games", "Older Games") | `.btn-secondary .btn-sm` with the chevron pointing the way it goes |

`src/app/no-text-links.test.ts` fails on `.link`, `underline` or `hover:underline` in a class list.

## Sponsor Slot

The site carries ads only as one designed slot per reading page, `SponsorBand` (`src/components/sponsor-band.tsx`):

- **Where**: Meta (under the open view) and Proof (under the open finding's panel, before How We Test). Never on
  Draft, a live game, sign in, Stacks or Home, and never a second slot on a page.
- **Look**: the word Sponsor in 14px semibold above a panel frame of its own, so it is never taken for one of our
  findings. One still picture, centred: 728 by 90 from `md`, 320 by 100 on a phone.
- **Still**: no floating, sticky, pop up or slide in ads, no sound, no video. The picture's room is kept before it
  loads, so nothing jumps.
- **Unsold**: a page with no booking draws nothing at all, never an empty box. Bookings live in
  `src/lib/sponsors.ts` (`sponsorFor`): a name, an https link and two picture files under `/public/sponsors`.
- The link opens in a new tab with `rel="sponsored noopener noreferrer"`.

## Lane Cut Frame

Every hero on the Lane Board sits in the Lane Cut: the logo frame, a rounded square with the top right and bottom
left corners (where the mid lane leaves and enters) cut at 45 degrees, and a 1px lit edge that follows the cuts. The
cut and the corner grow with the frame, from 4px on a 20px face to 16px on the largest art (`laneCutStyle(size)`).
An enemy's edge is Dire red, and a hero chosen in a picker (My Heroes) takes the accent edge with its number at the
top left, away from the cut corner. The components are in `components/hero-frame.tsx`:

- **`HeroFace`**: a square crop of the 256x144 portrait, 20 to 64px, for rails, reason lines and chips. `isEnemy`,
  `isDim` (banned or out of play), and `isDecorative` when the name is written next to it.
- **`HeroPortrait`**: the whole 16:9 portrait in a frame that fills its column, for lists and boards where the name
  is written next to it (the Meta lists, matchups). `isFace` crops it to the square face when the column, not a
  fixed size, sets how big the face is. Never draw a bare portrait with `rounded-*`.
- **`HeroStage` with `HeroArt`**: every large hero card shows the full-body render on our stage, never the 16:9
  portrait. `HeroArt` loads the render from the Steam CDN through `next/image`, at most 720px wide so it is never
  shown past its own pixels. In a frame whose width changes with the page, give the placement a `frameWidth` and
  the stage `@container`: the render then scales with the frame.
- **`CutOutline`**: an empty slot. Solid corners, dashed straight edges, in `line-control`.
- **`LaneMark`**: the 16px section mark, in the text colour.

One exception: the Meta Map keeps the game's minimap icons, because 127 dots on a chart read better as icons than
as framed faces.

## Team Plan

The Team Plan on /draft (`app/draft/team-plan.tsx`, `app/draft/super-team.tsx`) is the Lane Board's mid lane:

- **Position cards** on the lane, one per position: the render on the stage, the hero's name, Pos and the player (or
  the green You pill), its state, then the actions straight after (Picked and Banned, or Picked and Undo once picked).
  The right column, Why This Hero, is every reason the engine gives, one line each: an icon for its kind, the number
  bold first, the words, a 20px face before each hero it names. From 1024px one row; below that the reasons go under
  the hero. Cards in the lane share one height, spare space at the bottom.
- **Pick First** is the only copper: the node, the flag and the filled Picked button of that one card.
- **Another Super Team** forks off the lane at the bottom (dashed, 45 degrees): points behind, why, the heroes that
  differ as small render tiles, and Show Why for its own reasons and the team needs that differ.
- **Why This Is a Super Team** beside the lane from 1280px, under it below that: the style's icon and name as a flag and the plan line, Pair
  Frames (two heroes in one Lane Cut split by the lane, a neutral centre node with the relation icon, never copper) for
  the best pair, the edge against the enemy picks and the key combo, any other engine line, then Team Needs: a row per
  need with the faces covering it, amber with the triangle when missing.

## My Picks

My Picks on /draft is the Pick Strip (`app/draft/pick-strip.tsx`) on the same mid lane at full width. The answer to
"what do I pick" sits straight under the board, so it needs no scrolling.

- **Three views** close the lane, one on screen at a time, so the page stays short: Why This Hero (the open hero's
  full card), Score Ladder and Draft Edge (Who Has the Better Chance). A Lane Cut switch named Show picks the view
  and fills the width on a phone; under 380px its first name is just Why. Opening a pick, by click or number key,
  always shows its card. A view with nothing to show has no button, and one view alone has no switch. On every
  other screen of the board (a Team Plan, the finished board) Who Has the Better Chance stands on its own.

- **The strip** is every listed hero side by side: eight tiles in one row from 1280px, four to a row from 768px. A
  tile is the render in a Lane Cut, the name, the score with its strength, the main reason (number first, a face
  before each hero it names) and Picked. The rows of every tile line up (subgrid). The first tile is the copper
  one: the ring, the label and the filled Picked.
- **On a phone** a pick is one line, 56px high, so eight fit one screen: the render in a 44px Lane Cut, the name
  (wrapping, never cut), the score, the strength and Picked as a check button. Only the open pick adds its main
  reason under the name; every other reason is one tap away on the pick's card.
- **Win chance**: when a checked model gives one, the change a pick makes ("+1.2%") follows the score on its tile,
  green or Dire red, and the card spells it out ("+1.2% win chance").
- **Strength** is five rising bars beside the score: where the hero stands among every hero for the position in this
  draft, in fifths (five bars for the top fifth). Red when the score is below 0. The legend sits in the lane's head.
- **Flags under the name, none on the art**: Best or Your Best (star), Up 1 (triangle), New and Outside Pool
  (diamond), and the risk mark (the warning icon and the enemy's face). On a tile they have the line under the name,
  so every tile's flags sit at one height; on a phone's row they follow the name. The art keeps only its number.
- **The label** on the first tile is Best when no hero for the position scores higher, else Your Best. The open card
  has the full label: Best Pick Right Now (Clear Best Pick when the gap beats the error), or Best of Your Heroes
  (Clear Best of Your Heroes) when another hero scores higher. A label never contradicts the place line.
- **One full card**, the Why This Hero view (`BestCard` in `app/draft/my-picks.tsx`), is the open hero's: the Best pick at the
  start, any other after a click on its tile (the tile is a pressed button, with a caret under it). The card has the
  render, the label or the place in the list (2nd Pick), Pos and the green You pill, score and place, the verdict,
  Picked and an icon Banned, Why This Hero, the score split into From This Draft and From Meta, Role and Comfort
  with its Score Parts, and the engine's Reacting To line at its foot. Only the Best pick's card is copper.
- **Number keys** (`1` to `8`; the hero from outside the pool takes the next number) open that pick's card, on the
  page or in an empty hero box; `Enter` then marks it Picked. A tile shows its number as a `.kbd` badge on the art and the lane's
  head says what the keys do (both from 768px, where a keyboard is likely). A digit in a box with letters is still
  the hero's position (`cm5`), and the position picker keeps 1 to 5 for itself.
- **A score has its unit** on the card: the number, then Points, then the place ("+11.1 Points, 2nd of 49 Mids").
- **Reasons** read number first (`lib/pick-lines.ts` turns the engine's sentences into lines): one line per hero for
  counters and synergy, tags as sentences, hard counters as risks with the points they would cost, risks last on the
  amber band.
- **Score Parts** are centred bars: a positive part grows right in green, a negative one left in Dire red.
- **Risk** is amber on a good pick with one bad matchup: the mark on the tile, and on the card an amber flag with the
  warning icon, the word, the enemy's face and name. **Weak Here** is only for a hero whose whole score is below 0,
  so it shows only on a card.
- The hero from **outside the pool** is a dashed tile after the list; its card starts with the engine's line on it.
- **Not This Game** takes the columns the tiles leave: the player's other heroes that score below 0 share one dashed
  box (face, name, score in Dire red, and the score part that sinks each, with the enemy when it is the matchups)
  instead of a tile each. Each still opens its card. The first hero always keeps its tile, even below 0.
- The **Score Ladder** view is every listed score with the band the data could be off by.
- **New patch**: in a patch's first days a small button beside the page title says the patch and its day ("7.42 Day
  3") and opens the notice under the board. The notice is closed at the start, so it costs the page no height.

## Per Player

Per Player on /draft (`app/draft/per-player-view.tsx`) is the same mid lane at full width, one section per player
who still has to pick:

- Each section starts at its **seat**, a stop on the lane with the position icon: Pos and role, the player's name or
  the green You pill, how many of their heroes are listed (Any Hero when the list is every hero), and the Team Plan's
  hero for the seat as a 20px face.
- The player's heroes are **pick cards** (`PickCard` in `app/draft/my-picks.tsx`), two to a row from 1024px, one per
  row below, one lane stop per row (filled for the player's first, open after): the render, the rank, name and chips
  (Up 1 or New, Risk, Weak Here, Outside Pool), score and place, the verdict against the first, every reason, Score
  Parts, then Picked (secondary) and an icon Banned. Cards in a row share one height, spare space at the bottom.
  Reasons, tags and titles use the player's name.
- **In Team Plan** is a neutral flag with the lane mark on the hero the plan chose for the seat. The plan's **Pick
  First** is the only copper card: the ring, the node, the flag and the filled Picked.
- The proven **outsider** takes the next free cell as the dashed card, under that player's section.

## Your Game

Your Game (`components/game-story-panel.tsx`, `components/player-view.tsx`) is the finished draft's answer area:

- A **seat strip** of our five players: 40px face, hero name with the green You pill, role icon and name through
  `PositionLabel`, then the player's name. The viewer's seat comes first and opens; the strip scrolls sideways, never
  truncates.
- Three **answer tabs** (`components/answer-previews.tsx`): cards (`rounded-xl`, line-strong border, raised and a
  copper underline when open) that show their answer on the tab itself: the next four core items with minutes, the
  lane verdict flag with the enemy laner and the Ready at N Min flag, the first six skill icons. Each tab is named by
  its view (`aria-label`) and described by a sentence of its preview; the preview art is hidden from screen readers.
  Below 640px the cards drop the previews and read as a three-part row.
- Keys **I**, **G**, **S** open Item Build, Game Story, Skills and Talents while focus is inside Your Game (never
  from an input, never with a modifier), shown as `.kbd` on each tab and in `aria-keyshortcuts`.
- The team's part (headline, The Team line, game plans, Danger Heroes, If the Game Goes Wrong) lives on the Game
  Story tab alone, so no tab repeats it.

## Night Rail

The Night Rail (`components/night-rail.tsx`, stages in `lib/night-stages.ts`) is the Draft page's story line: the
four stages of one night of Dota as steps in a bar that stays under the top bar. It is also how the page stays
short: each step is a screen of its own.

- **Stages**, in order: Draft, Horn, Game, Review. Each step is a 28px square marker (`rounded-md`, 24px below 768px)
  with its number, the stage's name (`text-sm`, semibold) and a status line under it (`text-xs`, muted): `4 of 10 In`,
  First 10 Minutes, Items, Fights, Skills, After the Game. Below 768px the status line is for screen readers only.
- **States.** The step on screen has the copper marker and its name in `fg`. A stage that is behind the player and
  not on screen shows a copper tick on `raised`. A stage that is not open yet is dimmed (`opacity-45`) and is a link
  that goes nowhere (`aria-disabled`). The 2px line between two steps turns copper once the first is behind and the
  next is open, so the rail fills as the night goes on.
- **What opens a stage** comes from the draft, never from a click: Draft is done at ten heroes; Horn and Game open
  with the game guide; Review opens when the game's result is saved, shows Won or Lost, and leads to the report.
- **A step is a screen, not a place far down the page** (Views and Folds, Can 2026-11-28). Draft, Horn and Game are
  views of the Draft page and one is on screen at a time: Draft is the board, or the Game On Stage once ten heroes are
  in; Horn is Your Game's first 10 minutes; Game is its four answers. A click swaps the view, starts it at the top and
  puts the keyboard on it (`STAGE_ID`). The address names the step (`#stage-horn`, `#stage-game`), so Back, a reload
  and a link keep it; when the guide goes (a hero taken out, a new draft) the address goes back to Draft.
- **The way on.** A step that has a next one ends with Next Step (`NextStep`): one wide control with the next step's
  number, name and status in the rail's own words (`Horn: First 10 Minutes`). A page never just ends.
- **What is kept between steps.** The seat picked in Your Game and the answer picked on Game stay as they were. The
  keys I, G, S and M open their answer from Horn too.
- The bar is `sticky top-16`, 64px tall (52px below 768px), `bg-bg` with a `line` border under it, one layer under
  the top bar. Anything else that sticks or pops up on Draft stays clear of both bars.
- The board tells the rail how far the night is (`useNightReport`); the rail is drawn outside the page column, so it
  is there from the first paint and the page does not jump.

## Game On

Game On (`app/draft/game-on-stage.tsx`, wording in `lib/draft-verdict.ts`) is the Draft page's second scene. The
tenth hero opens it by itself: the picking tools step aside and the page opens as a reading page does, with a Stage.

- **The Stage.** Name line: Game On, the patch number, the player's role and the rank. Title: the draft's finding from
  its own numbers (`draftVerdictTitle`): what drafts like the player's won when the snapshot has it, else the checked
  win chance, else the edge in points (`Enemy Favored by 8.0 Points`). Line: the player's own lane with real lane
  results (`laneLine`), left out when the plan has no lane for them.
- **Under the line** sit the edge bar and its three parts (Win Rates, Matchups, Synergy), the same marks as Who Has
  the Better Chance, at most 34rem wide.
- **The ten heroes** stand in two lines of Lane Cut tiles on the right from 1024px, under the text from 640px, and
  as two lists of 36px faces side by side on a phone, every name in full. Radiant is first, as in Dota; with the
  side known each team says whose it is beside its name.
- **Buttons:** Edit Draft (Show Draft for a party member who cannot change the board), New Draft and the page tour.
  While Watch Dota shares the screen, its state and Stop come first. Start Game and In Game sit under the Stage for
  a signed-in player.
- **Game On is the Draft step of the night** (see Night Rail): the Stage is the whole step, about one screen, and it
  ends with Next Step to Horn. Your Game is not under it: it is the Horn and Game steps, each opening with its own
  page title (Your Game), the page tour and the five seats.
- **Edit Draft** brings the whole board back as it was, without the guide under it; a copper Back to the Game is then
  the first button of the board's row, and opening Horn or Game on the rail ends the editing too. Taking a hero out
  ends the scene, and the next tenth hero opens it again.
- The change moves the page to its top and puts the keyboard on the Stage; a page that loads with a full board opens
  on Game On without moving. After the Game and the check-in sit under every step.

## Fold

A Fold (`components/fold.tsx`) is a panel the player reads once a game, closed to one line, so a page stays short
without hiding what matters (Views and Folds, Can 2026-11-28).

- **The line is never just a name.** It is the panel's heading, its main fact from this game, and a chevron. The fact
  is calculated and visual where it can be: Neutral Items shows each tier's top pick with its minute, Who Hurts You
  the enemies' faces and the worst of them by name, By 10 Minutes the last hit target and how the other lanes went.
- **Look:** one row, 52px or more, `rounded-xl`, `surface` with a `line` ring on the page (`bg` inside a panel that is
  already on `surface`). Title `text-lg` semibold, fact `text-sm` muted with its numbers and names in `fg`. On a phone
  the fact wraps under the title, and no single item is left alone on a line.
- **It opens in place:** the chevron turns, the fact gives way to the panel's note, and the panel is drawn under the
  line. The line is a button inside the heading (`aria-expanded`), and the part of the page is named by the title alone.
- **What is open is remembered** for the visit inside a `FoldsProvider` (Your Game has one), across seats, answers and
  steps. Everything starts closed.
- **What folds:** only what is read once and has a fact to show. The thing the page is for stays open: Build Path, At
  the Horn, the lane result. Never fold something to a bare title.

## Views

Parts of a page that stand side by side in weight are views: one is on screen at a time, picked on a Lane Cut switch
named Show, so no part is a long way down the page (Views and Folds, Can 2026-11-28).

- **Meta has five** under its Role and Rank filters: Leaders (The Meta at a Glance, or a role's leaders and builds),
  Movers (Winners and Losers), Map, New Items and Every Hero. The switch fills the width on a phone, where the two
  long names are Items and Heroes. A view with nothing to show has no button.
- **The Meta at a Glance on a phone is Leader and Three** (Can 2026-11-29, `MetaGlance`): the five roles share one
  panel, a line a role. The leader keeps its portrait in the Lane Cut, with the role's symbol and name over the
  hero's name and the win rate with its change under it; the next three are faces with their win rate under each.
  Five lines are about 500 px at 390 px, where the two-by-two tiles were 1,800. The portrait and the faces shrink in
  two steps so the longest word of a hero name fits down to 320 px, and no name is cut. From 768 px each role is a
  row of four tiles, and from 1280 px a column.
- **A chosen role's Leaders on a phone is Leader and Five** (Can 2026-11-29, `LeaderRow`): the number 1 keeps its
  full card; numbers 2 to 6 are one panel of rows (rank, face, name and win rate, then the flag and the change since
  the last patch), and the Dark Horses are the same rows. A row opens the hero card, as a card's art does. With Carry
  chosen the view is 4.6 screens at 390 px, where six full cards and four Dark Horse cards were 13.4. Under 375 px the
  face is smaller so a flag keeps one line. From 768 px every leader and Dark Horse is a card again.
- **A picked hero is a screen of its own.** Its card takes the place of the switch and the view, under a Back to
  (the view) button, and starts at the top of the screen. Meta's own Stage steps aside for it, since the card has its
  own headline. Back returns to the same place in the view, with the hero still marked on the map and in the table.
- **The address names the screen** (`/meta?view=map&hero=82`, `src/app/meta/meta-view.ts`), so a link opens it. A
  view changes the address in place; a hero card is a history entry, so the browser's Back closes it.

## Finding Tiles

Where the parts of a page are the evidence for its verdict, the switch between them says what each one found: the
Finding Tiles (`src/components/finding-tiles.tsx`, Can 2026-11-29). Do Our Picks Win? has them under its Stage, and
a hero's card on Meta has them in its head.

- **A tile is a part's finding as one figure:** the part's name (14px semibold), the number (`text-xl`, `text-lg` on
  a phone) and what it counts in a few Title Cased words ("+0.2, Points Ahead of the Best Simple Rule", "10 of 10,
  Days with a Gain"). The figure comes from the same rule as the panel's title (the `...Finding` functions beside the
  `...Title` ones in `src/lib/proof.ts`, each with tests), so the two never disagree. A part with no finding shows its
  name alone; a part with nothing to draw has no tile.
- **Look:** the Role tile with its lines starting at the left (`roleTile(isChosen, "start")`); the chosen tile takes
  the Lane Cut. One row from 768px (five tiles from 1024px), two columns below, rows of one height, and an odd last
  tile runs across both columns so no tile is left alone.
- **One panel under the row:** the chosen tile's panel, with its own Verdict Title. The first tile is open on
  arrival, and the address names another (`/proof?view=time`), changed in place like a view.
- **What is not evidence folds:** How We Test is a Fold under the panel, with the games and picks counted as its fact.
- **A hero's card on Meta** (`src/app/meta/meta-hero-card.tsx`): Win Rate ("48.8%, −3.8 Points vs 7.41"), Build
  ("67%, Finish Battle Fury": the most finished core item, `buildFinding`) and Matchups ("39.2%, Against Riki, the
  Worst": the enemy it wins least against, `keyMatchup`), from rules in `src/lib/meta.ts`. The three stand in one
  row inside the card's head, on a phone too (under 380px two side by side and the third across both). A tile may carry a picture of what its figure is about at the right
  (the build's two top items, the enemy's portrait); a phone leaves it out. Pick rate, ban rate and games are a line
  under the hero's name. The Build tile follows the role picked in the Build panel. Lane Tactics is not a finding, so
  it keeps its own row under the panel. The address names the tile (`&part=build`), and it resets with the hero.

A page's views and tiles read and write the address through `src/lib/address-search.ts`.

## Page Tour

`PageTour` (`components/page-tour.tsx`) is the **?** button that teaches a page by lighting one control at a time. Can
asked for "click here to do this" tips with a Next button, not walls of guide text (2026-11-13).

- The **?** is the last of the page's own buttons, top right; alone in that spot on a page with no buttons. Never
  beside the page title (Can: it reads like a new feature tag there).
- It never starts on its own. A copper dot (the logo's dot) marks a page whose tour this browser has not opened; opening
  or closing it once clears the dot.
- One step per control: the page dims (`scrim`), the control gets a copper ring and stays usable, and a tip card sits
  under it (above when there is no room) with "3 of 8", a progress line, a Title Case title, one sentence, Back and
  Next. On a phone the card is a bottom sheet with 44px buttons. Arrow keys move, Esc closes, focus returns to **?**.
- Tips are one sentence that says what to do: "Click the role you play. Every pick is scored for it." Use `verb`
  so a phone says Tap. Name keys with `Kbd`.
- Steps live in `components/tours.tsx` and point at `data-tour="..."` marks on the controls. A step whose control is
  not on screen (no picks yet, Watch Dota on a phone) is left out of the count. `movesOn` lets a click on the lit
  control move the tour on; leave it off for text boxes. A lit Setting Menu can be opened: its panel
  (`data-tour-part`) is lit with it, and the tour moves on at the choice, not at the click that opens the menu.

## Hero Art Rules

- **One face point.** Each hero's face centre on its render is measured once, in a 720 wide space, in
  `src/lib/hero-faces.ts` (some renders are not square, such as Broodmother at 720x360). `HeroArt` puts that point on
  the frame's anchor. A hero not measured yet falls back to the middle of a square render.
- **One size and one anchor per frame kind.** A frame kind (a Team Plan seat, the Best pick, a Pair Frame) defines
  one `HeroArtPlacement` (render width and anchor) and every hero in it uses that constant, so the faces line up
  across the row. No per-hero zoom or offsets.
- **Render or portrait.** Frames over 64px hold the render in a `HeroStage`; 64px and under use `HeroFace`.

## Hero Grid Sheet

My Heroes lists only the pool. Every hero lives in the Hero Grid Sheet (`app/my-heroes/hero-grid-sheet.tsx`), so the
page stays about a screen and a half instead of carrying the grid of every hero (Views and Folds, Can 2026-11-29).

- **Opened by Add Heroes.** A primary button with the plus icon at the right edge of the role's heading row, after
  Fill from My Games. On a phone the two buttons take the full width, one under the other.
- **A modal `<dialog>`.** Title "Add Carry Heroes" with the pool count in the accent beside it, a close button, the
  search box, the grid, and a primary Done at the bottom right. Esc, Done, the close button or a click outside closes
  it and focus goes back to Add Heroes. It is in the page only while open.
- **On a PC** the four attributes stand side by side, four portraits a row, like the game's own hero grid, so the
  whole grid shows without scrolling at 1280x720. Between 640 and 1024 wide they stand two by two and the grid scrolls
  inside the sheet. The sheet opens near the top of the window (6dvh), not centred, so a search shortens it from the
  bottom and the search box stays put.
- **On a phone** the sheet fills the screen. A Lane Cut switch (Str, Agi, Int, Uni, each with its pool count) shows
  one attribute at a time, four portraits a row, and Done takes the full width.
- **Search.** Typing lists the matches from all four attributes as one row, the best match first, and Enter adds it.
  The line beside the box says what Enter will do ("Enter adds Luna"), or that the hero is in the pool already. The
  first Esc clears the search, the next closes the sheet. A mouse and keyboard start in the search box; a touch screen
  starts on Done so its keyboard does not cover the grid.
- **Tiles.** A click adds or removes the hero and saves at once. A hero in the pool takes the accent edge and its
  number in the list; the rest sit at 55% until hovered or focused.
- **Room under a docked card.** On a phone a card docked at the bottom of the screen (the hero pool card) would
  cover a short page's last lines for good. A docked card that uses `dockedRoom` (`src/components/docked-room.ts`)
  makes the page keep the card's height as room under itself (`--docked`), so the last line scrolls clear of it.
- **One ask.** The hero pool card stays off My Heroes: the page lists every suggestion on its position (From Your
  Games), and the card in the corner would ask the same thing twice and cover Add Heroes.
- **Balanced rows.** The pool's chips are set as words in a paragraph with `text-balance`, so the browser evens the
  lines: seven heroes break three and four, never six and one alone. Each chip keeps its own width, so no name is
  cut.

## Build Path

The Item Build tab's Build Path (`components/build-path.tsx`):

- **Kits**: Start and Lane as 64x47 item tiles (`rounded-md`) with the full name under each, a copy count badge, and a
  20px enemy face (Lane Cut, Dire ring) on items bought for this draft. The enemy is in the tile's name ("Healing
  Salve, for Shadow Fiend"). Lane items carry no minute.
- **Path**: the core items (and lane items this draft asks for) in buy order on one line: the minute big
  (`.num`, 22px), the tile, the full name, then Late After N in warn. One dot per item on the line.
- Every tile is a toggle (`aria-pressed`); the open one has a copper ring. Its **detail** opens right under it: art,
  name, a Dire tint chip "For <Enemy>" with the faces, the numbers as stat blocks (Usual, Late After, Copies) and at
  most two sentences. The draft's first answer item is open to start.
- **Enemy items** on the same line, below it, at their minute: a Dire dot, the item with a 20px enemy face on its
  corner, the minute in Dire red and "Hero: Item". Ours sit above the line, theirs below, so the race reads at a
  glance. Rough (around) minutes leave them off.
- **If It Is Late**: a core item with high-rank win paths says "N of M On Time" (muted) under its late minute, and
  its card ends with the split: two neutral lanes (copper for on time, grey for late) sized by their share of the
  wins, what the late wins bought next with usual minutes, and a Wins Only note. No green or red: neither lane is
  the right one. The path's Late After uses the fork's minute, so both say the same number.
- Phone: the path turns into a vertical list (tile, minute, name and late minute) on a vertical line, enemy items
  as indented rows. The path scrolls sideways on narrow desktops (a labelled, focusable region).

## At the Horn

First 10 Minutes' item and skill block (`components/first-ten-minutes.tsx`, Can 2026-11-22):

- **Two loadout cards**, ours and the enemy laner's, side by side from `lg`, stacked below. Each card has a 3px team
  bar on top (Radiant ours, Dire theirs), a 32px face with the name and the You chip or "Enemy", then the same rows:
  Start (shop bag), In Lane (three lanes), First Core (target). Each row's title is a copper glyph in a 28px dark
  tile and the name in `fg` medium, never a bare grey label. The cards share their rows (`grid-rows-subgrid`), so Start sits next to Start.
- Items are the Kits' 64x47 tiles in up to six columns (the inventory), shrinking to fit on phones, with the copy
  count badge and the 20px enemy face on items this draft changed. First Core is one tile and the minute big, no name
  (the tile says it; Dire red on the enemy card); "None by 10 min" when the enemy has none by the end of the lane.
- A changed item is explained on the card's last line: the enemy face, "Changed for this draft." and the reason.
- A card alone (no enemy item data) spans the width and turns its rows into three columns from `lg`.
- **First Skills** is one band under the cards, titled the same way (level up glyph): seven 44px ability icons with their level, and the high-rank wins
  count on the right. No ring on the ultimate.

## Item Card

Every item icon on the game plan opens one card right next to itself (`components/item-card.tsx`, Can 2026-11-15:
"pop up a card when user clicks any item"), never a fixed panel somewhere else:

- The Dota-style tooltip: header with art, name and gold; a band on `bg` with this game's numbers where the place has
  them (Usual and Late After minutes, a For or Enemy chip with faces, why); "+5 Strength" lines; spell boxes; Built From.
- Desktop: a 30rem popover under the item, else over it, else beside it, kept inside the screen and under the header.
  Phone: a sheet from the bottom with a scrim. One card at a time; Escape, Close, a click outside or a second press
  closes it and focus goes back to the item.
- A part, or an item inside the card, opens over the card with a Back button. An open item's tile keeps its copper ring.

## Who Hurts You

The Item Build tab's threat tiles (`components/who-hurts-you.tsx`), one per threat row so an answer is said once:

- A 16:9 enemy `HeroStage` with the first enemy's render (one `HeroArtPlacement` for every tile), the other enemies of
  the row as 32px faces top left, and the key spell icon bottom left.
- Under it: the spell names as the title, the heroes and the threat kind (`kind`: Magic Burst, Illusions, Lockdown,
  Tank...), In Your Lane (or In Your Lane, Guessed) as a red flag under them so every tile's title starts at one
  height, each spell's line, then the answer on a raised row: the item in the player's path ("Answer"), or what to
  do ("Do").
- Four across from 1280px, two from 640px; on phones each tile is a row with a 128px art box at its left.

## Game Clock

The Game Story tab's minute line (`components/story-timeline.tsx`) is drawn as Race Rows (Can's pick, 2026-11-27):

- **Rows**: one per core with a key item, Your Team then Enemy, each under a short title with a radiant or dire mark.
  A 40px `HeroFace` and the name on the left (faces only on phones), a track on the right with a bar of farm leading
  to the item, the item centred on its minute and the minute beside it in the side's colour.
- **Ruler**: zoomed to where the marks land, three minutes before the first (never before 10) to two after the last
  (`rulerSpan` in `lib/story-axis.ts`). Every minute is ticked; numbers every 1, 2 or 5 minutes so they never touch,
  and a phone keeps only numbers the wide ruler shows. Nothing is pushed sideways: close items are drawn close.
- **Fight window**: when our team is ready before the enemy item the headline races (`Story.race`), a copper band
  down every row from our ready minute to theirs, labelled "Fight Here, 15 to 17" above the ruler. When they are
  first, a Dire band reads "Hold Until N". Without a race, a copper line reads "Ready to Fight".
- **Roshan**: a quiet dashed line with the Aegis and "Roshan N+" on the ruler's second line.
- **Checkpoint flag**: the viewer's key item late minute as a dashed warn line down every row to an amber flag with
  the question ("No Blink Dagger by 20 min?") and the answer under it. Past 70% of the ruler the words sit left of
  the line; on phones they take the row under the rows.
- Labels past the middle of the ruler open to the left of their line. Item art sits above every line.
- **At 20 Min**: the team's fallbacks as two cards, Ahead (radiant left edge) then Behind (dire left edge), question
  bold in the side's colour and the answer under it.

## Skill Track

The Skills and Talents tab (`components/skill-plan-card.tsx`, `components/skill-track.tsx`):

- **Agreement meter** under Skill Order: an 8px radiant meter and "57 of 59 high-rank wins used this order"
  (`SkillPlan.agreement`); the build reason sentence only when there is no order.
- **Max order**: each basic ability as a chip (32px icon, name, Max by N) in the order they are maxed, chevrons between
  on wide screens, then the ultimate in an accent tint chip with the levels it takes.
- **Track** (default) or **Grid** (`.lane-seg` switch): the track is one 40px cell per level, the level number over the
  ability icon, the talent mark in an accent tint, or a dashed No Point cell. The grid is the game's skill build table.
- **Talent tree**: level 25 on top, mirrored; the pick is lit (semibold, copper share bar), the other side muted with
  a line-control bar. Bars are the share of recent high-rank games that took each talent, with the number beside;
  a Players Split flag when the two shares are under 15 points apart. A talent new this patch has the New flag
  (the diamond, also in the legend) in place of its bar; one nobody took yet says No Picks Yet in plain grey text.

## Lane Board

The Game Story tab's Lanes block (`components/lane-board.tsx`):

- **Lane map**: the logo's square (Radiant bottom left) with the three lanes as lines coloured by verdict (radiant
  won, line-control even, dire hard); the player's lane is full strength with a glow, the others at 55%. Faces are
  30px Lane Cut `HeroFace`s on the lines (enemies with the Dire edge), lane names and verdicts as text. One `role="img"`
  names every verdict.
- **Versus**: the player's render and the enemy they meet most (the highest `weight` pair) in 3:2 `HeroStage` frames,
  one `HeroArtPlacement` for both, the enemy mirrored with `HeroArt mirror`. Name and `PositionLabel` under each
  ("Enemy" before the enemy's role). A "Lane: Hard" flag between them (a lane won points up in green, a hard lane down in red, an even lane has the steady bar).
- **Pair bar**: won, even, lost as one 12px bar (radiant, line-control, dire), the shares big under it, then how many
  lanes they come from. The heading says "Lane results at your rank" or "from all ranks" (`allRanks`).

## Heroes, icons, states

- **Hero portraits** are 16:9 from the Steam CDN, `object-cover`, in a Lane Cut frame (`rounded-md` where a page has
  not moved to the frame yet). Sizes: 40x22 search rows and chips, 64x36 strips, 80x45 draft slots, 112x63 suggestion
  cards. Square icons (OpenDota `icon`) where a portrait does not fit. Missing art is a slate tile with the full name
  in `.micro`, never a coloured placeholder.
- **Picked** by your team: 3px `radiant` top bar. By the enemy: 3px `dire` top bar. **Banned**: greyscale, darkened,
  with a `ban` slash.
- **Draft board rails** (`app/draft/draft-rails.tsx`): each rail's search box sits in its heading row (title, the
  side switch or hint, then the box, which is also the Tab order); on a phone the box takes its own row. **Bans** are one line under the two teams
  (`BanLine`, `BanFace`): title and count, the box, then every ban as a 26px greyed `HeroFace` with the `ban` slash.
  A game has 15 or more bans, so they never get full slots: the line wraps instead of pushing the picks down.
- **The rails on a phone are Five Across** (Can 2026-11-29): each team is one row of five portraits, like Dota's own
  draft bar, so the board keeps one height all draft and the picks start about 1.3 screens down. A portrait is the
  16:9 art cropped to 5:4 in the Lane Cut, never stretched, with the position as a number on it (solid when set,
  dashed when guessed) and the team's bar under it. An open seat is a dashed frame in the same row. A tap on a
  portrait rings it and opens that hero's line under the row: the full name, Remove, and the five position digits
  36px tall. One line is open at a time on the whole board. A closed line stays readable for screen readers and
  opens when the keyboard lands in it. From 640px nothing changes.
- **Draft order on a phone that follows a PC**: while the PC reads Dota, or after another device put a hero on the
  board, the phone shows the header, the Live from Your PC note, then My Picks, then the board (CSS `order`, the
  markup keeps its order). The PC fills the board, so the phone leads with the answer. A phone the heroes are typed
  on keeps the board on top, and so does every wider screen.
- **Icons**: Lucide, outline, 16px in controls, 20px in large buttons and empty states, `currentColor`. An icon takes
  a signal colour only with its meaning (warning triangle in `warn`). No emoji.
- **Finding icons** (`FindingIcon`, Your Games): one icon per kind of strength or problem, the same everywhere: skull
  for deaths, coins for farm, swords for laning, flame for damage, heart for healing, castle for towers. On cards a
  40px `radiant-tint` or `dire-tint` tile with the 20px icon in `radiant` or `dire`; on list rows the bare 16px icon in
  that colour before the line.
- **Position icons** (`PositionIcon`): Dota's role symbols on a solid tile, the symbol cut out. Sword Safe Lane (1),
  bow Mid Lane (2), shield with lightning Off Lane (3), hand with a flame Soft Support (4), hand with a cross Hard
  Support (5). The tile takes the text colour: copper when selected, `muted` otherwise. Always next to the position name.
- **Focus** is a 2px copper ring with 2px offset on everything interactive (set globally; don't remove it).
- **Empty states** sit inside their panel: one line in `text-muted` saying what fills it, plus one action.
- **Loading** for remote data uses skeletons in the real shape. No spinners on the pick path.

## Motion and light

Motion confirms something the player just did; it is never decoration. Hover brightens a border or fill instead of
moving the element, and team colour arrives as a thin bar or a 12% tint.

| Token | Value | Use |
|---|---|---|
| `--dur-fast` | 120ms | Hover and press; each item of a stagger |
| `--dur-base` | 180ms | Small entrances: a hero entering a slot, a menu, a toast |
| `--dur-slow` | 240ms | Larger changes: the win bar, a panel |
| `--motion-out` | `cubic-bezier(0.2, 0.8, 0.2, 1)` | Entrances and state changes |
| `--motion-in` | `cubic-bezier(0.4, 0, 1, 1)` | Exits (faster than the entrance) |

The easings are not called `--ease-*` on purpose: Tailwind owns those names for its `ease-*` utilities.

| Class | What |
|---|---|
| `.enter` | Fades in and rises 4px over `--dur-base`. For one thing that just arrived |
| `.enter-stagger` | The same over `--dur-fast`, delayed by `--i` x 20ms (capped at 5 steps). Set `--i` to the item's index among the *newly added* items only: `style={{ "--i": n } as React.CSSProperties}`. Worst case 220ms |
| `.live-dot` | A 6px dot in `currentColor` with a slow breathing ring. Only for a live connection. Mark it `aria-hidden`; the text next to it carries the meaning |
| `.btn` press | Every button darkens slightly while pressed and settles 1px down |

Rules:

- Only `opacity` and `transform` move. Never animate width, height or position on the pick path. Nothing runs longer
  than 300ms; exits are faster than entrances.
- Every animation and every movement sits inside `@media (prefers-reduced-motion: no-preference)` in `globals.css`.
  With reduced motion on, nothing moves or fades: content simply appears. Never add a component-level animation
  outside that query.
- Content is never hidden by a base style: the starting point of an entrance exists only in its keyframes
  (`animation-fill-mode: backwards`), so if the animation does not run, the content is there.
- Never animate: the hero search listbox (it changes on every keystroke), team panels, the header, text being read,
  or anything on the first paint of a working screen except the suggestion list. The live dot is the only loop.
- Elements that are not clickable get no hover effect.
- The e2e accessibility check runs with reduced motion, so contrast is never measured halfway through a fade.

One documented exception: the **next skill showcase** on the homepage (`.next-skill` and its `.ns-*` parts,
`components/next-skill-showcase.tsx`). Invoker weighs Wex against Exort for about 10 seconds, one step at a time
with slow eased fades, takes the one winning players took, and the two orbs float 4px on a slow loop throughout. It is the only scripted moment on the site, plays
once per visit, shows at every width (right above the example card, zoomed down a step on the narrowest phones), waits
until it is mostly on screen before it starts, and follows every other rule: base styles are the decided state, and the
whole sequence sits inside the reduced-motion query. `--orb-wex` colours the Wex glow there and nowhere else.

## Writing

Plain, short, from the player's side: "Banned", not "Mark as unavailable". Buttons say what happens ("Send Invite").

**Capitalisation.** Nav items, tabs, page and section titles, headings and buttons use Title Case: capitalise every
word except small words (a, an, the, and, or, of, to, on, for, at, by, vs, with, from) unless they come first:
"Game Story", "Item Build", "Skills and Talents", "My Heroes", "Sign In with Steam". Body text, reasons, helper lines,
tooltips and field labels are normal sentences. Never all caps.
Errors say what went wrong and how to fix it. No em dashes in UI copy.

## Checklist for UI work

- [ ] Only tokens and shared classes; no raw hex, palette colours, arbitrary sizes, `font-mono` or bare `rounded`.
- [ ] Title Case for nav, tabs, titles, headings and buttons; sentences for body text; no `uppercase` or wide tracking.
- [ ] Heroes shown with their art; names never truncated.
- [ ] Colour only for signals (team, focus, risk, error).
- [ ] No underlined text links; every link is a button or a whole row (see Links).
- [ ] Every action works by keyboard, has a visible key hint where it matters, and has an accessible name.
- [ ] Checked at 1280px, 1920px and phone width.
- [ ] Motion uses the tokens and classes above, confirms an action, and is off with reduced motion.
- [ ] New token or class? Added to `globals.css`, this page and the Design System artifact.
