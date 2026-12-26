# Two shells, and the phone done properly

The mechanics of both shells. What each one should show, and why the phone is its own design: `composition.md`.

## Contents

- [One app, split at `md`](#one-app-split-at-md)
- [The shell frame](#the-shell-frame)
- [Viewport, safe areas, status bar](#viewport-safe-areas-status-bar)
- [The on-screen keyboard](#the-on-screen-keyboard)
- [Sheets vs dialogs, per breakpoint](#sheets-vs-dialogs-per-breakpoint)
- [Touch](#touch): targets, hover-only chrome, long press, swipe, reorder
- [Tab bar](#tab-bar-below-md) and [The sidebar](#the-sidebar-rail-lg-up)
- [Back, and links in](#back-and-links-in)
- [Offline copy and wake lock](#offline-copy-and-wake-lock)

## One app, split at `md`

`components/shell.tsx` (rendered by the `_app` layout route) picks the shell with a media query hook
(`useMedia("(min-width: 768px)")`, built on `useSyncExternalStore` over `matchMedia`, so it never renders a stale
answer). Never pick it by user agent: a resized laptop window must get the phone layout too.

| | `md` and up (laptop) | below `md` (phone) |
|---|---|---|
| Navigation | left rail + app bar | bottom tab bar |
| Detail | page or side pane over the list | full-screen layer sliding up |
| Secondary panels | side panes, popovers | sheets and drawers from the bottom |
| Menus | dropdown / context menu on right-click | long-press opens a drawer or menu |
| Search | command palette (⌘K, shadcn `Command`) | a search screen or drawer |
| Grids | as many columns as fit | 2 columns, 3 for posters |

The **same route components** render inside both. Only the frame and a few pickers (popover vs. drawer) differ.
Wrap each such choice once (`<Pick>`, `<FormSheet>`, see Sheets below) instead of branching in every screen.

Three tiers, not two, when the shell has a rail and a side panel:

- below `md`: tabs, sheets, one screen at a time;
- `md` to `lg`: no rail, but a slim **app bar** whose icon buttons (Views, Assistant, Search, New) are the touch way to
  everything the keyboard shortcuts do; the rail opens as a left sheet;
- `lg` up: the rail, always there. A side panel (assistant, inspector) docks beside the page from `xl`, and *covers*
  the page below it, so the page is never squeezed under its working width.

Split by **window, not device**, everywhere a setting is involved: layout preferences (start screen, tab order, which
rail items show) live in the synced prefs under `phone` and `desktop` keys chosen by the same media query. A narrowed
laptop window follows the phone's choices; a phone in landscape at `md` follows the desktop's.

Split **touch rules by pointer, not width**: `@media (any-pointer: coarse)` (a finger is among the pointers) gates tap
targets, press feedback and always-visible chrome. A wide tablet has no hover either. Gate hand-written hover motion
with `(hover: hover) and (pointer: fine)`: touch browsers fire `mouseenter` on a tap and never `mouseleave`, so a hover
state sticks.

## The shell frame

```tsx
export const INSETS = "pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]";

<div className={cn("relative flex h-dvh flex-col overflow-hidden", INSETS, bar && "max-md:pb-0")}
     style={{ "--tab-bar": "4.75rem", "--under-tabs": bar ? "calc(var(--tab-bar) + env(safe-area-inset-bottom))" : "0px" }}>
  <div className="flex min-h-0 flex-1">...rail | <div data-vt="page"><Outlet/></div> | dock...</div>
  {bar && <div className="pointer-events-none absolute inset-x-0 bottom-0 z-50 pb-[env(safe-area-inset-bottom)] md:hidden"><TabBar/></div>}
</div>
```

- The root is `h-dvh overflow-hidden`: **nothing scrolls the window**. Every screen owns an inner scroller, which is
  also what makes per-list scroll restoration (`scroll-and-paging.md`) work and keeps the bars from moving.
- Insets on all four sides (left/right matter in landscape with a notch), applied once on the frame. The bottom inset
  is dropped (`max-md:pb-0`) when the tab bar is there, because the bar takes it as its own padding.
- The tab bar **floats** (a pill, `pointer-events-none` strip around it, `pointer-events-auto` on the pill), and the page
  runs on under it. So each scroller ends with `pb-[calc(var(--under-tabs)+1.5rem)]` and the last row can scroll
  clear. One CSS variable, set by the shell, is the single source for "how much is covered at the bottom": the
  tab bar, a full-screen panel (`pb-(--dock-bottom)`) and bottom-pinned buttons all read it. When the keyboard is up
  the variable becomes `0px` and every one of them reflows with no per-component code.
- A detail layer (note, item) is `absolute inset-0 z-20` over the shell content and covers the tab bar. The screen
  underneath stays mounted with `invisible` + `inert` (no focus, no taps, no screen reader) so closing is instant.
  The tab bar is likewise kept mounted, `invisible` + `inert`. The layer gives itself `max-md:pb-[env(safe-area-inset-bottom)]`
  because the frame dropped it.
- Overlays moving focus: focus the layer on open (`tabIndex={-1}`, `preventScroll`), and on close return it to the
  element that opened it, in a `requestAnimationFrame`, after the screen underneath is live again (a hidden or inert
  element cannot take focus). Read `document.activeElement` in `useState`'s initialiser, before the effect moves it.
- Global keys (`/`, `n`, `a`, `[`, ⌘K) are ignored while typing (`typing(e)`) and while any `[role=dialog]` is open.

## Viewport, safe areas, status bar

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content" />
<meta name="theme-color" content="..." />   <!-- set by the boot script and on theme change -->
```

- `viewport-fit=cover` lets the app draw under the notch and the gesture bar; the frame pads with `env(safe-area-inset-*)`.
  Bottom bars and sheet action rows use `pb-[max(0.75rem,env(safe-area-inset-bottom))]`: a floor so a phone with no
  inset still has air, the inset when there is one. A top-anchored overlay (search dialog) uses
  `max-sm:top-[max(0.5rem,env(safe-area-inset-top))]`.
- Size the app with `h-dvh`, never `100vh`. With `interactive-widget=resizes-content`, `dvh` also shrinks for the
  on-screen keyboard, so the layout simply refits: no JS measuring.
- `theme-color` is the page ground (not the brand colour), so the status bar and the app melt together. Update it
  whenever the theme or accent changes. It must also be in the manifest (`pwa.md`).
- Installed, **the page is the app**: on `html, body` set `overscroll-behavior-y: none` (a pull at the top of a list
  must not reload the app or rubber-band the chrome) and on `html` `touch-action: manipulation` (no double-tap zoom
  delay; pinch still works). Inner scrollers that sit inside sheets use `overscroll-behavior: contain`.

## The on-screen keyboard

```ts
const KEYBOARD_MIN = 120;                       // a URL bar moving is less than this
const tall = Math.max(tall, vv.height);         // remembered full height
const shrunk = tall - vv.height >= KEYBOARD_MIN;
// focusin on a text field (touch only) -> up; focusout to a non-field -> down
// visualViewport resize: not shrunk but a field is still focused -> blur() it, up = false
```

- `useKeyboard()` is true when a text field is focused on a touch screen **and** `visualViewport.height` has shrunk
  by ≥120 px. Focus alone isn't enough: Android's Back closes the keyboard and leaves the field focused. When the
  viewport grows back, blur the field so its focus ring goes with the keyboard. Non-text inputs (checkbox, radio,
  button, range, file, color) do not count as fields.
- Hide the tab bar and floating buttons while it is up (a composer or a form is sitting on the keys). Everything that
  reserves room for the bar reads the shell variable, so it collapses together.
- Pass `repositionInputs={false}` to the vaul `Drawer` when the viewport already resizes with the keyboard: otherwise
  vaul shifts the sheet a second time and it jumps.
- A form in a bottom sheet is three rows: title (fixed), fields (`min-h-0 flex-1 overflow-y-auto`) and an action
  bar (fixed, safe-area padded). Only the fields scroll, so **Save stays above the keyboard**. Cap the sheet with
  `max-h-[92dvh]`, not `vh`.
- A command palette on a phone anchors to the top, not the centre, so the keyboard leaves the results the rest of the
  viewport.

## Sheets vs dialogs, per breakpoint

Write each choice once, as a component whose two bodies share children:

| Component | `md` and up | below `md` |
|---|---|---|
| `Pick` (trigger + body) | `Popover` beside the trigger | bottom `Drawer`, grab handle, centred 15px title |
| `FormSheet` + `SheetForm` | centred `Dialog` | bottom `Drawer` (`max-h-[92dvh]`), pinned action bar |
| Open item as a drawer | right `Sheet`, `sm:max-w-xl`, X button | bottom `Drawer` `h-[92dvh]`, chevron-down button |
| Views menu (rail) | docked rail | left `Sheet` (`w-64`) |
| Search | palette dialog | sheet from the top edge |

- A `InSheet` context marks "inside a sheet". A `Pick` opened from inside a sheet renders vaul's **`NestedRoot`**, so
  the two sheets stack instead of fighting for the overlay.
- A sheet's anatomy: grab handle, centred title (`text-[15px] font-semibold`), a body that scrolls
  (`min-h-0 flex-1 overflow-y-auto px-4`), bottom padding `max(1rem, env(safe-area-inset-bottom))`. Sheets are
  pulled down to close; every one also has a visible close button (chevron-down on phone: it says "down").
- A sheet that closes by navigation (item drawers) closes **once per opening**: a step back takes a moment to land,
  and a second `history.back()` from a double tap would leave the screen under it too.
- A sheet closing keeps its last content rendered while it slides away (`useState` holding the previous id), or the
  card empties mid-animation.
- Overlay backdrops are the theme's scrim token on `[data-slot$="-overlay"]` (generated `ui/` files can't carry it).

## Touch

- **Tap targets ≥ 40 × 40 px, under a finger only.** Never as a size for every device: the laptop keeps
  `design-system-craft.md`'s control sizes. Set a floor in `index.css` instead of editing generated components; a control
  that must *look* small (a tick box, a corner delete) keeps its look and grows its target with `hit`:

  ```css
  @media (any-pointer: coarse) {          /* a finger is among the pointers: not a width query */
    /* a button's own attributes: as the child of a menu's or dialog's trigger, its data-slot is the trigger's */
    [data-variant][data-size], [data-slot="input"], [data-slot="select-trigger"] { min-height: 2.5rem; }
    [data-variant][data-size^="icon"] { min-width: 2.5rem; }
  }
  @utility hit {                          /* the element must be positioned */
    @media (any-pointer: coarse) { &::after { content: ""; position: absolute; top: 50%; left: 50%;
      width: max(100%, 2.5rem); height: max(100%, 2.5rem); transform: translate(-50%, -50%); } }
  }
  ```
- **A finger has no hover, so a press is the only answer a button gives**: the press scale and the haptics vocabulary are
  in `motion.md`. Tiles use `whileTap`.
- **Hover-only chrome**: hide with `@media (hover: hover)` only; on touch it is always visible (a tile's select chip,
  a picture's corner delete). Anything revealed on hover is reachable by tap or long-press.
- **Text selection**: `any-pointer-coarse:select-none` on tiles and rows that long-press, and nothing else. Prose,
  editors and reading views stay selectable. While a multi-select mode is on, `select-none` on the whole list.
  Also `-webkit-touch-callout: none` where a long-press has its own menu.
- **Long-press** (`useLongPress`, 500 ms, cancelled by >10 px movement, a scroll, or an early lift):
  - touch and pen only (`pointerType !== "mouse"`, `isPrimary`); a mouse has `contextmenu`;
  - swallow the click that follows the lift (`onClickCapture` with a `fired` ref) so holding a tile does not open it;
  - a portal's events bubble through React to the element it was rendered under: act only when
    `e.currentTarget.contains(e.target)`;
  - Android fires `contextmenu` itself around the same moment: whichever of the two arrives first acts and sets
    `fired`, the other is ignored.
- **Swipe a row** (`useSwipe`, geometry in a pure `lib/swipe.ts`), pointer events, not touch events:
  - the row's CSS is `touch-action: pan-y`, so the page still scrolls vertically and only sideways comes to you;
  - claim the gesture after 10 px sideways and only if |dx| ≥ |dy| (otherwise it is a scroll: let go); then
    `setPointerCapture`;
  - the row follows the finger at **half speed** (friction 2) and is clamped to the width of what it uncovers;
  - action thresholds are fractions of that width (64 of 96 px to trigger; 56 of 80 px to leave Delete exposed). Past
    the threshold: `haptic("tick")`. A destructive action is exposed as a button, not run on release;
  - position is a Motion value (`useMotionValue`), not React state: a finger moves it with no render, release
    animates it on a spring, a press during the glide takes over from where it is. Only "which side is uncovered" is
    state;
  - with an action exposed, a pointerdown anywhere else (capture phase) closes the row; the click that ends a swipe is
    swallowed;
  - a press on `[data-swipe-skip]` (the revealed button) or while a reorder drag is active is never a swipe.
- **Reorder by drag**: one pointer-events path for mouse and touch. A mouse lifts a row after 6 px; a finger lifts it
  after holding still 400 ms (moving first means scrolling or swiping), then the page is kept from scrolling and the
  list auto-scrolls near its edge (56 px zone, up to 16 px/frame). Escape or a cancelled pointer drops it back.
- `font-size` ≥ 16px on inputs, or iOS zooms in on focus.

## Tab bar (below `md`)

- 3–6 tabs, each a `<Link>` or `goView` (intent preload, real URLs). The active tab is read from the route, never
  from state. Settings is always present (it is where the bar is configured).
- **The active tab shows its icon and label; the others are icons.** One highlight capsule glides between them on a
  spring and its width follows on a slower spring (a width chasing the label's fold at the glide's pace shrinks the
  capsule to a circle mid-way). Optionally the owner picks `active | always | never` for labels.
- A tab that is not a route (an assistant panel opened whole) is "in front" while open; it pushes a history entry
  (see Back), so any other tab leaves it.
- A tab whose screen has sub-lists (Tasks) remembers the last list in front and returns to it; at first it opens the
  owner's chosen list.
- A dot on a tab means "something finished while you were elsewhere" (`bg-warn`, `top-2 right-2`); it clears when
  the tab opens and is part of the accessible name (`Ask, new answer`).
- `haptic("tap")` on a tab press. Hidden under the keyboard. Tapping the active tab again scrolls its list to the top.
- If tabs are user-orderable or hideable, keep that in the synced preferences under `phone`, not per device.
- Disable the bar's own scroll-hide behaviour: folding it would not give height back (it floats) and would move
  the shell variables under a scrolling page.

## The sidebar (rail), `lg` up

- Width 240, **foldable to 60** (icons only). Animate the aside's `width` alone, on the shell's reflow spring; the
  page beside it reflows with it. Every icon keeps its x so it does not slide, labels fade (`opacity-0`,
  `whitespace-nowrap`, clipped by `overflow-hidden`) rather than wrap or ellipse. A folded item names itself in a
  right-side tooltip; an open one does not need one.
- Folding is **this window's state** (localStorage, a typed `persisted` store), not a synced preference: it is
  about the screen, not the person. Keys: `[` toggles, plus the rail's last button (`PanelLeftClose` / `PanelLeftOpen`).
  What the rail lists, and its order, is synced, per layout.
- Structure top to bottom: brand (to Home), a search button showing its shortcut in a `Kbd`, the primary views with
  counts (`tabular-nums`), a spacer, then the footer group (filter/lens switcher, settings, fold). One shared
  highlight glides between the active items; Home has none.
- The same `Rail` component renders inside the left sheet at `md`–`lg`; it takes an `onPick` to close the sheet and
  gets no `fold` prop there.
- Active item: `aria-current="page"`, accent background, brand text. Inactive: dim text, muted background on hover.

## Back, and links in

- Every overlay a user would expect Back to close (detail, full sheet, search, an assistant panel opened whole) is a URL
  state or a history entry, so the system Back gesture closes it. Small transient popovers are not: Back would
  feel broken if it closed a tooltip.
- **Opened by a step, closed by a step.** Opening an item from inside the app pushes a history entry marked in
  `history.state` (`taskFrom: true`); closing is `history.back()` only if that mark is set and `canGoBack`, so the
  screen under it is exactly as it was. An item opened by its address has no mark: closing `replace`s the address
  without it. Opening another item while one is open `replace`s the entry and keeps the mark.
- A **non-route overlay** (an assistant panel as a tab) is a history entry of its own: opening pushes
  `{ ...state, ask: true }`; it is open exactly while the entry has that flag; closing it in place calls `back()`.
  Anything that navigates from inside it (a note picked in the chat, another tab) leaves the entry, so nothing else
  has to close it. Guard the effect with the previous state, or React Strict Mode pushes twice.
- A shareable address for each thing (`/note/$id`) is a route that `redirect`s with `replace: true` into the
  layer on the current screen (`/?note=<id>`), so Back leaves rather than returning to the redirect.
- A launcher/widget address with a transient flag (`?ask=1`) is consumed on arrival: `navigate({ replace: true })`
  without the flag first, then act. A step back then does not repeat the action.
- A notification tap on an open app must not reload it. The service worker focuses the window and
  `postMessage({ type: "navigate", url })`; the page validates `/^\/(?![/\\])/` (same-origin path only) and calls
  `router.navigate({ href })`, so an unsaved draft survives.

## Offline copy and wake lock

The connection pill and when it may speak: `feedback-states.md`.

- Settings has "Clear offline copy"; it refuses while any edit has not reached the server, and reloads after, so
  nothing in memory writes the cache back (disable the persister first).
- Hold the screen awake only while something the owner is talking to would be cut off (a live voice session):
  `navigator.wakeLock.request("screen")`, taken again on `visibilitychange` to visible (browsers release it when hidden),
  released on end, silent if refused.
