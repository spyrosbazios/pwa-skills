# Feedback states: loading, empty, error, toasts, copy

What the app says while it works, when it has nothing, and when it fails. Polish here is mostly **restraint**: say
little, say it late enough that fast paths stay silent, and never move the layout.

## Loading: pick by duration and place

| Situation | Show | Why |
|---|---|---|
| Data already in cache or local copy | Nothing; paint whole on the first frame | The loader awaited it, so there is no flash to hide |
| A list or detail waiting on data | Skeleton of its real layout | The page keeps its shape; nothing shifts when data lands |
| A cold route slower than 400 ms | `defaultPendingComponent` (shell skeleton or a small centred spinner), `defaultPendingMs: 400`, `defaultPendingMinMs: 300` | Under 400 ms no pending UI exists; once shown, it stays 300 ms so it never flickers |
| A refetch with data on screen | Keep the data; at most a faint progress hint | A skeleton replacing shown content feels like losing it |
| A button or inline action | `Loading03Icon` (Hugeicons, `animate-spin`, `size-3` to `size-4`) inside the control, label swapped to "Saving…" | Spinners belong to an action, never to a content area |
| A long job (import, export) | `toast.loading` with an id, then update the same toast | One surface, one outcome |

- Pending component: `role="status"` and `aria-label="Loading"`, icon `size-5 text-faint`. Quiet, never a full-page overlay.
- **Skeleton to content swap in place.** A `<Loaded loading skeleton>` wrapper cross-fades: skeleton `exit={{ opacity: 0 }}`
  while content enters from `opacity 0` and a light blur (`blur(4px)` to `0`), overlapping in `AnimatePresence
  mode="popLayout"` with `initial={false}` (content already there at mount shows at once). Turn the blur off for very large
  surfaces (a masonry of tiles): the filter is costly to paint, so they fade alone. Skeleton `aria-hidden`.
- **Skeletons imitate the content**: same heights, grid and radii. For a gallery, a few fixed "shapes" (picture or not, title
  width 0.5 to 0.9, 1 to 4 text lines, last line 60% wide, optional tag pills) so it reads as notes, not grey bars.
  A task row skeleton is `h-10 rounded-xl`; five of them. `animate-pulse rounded-md bg-muted` (tokens, not colours).
- Pulse only the placeholder; never animate the page around it.

## Empty states

- One component in the app's kit, on shadcn's `Empty`: a quiet icon and one line, centred.
- **Copy says what it is and what puts something here**, in one short sentence: "Nothing waiting. New tasks land here."
  "No saved chats yet. A chat lands here with its first message." A filtered list says why: "No tag matches “sun”." Not
  "No data" and never a sad face.
- A keyboard hint line (`Press <Kbd>Q</Kbd> to add one`) only on fine pointers (`any-pointer-coarse:hidden`).
- Distinguish empty from failed from not-available: "The server can't be reached." vs "Talk isn't set up on this server."
- An empty state never replaces a skeleton: wait for `isPending` to end first, or the empty line flashes on every load.

## Quiet status that never shifts layout

- **Connection pill.** A small `rounded-full` pill floated `absolute top-2 inset-x-0 pointer-events-none z-40` (takes no room,
  moves nothing), `role="status"`, `WifiOff` or `CloudUpload` icon at `size-3.5`, `text-xs`. It fades in through a light blur.
  Rules: show "Offline" only after it has held **3 s** (one failed request or a stream blip on returning from the
  background would otherwise flash it); show "N changes waiting" only when a sync *failed* with edits waiting, not
  while an edit simply waits its 1.5 s turn; conflicts are not its business. A changing count swaps in place.
- **Save indicator** in the editor header, four states, one line each: `Saved` (`Check`), `Editing…`, `Saving…`
  (`Loader2` spinning), `Not saved` (`TriangleAlert`, error token). Render them in a fixed-width box that swaps the child
  in place so the neighbours never jitter, `aria-live="polite"`. On phones hide all but `error`.
  Debounce the autosave 800 ms after the last keystroke, serialise saves (one in flight), keep unsent text on failure and
  retry on the next keystroke. Flush on leaving the editor and on `beforeunload`.
