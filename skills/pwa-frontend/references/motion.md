# Motion and micro-interaction

What makes the app feel finished is a handful of repeated rules, not many animations. This file owns all motion; route
transitions are View Transitions (`routing.md`). shadcn components get their motion from Animate UI (`animate all`): never add
CSS keyframes to them.

Motion has to be **seen** to count. When a pane folds, its content moves with it, not only its width; when a row leaves, the
others close the gap; coming back to a screen replays nothing. Watch it run before saying that it works.

## Contents

- [One vocabulary](#one-vocabulary) and [Reduced motion](#reduced-motion)
- [Press feedback, hover, haptics](#press-feedback-hover-haptics)
- [Entering, leaving, reflowing lists](#entering-leaving-reflowing-lists)
- [State changes in place](#state-changes-in-place)
- [Optimistic ticks you can take back](#optimistic-ticks-you-can-take-back)
- [Swipe rows](#swipe-rows), [Overlays](#overlays)
- [Keyboard](#keyboard), [Focus after actions](#focus-after-actions)

## One vocabulary

- Take every value from Animate UI's tokens (`@animate-ui/react/utils/motion`: `spring.*`, `transition.*`, `scale.*`, `blur.*`,
  `shift.*`), never literals in components. Name by role: `spring.reflow` (list gliding), `spring.press`, `spring.pop`
  (popovers, bars), `spring.slide`, `spring.selection`, `transition.fade`, `transition.swap`, `transition.reveal`,
  `transition.sheet` in / `transition.dismiss` out, `transition.menu`.
- Wrap each in `useTempoTransition(token)` so one global pace setting scales everything.
- Enter slower than exit: a thing leaving is already dismissed, so exits use `transition.dismiss` or a plain fade.
- Springs with overshoot (`spring.press`, `spring.pop`) are for small things. Anything under a blur, a label or text uses the
  non-overshooting `spring.slide`: overshoot on blurred text looks like a render bug.
- Transform and opacity only. Animate a bar's length with `scaleX`, never `width`. Blur only on small surfaces; a large one
  (a tile grid) gets `blurred={false}` and fades alone.
- Nothing animates per streamed token, and nothing loops except a spinner or a "working" shimmer.

## Reduced motion

- Follow the OS only, no in-app switch. Root: `<AnimateUIProvider>` plus `<MotionConfig reducedMotion="user">`, which turns
  transforms into fades for every Motion element at once.
- Plain CSS gets its own query: loops become a pulse, coarse-pointer press scale is wrapped in
  `@media (prefers-reduced-motion: no-preference)`.
- JS that moves things by hand needs a helper: `calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches`. Smooth
  scrolls become jumps, the splash fade's timeout becomes 0, a View Transition wipe is skipped, a shake does nothing.

## Press feedback, hover, haptics

- Touch: every button scales to .97 from **one global CSS rule**, not per-component classes. The spring is exported as a CSS
  `linear()` curve (Animate UI's `css-timing.mjs spring.press --property scale` prints it, 400 ms) and applied only to `scale`;
  list colour transitions again at 150 ms beside it.

  ```css
  @media (any-pointer: coarse) and (prefers-reduced-motion: no-preference) {
    [data-variant][data-size] { transition: scale 400ms linear(/* generated */), color 150ms, background-color 150ms; }
    [data-variant][data-size]:active:not(:disabled) { scale: .97; }
  }
  ```
- Hover is a mouse-only feature: gate it on `(hover: hover)`. Under a finger a hover state sticks after the tap.
- A selection highlight is **one** element that glides between options (Animate UI Highlight, hover-capable pointers only); a
  tab underline or tab-bar pill likewise. One popup for a row of tooltips that glides and resizes between targets, instead of
  one popup per target.
- Give a phone a vocabulary of haptics, one place (`lib/haptics.ts`, `navigator.vibrate?.()`, Android only): `tap` 5 ms (tab
  switch), `tick` 8 (done, threshold crossed), `start` 15, `success` [8,40,8], `error` [20,60,20]. A feel means one thing everywhere.

## Entering, leaving, reflowing lists

The list recipe, used for every list that gains or loses rows:

```tsx
<AnimatePresence mode="popLayout" initial={false}>
  {rows.map((r) => (
    <motion.li key={r.id} layout="position" transition={move}      // move = spring.reflow
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, transition: fade }} />
  ))}
</AnimatePresence>
```

- `initial={false}` on the presence: the first paint is still, and the flag reaches nested motion elements, so an empty list
  that first paints empty doesn't animate its empty state in.
- `mode="popLayout"` lets siblings close the gap while the leaver fades; `layout="position"` (not `true`) glides position without
  stretching content. Section headings glide with the same `layout="position"` so they follow their rows.
- A row that is leaving must be **inert and hand its focus on** (see Focus). Entering is `y: 8` and a fade, never a long slide.
- Grids may glide between column counts on a wide screen only; on a phone they cut.
- A box that follows its content's height (a thinking line, a hint under a field) uses Animate UI `AutoHeight`; it starts from 0, so use it
  only where the box starts empty.
- A number that changes (counts, totals) is a Sliding Number that **starts at its value** (`initiallyStable`): digits roll on
  change, never count up on mount.

## State changes in place

Three small shared components cover most of the polish; build them once.

- `Swap` (`id` changes, children swap): old fades out through a light blur (`blur.icon`) while the new comes in, `mode="popLayout"`,
  `initial={false}`. Opacity and blur only: text never scales.
- `Turns`: stack every possible label invisibly in one CSS grid cell (`[grid-area:1/1]`) so the control is as wide as the widest
  state and never jumps when "Save" becomes "Saving…". Never guess a `min-width` in `ch`.
- `Loaded({loading, skeleton, children})`: the skeleton fades out as content fades in from `blur.surface`, overlapped in the same
  box; content present at mount shows at once. A `frame` prop sizes the box around both.
- `useShake()`: a field in error shakes once (`x: [0,-s,s,-.66s,.66s,-.33s,.33s,0]` with `shift.shake`), called per failure not
  per keystroke, skipped under reduced motion. Colour and message carry the error; the shake only draws the eye.
- Empty states fade and rise once on `spring.slide`; no loop.

## Optimistic ticks you can take back

Completing an item does not write immediately.

1. Show it ticked and faded in its list at once, haptic `tick`.
2. Wait a grace period (1.5 s, one constant shared by core and UI) with a timer per id (`ticker(settle)`: `toggle`, `cancel`, `flush`).
3. A second tap inside it cancels, nothing was written. On touch also show a toast "<title> done" with Undo for that period
   (a finger has no hover to see the box by).
4. When the timer ends, write and let the row leave through its exit animation. An un-tick writes at once and lingers 1.5 s.
5. Flush all waiting ticks on `visibilitychange: hidden` and `pagehide`; a timer may never run once the page is gone.

The grace period replaces a confirm dialog and the animation does the explaining.

## Swipe rows

A swipe is a Motion value (`x`) the row follows the finger with; the revealed action's icon reads it through
`useTransform(x, [0, w*.6], [0, 1])` for opacity and `[0, w]` → `[.6, 1]` for scale, so the icon grows as you pull. Cross
a threshold with a `tick` haptic. Rows use `touch-pan-y` on coarse pointers so vertical scroll wins.

## Overlays

- Dialog, popover and sheet motion comes from Animate UI over the primitive. Full-screen viewers pass `data-side="bottom"` on a
  phone so they slide up like a sheet, and `transform-origin` at the last press so they grow from the tapped thing.
- Command palettes open all day from the keyboard: a quick fade plus slight `scale.menu`, not the dialog's tilt. Overlay colour
  is one theme scrim, set by `[data-slot$="-overlay"]` in CSS.
- Sheets dragged down to close use Motion drag with velocity thresholds; dismiss on `transition.dismiss`.
- A theme or accent change wipes with a View Transition (`document.startViewTransition`, curve from the same timing script);
  skipped under reduced motion.
- Shared-element growth (card → page) is a View Transition with one `view-transition-name` assigned **only for that
  navigation** (set before, cleared after), so the box grows and its face crossfades; closing shrinks back if the card is
  still on screen. Names left on elements permanently break unrelated transitions.

## Keyboard

- One global `keydown` handler in the shell: `mod+k` palette, `mod+/` assistant, and single letters (`n` new, `q` quick-add, `/`
  search, `[` sidebar) only when not typing: `typing(e)` checks `isContentEditable`, inputs, textareas, and no modifier keys.
  Single letters also skip while any `[role=dialog],[role=alertdialog]` is open. Always `preventDefault` when you consume.
- The mod+k toggle closes as well as opens. Show each shortcut in the tooltip or menu item it triggers.
- The palette is the keyboard's whole app: every route, create action and setting is a command; it fades in with no tilt and
  focuses its input on open.

## Focus after actions

- A leaving list item calls `useLeaving(fallbackSelector)`: on `!useIsPresent()` it moves focus to the next (else previous)
  sibling's first `button, a, input` with `preventScroll`, else to the closest ancestor matching the fallback, and sets
  `el.inert = !present`; a take-back makes it live again. Without this, ticking a row drops focus to `body`.
- After an overlay closes, focus returns to what opened it (the primitive does it; don't steal it back with autofocus).
- Audit what moves and costs: `bun x @animate-ui/cli@latest audit src`.
