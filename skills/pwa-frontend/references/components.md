# Components: pick by what the user is doing

Start from what the person is doing, never from the component's name or from what the last screen used. Read this for
every new screen and every component audit, and look here before building a control by hand.

Names are shadcn/ui's. `bunx --bun shadcn@latest docs <name>` prints the current API. What moves, and how, comes from
Animate UI ([below](#animate-ui)). A state, an amount or a trend is a drawing before it is a component: `visuals.md`.

## Choosing and entering

| The user is... | Laptop | Phone | Not |
|---|---|---|---|
| picking one of 2 to 5 | `ToggleGroup` | `ToggleGroup`, or a `Drawer` list | a `Select` that hides three words behind a press |
| picking one of 6 to 15 | `Select` | `Drawer` list | a wall of radio buttons |
| picking one of many (searchable) | `Popover` + `Command` | `Drawer` + `Command` | a `Select` to scroll through |
| picking how something will look | tiles that show the outcome | same, 2 or 3 across | a `Select` of names |
| picking several | `Checkbox` rows; `Popover` + `Command` with ticks when there are many | same, in a `Drawer` | a field that hides what is already picked |
| turning a setting on or off | `Switch`, which acts at once | same | a `Checkbox` with a Save button |
| ticking an item, or a line of a form | `Checkbox` | same | a `Switch` |
| setting a rough amount | `Slider` with its value beside it | same | a number field |
| setting an exact amount | `Input` in an `InputGroup` that shows the unit | same, `inputMode="decimal"` | a `Slider` |
| picking a date | `Popover` + `Calendar`, with Today and Tomorrow as one press | `Drawer` + `Calendar` | three selects |
| filling a short form | `Dialog` | `Drawer` with pinned actions | a page of its own |
| filling a long form | the detail layer, `Field`s in groups | full screen | a `Dialog` that scrolls |

## Reading and opening

| The user is... | Laptop | Phone | Not |
|---|---|---|---|
| scanning a list of one kind | rows on one grid (`composition.md`, List) | two-line rows | a card per item |
| comparing items by several facts | `Table`; TanStack Table once it sorts or filters | two-line rows, the compared fact at the right edge | a table that scrolls sideways |
| reading or editing one item | detail layer (`?item=`) as page or side pane | full-screen detail layer | a `Dialog` |
| peeking at something linked | `HoverCard` | a tap opens it | a fact that only hovering can reach |
| working in two panes at once | `Resizable`, its size remembered | one pane at a time | two half-width columns |
| looking through pictures of one thing | `Carousel` | same, by swipe | a `Carousel` for things that fit in a grid |
| revealing optional detail | `Collapsible` for one, `Accordion` for several alike | same | hiding what most people came for |

## Acting

| The user is... | Laptop | Phone | Not |
|---|---|---|---|
| doing something that Undo can cover | act at once, sonner toast with Undo | same | a dialog that asks first |
| doing something that can't be undone | `AlertDialog` | same | a toast |
| acting on an item | `DropdownMenu`, and `ContextMenu` on right-click | long-press → `Drawer` menu | a row of icon buttons on every row |
| acting on several items | a selection mode with one action bar | same, above the tab bar | checkboxes that are always there |
| taking one action that has variants | `ButtonGroup`: the usual one, and a menu | the usual one; the rest in a `Drawer` | two buttons of equal weight |

## Moving around

| The user is... | Laptop | Phone | Not |
|---|---|---|---|
| jumping anywhere, searching | `Command` palette (⌘K) | search screen or drawer | a search page with a hero |
| switching sections of one screen | `Tabs` bound to `?section=` | same, or a section list → page | an `Accordion` used as navigation |

## Being told

| The user is... | Show | Not |
|---|---|---|
| waiting for content | `Skeleton` in the content's shape (`feedback-states.md`) | a spinner in a content area |
| waiting for their own press | the button's label swapped, with a small spinner in it | a page overlay |
| waiting on a long job | `Progress` in the job's row, or a ring where there is no width (`visuals.md`) | a dialog to stare at |
| told that something happened | sonner toast, only if the screen doesn't already show it | a banner |
| told that something here needs them | one `Alert` line where the problem is, with the button that fixes it | a badge in a corner |
| looking at an empty list | `Empty`, with what fills it | a bare "No data" |
| wondering what an icon does | `Tooltip` on the laptop; on the phone, a visible label | instructions in a tooltip |

## Animate UI

- `bunx @animate-ui/cli@latest animate all` gives every shadcn component above its motion. Nothing here needs motion written
  by hand first.
- For anything custom, look in the installed `animate-ui` skill's `references/catalog.md` before writing it. Worth reaching for:
  the gliding highlight behind a chosen item, tabs with sliding panels, the bottom bar, Sliding Number for a figure that
  changes, Auto Height, the pinned list, the copy button.
- **Leave the show pieces to landing pages**: text effects, particles, tilting cards, custom cursors and animated
  backgrounds. In an app that is open all day they are in the way by the second day.