- **A busy button** swaps its own label in place ("Reload" to "Reloading…") through a light blur, and reverts after ~4 s if
  the hand-over never happened, so it never sticks on "…" for good.

## Errors and conflicts

- One `message(e)` helper turns anything into words for a toast: the server's `message`, else `HTTP <status>`, else
  "The server can't be reached." Typed errors (`Conflict`, `Offline`, `NotFound`) are matched before it.
- **Fire-and-forget writes** go through `report(promise)`: it catches, fires the `error` haptic and `toast.error(message(e))`.
  No unhandled rejection can be silent.
- **A form field in error** shakes once (a few dying swings, once per failure, not per keystroke; not under
  reduced motion) and keeps the message and colour as the real signal. Never only a toast for a field. See `forms.md`.
- **Bulk failures sum up in one toast**: "Couldn't archive 2 of 5 notes: reason; reason". Never five toasts.
- **Merge conflicts, in three tiers**: (1) edits to different parts merge silently and a small toast says so ("Merged with an
  edit made on another device."); (2) overlapping edits **write nothing**, and an alert dialog shows "Made here" and "On the
  server" side by side with two verbs, "Keep mine" and "Use the server's"; (3) whatever a choice would discard is kept
  (`lost`) with "Restore mine" and "Dismiss". Say what is true: "Nothing was sent."
- A thing deleted elsewhere: "This was deleted on another device." Toast, then leave the screen gracefully.
- Route `errorComponent`: icon, one plain line, **Try again** (`router.invalidate()` plus `reset`) and a way home. The
  root `notFoundComponent`: "Nothing lives at this address." plus a **Go Home** button.

## Toasts (sonner)

- Mount one `<Toaster>` in the root; map its icons to Hugeicons (`CheckmarkCircle02Icon`, `InformationCircleIcon`, `Alert02Icon`, `CancelCircleIcon`, `Loading03Icon`)
  and its colours to tokens (`--normal-bg: var(--popover)`, `--normal-border: var(--border)`, `--border-radius: var(--radius)`).
- **Toast what the screen doesn't already show.** A routine save has no toast (the indicator says so). Toast: failures,
  results that left the screen ("Link copied", "Archived"), and anything undoable.
- **Undo, not "Are you sure?".** Archive, remove, tick and bulk changes act at once and toast with
  `action: { label: "Undo", onClick }`. Reserve a confirm dialog for what can't be undone (clear data, delete account).
  For a tick, the toast's `duration` equals the take-back window, and a second tap on the box dismisses the same toast.
- **Give a toast an `id`** whenever its state can change (an update, a busy label, a per-item tick): the same id updates it
  in place instead of stacking. `toast.dismiss(id)` when the action is cancelled elsewhere.
- Persistent toast for an app update: `duration: Infinity`, actions "Reload" and "Later". "Later" hides it until the next
  hourly check. Never swap the page under an open editor.
- `toast(title, { description })` for an assistant-run result: title is what happened, description is its closing line.
- Pair failure toasts with the `error` haptic; success haptics only where the gesture has no other feedback.

## Copy: the voice

- **Plain, short, sentence case, no exclamation marks, no "Oops", no "Successfully".** Past tense for what happened
  ("Archived", "Deleted “Title”"), present for state ("Offline", "Up to date").
- **Name the thing** with curly quotes around user titles: `Deleted “${title}”`, never "Deleted successfully".
- **Say what is true and what to do** in that order: "You're offline: this can't be saved until the server is
  reachable." "Changes made here haven't reached the server yet." One clause each, joined with a colon or a period.
- Counts agree: "1 change waiting", "2 changes waiting". Use `…` (not `...`) for ongoing: "Saving…".
- Buttons are verbs naming the effect: "Keep mine", "Use the server's", "Go Home", "Try again". Not "OK" or "Submit".
- Treat the owner as an adult: no apologies, no blame ("Didn't catch anything. Try again a little closer to the mic.").
- Write every string once, in the file that owns the feature, as a `Record<State, string>` when it varies by state
  (`EMPTY[kind]`, `STATUS[state]`), so tone stays consistent and can be reviewed in one place.
