# Design system craft: how each piece looks

The pipeline is `design-system.md`; how a screen is put together is `composition.md`. These are the values and habits
that make the pieces read as one set. Every example uses tokens; none uses a literal colour.

## Contents

- [Typography](#typography)
- [Control sizes](#control-sizes)
- [Hierarchy by colour, not size](#hierarchy-by-colour-not-size)
- [Surfaces, borders, elevation](#surfaces-borders-elevation)
- [Radius](#radius)
- [Focus rings](#focus-rings)
- [Icons](#icons)
- [Categorical colours](#categorical-colours-tags-note-colours-labels)
- [Prose](#prose)

## Typography

- **One humane, highly legible family**, chosen in the plan for a reason (`design-process.md`), self-hosted as woff2 (weights 400, 500, 600, 700; a mono for code), with
  `@font-face { font-display: swap }`; precache the files. `html { @apply font-sans antialiased }`.
- **Figures stay in the text face with `tabular-nums`**: times, dates, counts, badges, anything that updates or sits
  in a column. Don't switch to mono for numbers.
- **A small fixed scale; don't invent sizes per screen:**

  | Use | Size | Weight |
  |---|---|---|
  | Badge, tiny meta | 11px | 400-600 |
  | Meta, captions, counts | `text-xs` (12) | 400, `text-faint` |
  | Dense secondary (list sub-line, peek prose) | 13px | 400, `leading-snug` |
  | Controls (buttons, tabs, menus, fields) | 12 to 13px | 500 |
  | Content in lists and rows | 14 to 14.5px | 400-600, by importance |
  | Prose body | 15px, `leading-[1.6]` | 400 |
  | Long reading (reader view) | 17px, `leading-[1.7]` | 400 |
  | Group heading | `text-base`/`text-lg`, `tracking-tight` | 700 |
  | Phone header | 17 to 20px, `tracking-tight` | 650-700 |
  | An opened item's own title | 20 to 28px, `tracking-tight` | 650-700 |

- **Mira sets everything in 12px.** That is right for its controls and too small for what people came to read, so rows,
  tiles and prose set their own size from this table.
- **Check a new face inside a button first.** Fonts carry their own ascent and descent, and some set every label in the app
  3px high. `look.mjs` reports it as `off centre`; correct it once, in `@font-face`, with `ascent-override` and
  `descent-override`, never with padding on each control.
- Line-height follows density: `leading-snug` for UI and secondary lines, 1.6-1.7 for prose, `leading-tight` for
  headings. Weight carries emphasis (semibold for labels and the active item, bold only for titles); no light weights.
- `tracking-tight` on bold at 16px and up. `uppercase tracking-wider` is for the rare tiny section label only.
- Inputs are 16px on touch (`text-base md:text-sm`), or iOS zooms on focus.
- Flex children that hold text need `min-w-0`, then `truncate` or `line-clamp-N`; without it one long title widens the row.
- Editors and code: `font-variant-ligatures: none`.

## Control sizes

Mira is a compact style: keep its sizes, and let a finger have more room without the laptop paying for it.

| Control | Laptop | Under a finger |
|---|---|---|
| Buttons, fields and selects in forms, dialogs, rows | 28px (Mira's `default`) | 40px |
| The page's control row: tabs, pills, search, its main button | 32px (Mira's `lg`) | 40px |
| Icon buttons | 28 or 32px, matching their row | 40px |
| Rail items, menu items | 32 to 36px | 44px |

The 40px floor is set **only** under `any-pointer: coarse` (`shells-and-mobile.md`, Touch). A `min-height: 3rem` on every
control "for touch" is what made one app look like a kiosk on a laptop, and its design document then kept it that way
through three redesigns.

Everything in one row has one height. Restore `button:not(:disabled), [role="button"]:not(:disabled) { cursor: pointer }`:
Tailwind 4 resets it to the default arrow.

## Hierarchy by colour, not size

- Three text tones. `text-fg` for what is read, `text-dim` for secondary text and **icons at rest** (the most-used
  token in the app), `text-faint` for meta, placeholders and counts.
- `text-brand` means active, chosen or needs attention: the active tab, a live dot, an urgent figure; also links in
  prose, list markers and `accent-brand` on checkboxes. Never decoration.
- **The main button is not brand-coloured but the page's inverse** (`--primary` is `fg`, its text `bg`). The accent then
  keeps its meaning, and the button is still the strongest thing in reach on any theme.
- Status colours carry meaning only: `down` for destructive and errors, `warn` for deadlines and attention, `up` for done.
  Their tints (`bg-down/10`, `border-down/40`) mark a destructive hover or an error field.
- Selection and hover are brand tints: `bg-brand/10 text-brand` for a hovered menu item, `bg-accent` (the 14% tint)
  for the selected one, `bg-brand/15` for selected table cells.
- Intensity scales (a month heat-map, a progress ramp) are the brand at fixed strengths, not a second palette:
  `["bg-fg/[0.04]", "bg-brand/20", "bg-brand/40", "bg-brand/65", "bg-brand"]`.

## Surfaces, borders, elevation

- **Depth comes from the surface step, then a 1px hairline, never from shadows.** Page `bg-bg`; a panel `bg-card`; hover,
  fields and pill tracks `bg-raised`. A full `border border-line` is for things picked up and moved (a note tile) or
  floating; sections, toolbars and search fields get none (`composition.md`, Grouping without boxes).
- `@layer base { * { @apply border-border } }` makes a bare `border` the themed hairline everywhere; selected or
  active is `border-brand` (or `/60`).
- **Shadows only on things that float**, and quiet: `shadow-lg` on popovers and sheets, `shadow-sm` on small floating
  chrome. Add a `ring-1 ring-foreground/10` hairline to overlays: it works on every theme, where a border colour doesn't.
- Page headers have no rule under them (44px tall, title left, ghost icon buttons right). A rule appears only when
  content scrolls under a sticky bar: `bg-bg/95 backdrop-blur` for sticky headings, `bg-card/90 backdrop-blur-sm` for
  small chrome buttons over images.
- **One frosted material**: a `glass` helper derives its tint from `--app-raised` (about 55% opacity) and takes light
  and shadow from the scheme, so every floating surface (tab bar, floating action, counters) is the same glass.
- The scrim is a token (`scrim`, ~55% black): all modals dim by the same amount.

## Radius

Set `--radius: 0.75rem` once and derive the scale (`design-system.md`). Then by role:

| Element | Radius |
|---|---|
| Buttons, tabs, fields | one shape for all of them, chosen in the plan: `rounded-full` or `rounded-lg` |
| Menu items | `rounded-lg` |
| Cards, tiles, images, popovers, dialogs | `rounded-xl` |
| Bottom sheets | `rounded-t-2xl` |
| Small badges, code spans | `rounded-md` / `rounded` |
| Chips, tab bar, avatars, round buttons | `rounded-full` |

Inner radius = outer radius minus padding, so a card within a card never looks pinched. Images in prose share the
card radius. Changing `--radius` re-tunes the whole app from crisp to soft.

## Focus rings

- `focus-visible` only, never `focus`; always `outline-none` paired with a replacement ring, never alone. Base layer:
  `outline-ring/50`.
- Fields and buttons: `focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50`: the border snaps to
  the ring colour and a soft 3px halo appears. Round icon-only controls: `focus-visible:ring-2 focus-visible:ring-ring`.
- `--ring` is the brand, so focus follows the accent. Invalid is the same shape in `destructive` (`/20` light,
  `/40` dark).
- Things that appear on hover (corner buttons, row actions) also appear on `focus-visible:opacity-100`.

## Icons

Hugeicons only (`<HugeiconsIcon icon={…} />`). Icons inherit `currentColor`; `text-dim` at rest, `text-brand` active.

| Size | Where |
|---|---|
| `size-3` (12) | inside xs buttons, remove "x" on a badge |
| `size-3.5` | chips and pill tools |
| `size-4` (16) | the default: let the button set it (`[&_svg:not([class*='size-'])]:size-4`) |
| `size-5` | leading icons in rows and menus |
| `size-6` / 22px | header actions, tab bar |

- A context sets its size once as a shared class constant (`HEADER_ICON = "text-dim [&_svg:not([class*='size-'])]:size-[22px]"`)
  so every header matches.
- Show "active" with weight, not a different glyph: `group-data-[state=active]/tab:[stroke-width:2.4]` on the default 2.
- Icons drawn in CSS (editor pseudo-elements, chips) use a Hugeicons SVG as a `mask` on `bg-current`, so they take tokens too.
- Decorative icons get `aria-hidden`; icon-only buttons get `aria-label`.

## Categorical colours (tags, note colours, labels)

A fixed set of named colours (about nine), each a **triplet `{ bg, fg, line }`** per scheme, kept in the theme module
and exported as `note-<colour>-<part>` variables. A data attribute selects one and components never see a hue:

```css
@theme inline { --color-tile: var(--tile-bg); --color-tile-fg: var(--tile-fg); --color-tile-line: var(--tile-line); }
[data-color="blue"] { --tile-bg: var(--app-note-blue-bg); --tile-fg: var(--app-note-blue-fg); --tile-line: var(--app-note-blue-line); }
```
```tsx
<span data-color={color} className="rounded-md border border-tile-line/50 bg-tile px-1.5 text-[11px] text-tile-fg">#{name}</span>
```

- Dark grounds: a dark wash of the hue for `bg`, a pale tint of it for `fg` (~12:1), a mid-tone `line`. Bright paper
  tiles would glare at night. Light grounds: pale paper, dark ink of the hue. Paper themes get warmed variants.
- Share the sets between themes (`DARK_SET`, `LIGHT_SET`, `PAPER_SET`) and override per theme only when the ground
  clashes (a warm theme gets warm washes).
- A white-ground picture dropped on a dark theme (a drawing, a diagram) takes `dark:invert-[0.93] dark:hue-rotate-180`.

## Prose

One `.md` class (`@layer components`, Tailwind `@apply`) styles rendered Markdown, and the editor reuses it, so reading
and editing look identical:

- Rhythm: `.md > * + * { mt-3 }`, headings `mt-5`/`mt-6`, list items `mt-1`; `break-words`.
- Lists: `marker:text-brand` (bullets) and `marker:text-dim` (numbers); checked task items `text-dim line-through
  decoration-faint`; checkboxes `accent-brand`.
- Code: inline `font-mono text-[13px] bg-raised border border-line rounded px-1`; blocks `bg-card border border-line
  rounded-xl p-3 overflow-x-auto`. Blockquote `border-l-2 border-line bg-card text-dim`. Links `text-brand`,
  underline on hover with `underline-offset-2`.
- Variants as modifier classes: `.md.reader` (17px, 1.7) and `.md.peek` (13px, tight, clamped by its container).
