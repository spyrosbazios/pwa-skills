# Composition: what goes where, and how much of it

`design-system-craft.md` says how a button looks. This file says how a screen is put together, which is what people
react to first. The numbers come from two apps their owner loves (a news feed, a notes app) and one they rejected (a
media library), all on this stack.

## Contents

- [The idea](#the-idea)
- [Targets](#targets)
- [The frame of a screen](#the-frame-of-a-screen)
- [Recipes by kind of screen](#recipes-by-kind-of-screen)
- [Emphasis and colour](#emphasis-and-colour)
- [Grouping without boxes](#grouping-without-boxes)
- [Say less, show more](#say-less-show-more)
- [The phone is its own design](#the-phone-is-its-own-design)
- [Patterns to avoid](#patterns-to-avoid)

## The idea

**The content is the interface.** People open the app for the headlines, the notes, the films. Everything else is there
to serve that and should be quieter, smaller and fewer than feels natural while building it.

That doesn't mean bare. Quiet chrome is what lets real pictures, meaningful colour, good icons and visible motion carry
the screen. A plain grey page of 12px text is as much a failure as a glowing one.

## Targets

`scripts/look.mjs` prints these for a running app. They are targets, not gates: a reader, a map or a player has other
needs. A miss needs a reason you could tell the owner.

| Measure | Laptop, 1440 × 900 | Phone, 390 × 844 | The rejected app had |
|---|---|---|---|
| Content starts at | 100px or less | 120px or less | 251 to 394px on a laptop |
| Whole items on the first screen | the plan's number; else 18 rows, or 2 rows of 7 posters | 10 rows, or 2 rows of 3 posters | 6 posters |
| Biggest text | 22px, unless it is content (a figure, an article's title) | 22px | 48px page titles |
| Height of controls | 28 to 32px | 40px to touch | 48px on every device |
| Different radii | 4: pill, control, card, sheet | same | 8 |
| `loose`, `small`, `off centre`, `twice`, `cut off`, `sideways` | none | none | `loose` on every screen |

## The frame of a screen

- **Every screen starts with one 32px row at the same height and the same left edge**, so moving between screens moves
  nothing. Where the screen has controls, that row is the controls: the rail already names the page. Where it has none
  (settings, a short list), the row holds the page's name at 17 to 20px. Never a title above a control row, and never
  content jammed against the top with neither. On the phone, a 44px header carries the name and at most two actions, or
  the control row takes its place.
- **One control row, 32px tall**: *where* on the left (tabs or pills), *how* on the right (filter, sort, search). Search
  is 240 to 320px wide with its `/` hint inside. A second row means something belongs in a menu.
- **A heading can be the control.** "Today  Inbox  Upcoming" set as headings, the unchosen ones faint, replaces a title
  plus a tab bar.
- **Width follows the kind of content.** Feeds, tables and grids use the whole pane. Settings, forms and details stop at
  about 46rem. Prose stops at 65 to 75 characters. A label at the far left with its value 1100px away is a width bug, and so
  is a hole in the middle of a row.
- **One grid for the whole page.** Columns beside each other start at the same top and share their gutter; figures share
  their right edge. A side column that starts a little lower than its neighbour reads as something that fell off.
- **Side space is 12 to 16px on both devices**; the gap between groups is 24px, within a group 8 or 12px.
- **The frame holds still.** Header, controls and rail stay where they are while content loads, scrolls and changes. A
  badge, a banner or a wider label never pushes anything.
- **One home per fact and per action.** The theme switch lives in Settings, so it isn't also in the rail. A list shows a
  summary and links to the page that owns the record. A shortcut or the palette may trigger an action; it isn't a second
  button for it.

## Recipes by kind of screen

**List** (feed, tasks, downloads). One line a row on a laptop, 36 to 40px: a CSS grid with fixed columns for short
facts, `minmax(0,1fr)` for the title, `auto` for tags, and a fixed right-aligned `tabular-nums` column for the figure, so
the eye runs down straight edges. Title 14 to 14.5px in `fg`; the rest 12px in `dim` or `faint`. On the phone, two lines
at 60 to 66px: title first, facts under it. The whole row is the target. Actions show on hover and focus, and live in
the context menu; on the phone, a swipe or a long press. Group headings are 12px semibold `dim`, not bars.

**Picture grid** (films, photos, albums). The picture is the tile: no border, no box behind the caption. Posters in
`repeat(auto-fill, minmax(9rem, 1fr))`, gap 16px, three across on the phone; wide pictures two across. Caption one line
at 13px, one faint fact under it. An item without a picture gets a drawn stand-in (its title set large on a tint made
from its name, or its type's icon), never an empty grey rectangle. Every slot in a grid has one shape: a picture of another
shape is cropped to its subject, or sits whole on a ground of its own colours when little would show around it.

**One item.** Over the list (`routing.md`). Its title is content, so it may be 20 to 28px. Then one line of facts, the
main action, and the substance. Everything else is one line until asked for, or in the menu. A side pane is 420 to 480px
when the list beside it still matters.

**Settings.** Laptop: a 200px list of sections beside a column of at most 46rem. Phone: the list of sections is the
screen, each row stating its own status on the right ("16 live", "Dark"), each opening its page. A setting is a row:
label, one line on its effect only when the label can't say it, the control at the right edge of the column. It saves
itself. Things that have a look (materials, themes, layouts, devices) are pictures of themselves, not rows (`visuals.md`).

**Search.** Results as you type, grouped by kind. Before typing, recent and likely things, not a slogan over an empty
page. On the phone the field is at the top and has focus.

**Home, overview, dashboard.** Decide which question it answers first and give that the space; the rest supports it.
Each group's heading links to the screen that owns it. Lists, a chart, a calendar, in one or two columns on one grid. A
wall of equal bordered cards says nothing is more important than anything else; a page with no surfaces at all reads
as a printout. One raised panel for the lead element, the rest on the ground beside or below it, is usually right. When
numbers are compared, show the difference itself, not only the two numbers.

**Form.** Fields in one column, 28 to 32px tall on a laptop, the label above. The first field has focus. One main button.

## Emphasis and colour

- **Weight and brightness carry importance, and they come from the data**: unread, urgent or high-scoring rows are
  semibold in `fg`; ordinary ones regular; done ones `dim`. When everything is semibold, nothing is.
- **The main button is the page's inverse** (`bg-fg text-bg`, which is `--primary` in `design-system.md`), at most one a
  screen, and it is the thing people came to do. If the screen has no such thing, it has no main button: undoing a state
  ("Mark as not watched") is a quiet one. While it can't be pressed it says what is missing ("Enter an amount").
- **The accent says active, chosen or needs attention**, and nothing else. Small and sharp beats large and pale: a 3px
  edge on an urgent row, the active tab, a live dot.
- **Other colour comes from the content**: tiles tinted by their tag, a poster's own colours behind its detail, a type's
  icon in its own hue, a chart. This is where an app gets its warmth, so look for it: an app about colourful things that
  renders in greys and one accent has missed a chance.

## Grouping without boxes

Things are grouped by space first, then by a surface one step up, then by a hairline. A border drawn all the way round is
the last resort, for things that float (menus, dialogs) or are picked up and moved (a note tile).

- A search field, a toolbar, a heading or a settings group gets no card.
- **One panel for the screen's main content is good**: a surface step up, rounded, holding the feed or the lead chart. It
  gives the page depth. Two or more side by side, each with its own border, is the dashboard everyone has seen.
- Never a card within a card. A list inside a panel separates rows with hairlines or nothing.
- Fields and pill tracks are *cut into* the ground: `bg-raised`, no visible border until focus.

## Say less, show more

- No taglines and no sentences explaining the page. A label is one to three words. Helper text only where the effect
  would surprise.
- **If it can be shown, show it**: the thing itself in its own colour and shape, then a mark, then a chart, then words. A state
  that is normal is silent. Which one to use, and when to use none: `visuals.md`.
- Icons with labels in navigation; an icon alone only where it is universal (search, close, more) or its label shows when
  active. An × on a row doesn't say whether it cancels, hides or deletes. A red dot with a number doesn't say what is
  wrong; "1 failed" does.
- Act at once and offer Undo, rather than asking first (`feedback-states.md`).

## The phone is its own design

Same routes and data, a different composition. Ask what a thumb wants on this screen, not how the laptop's fits.

- **No bar with the logo.** The top is content or a 44px header that does something. Seldom-used things (Settings, sort)
  sit at the top or in a menu; frequent ones within the thumb's reach at the bottom.
- The bottom bar is for places or for the content's own controls, and content runs under it with room to scroll clear.
- Side panes become a full-screen layer, menus become sheets, hover actions become a swipe or a long press, and a toolbar
  becomes one row that scrolls sideways or one button that opens a sheet.
- One gesture means one thing everywhere: sideways for next or act, down for away, hold for more.
- Back closes the last thing that opened. The keyboard never covers the field or its Save.

Mechanics: `shells-and-mobile.md`.

## Patterns to avoid

Without direction a model falls back on a handful of looks, and "avoid a generic look" only swaps one for another.
Naming them works. When a first render shows a habit that isn't here, add it to the project's own list (`docs.md`).

| Avoid | Instead |
|---|---|
| A 30 to 48px page title with a tagline under it ("Your collection, ready to enjoy.") | The control row; the rail names the page |
| A count in a badge beside a title | The count, faint, in the tab or the group heading |
| Near-black with a violet or indigo accent, a glow or gradient behind the top of the page | A flat ground, and an accent taken from the subject |
| Every section in a bordered, rounded card; cards within cards | Space, a surface step, a hairline |
| A row of equal stat cards, each a big number with an icon in a tinted square | The one figure that matters, or a chart, or a line of text |
| 44 to 48px controls on a laptop, 12px text adrift in them | Mira's own sizes; the 40px floor under a finger only |
| Rows stretched across the window, label left, value far right | A column of at most 46rem |
| The same control in two places (theme in the rail and in Settings) | One home |
| Grey boxes for missing pictures | A drawn stand-in |
| A badge or chip for every attribute, or for a state that is normal | Plain `faint` text, or nothing; a chip only for something you can act on |
| Inter, Geist or Roboto because it was installed | A face chosen in the plan, with its reason |
| Cream page, serif headings and a terracotta accent; one italic accent word in a heading; 01 / 02 / 03 labels; monospace labels as decoration | The plan's look |
| Emoji, sparkle icons and "AI" gradients | The app's icon set, plain |
| Everything centred in the middle of a wide empty page | Content from the top left, using the width |
