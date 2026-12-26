# Data: services, Query, loaders, prefetch, realtime

## Contents

- [Layers](#layers), [Query keys](#query-keys), [QueryClient defaults](#queryclient-defaults)
- [Loaders and prefetch](#loaders-and-prefetch), [Loading and errors](#loading-and-errors)
- [Realtime](#realtime)
- [Optimistic writes](#optimistic-writes)
- [Local-first](#local-first-for-personal-scale-data) and [its loaders](#loaders-for-a-local-first-app)

## Layers

```
component → hooks/<resource>.ts (useQuery / useMutation) → services/<resource>.ts → services/api.ts (axios)
                       ↑
router loaders (lib/loaders.ts) fill the same cache
```

- **`services/api.ts`** is the only HTTP client: `axios.create({ baseURL: "/api", timeout: 30_000 })`. Its interceptors map
  server errors to typed errors from `core` (`Conflict`, `NotFound`, `Invalid`), so the UI branches on types, not on
  status codes.
- **`services/<resource>.ts`** contains functions that return core types, after running each response through a
  defensive reader (`itemOf(raw)`, or a Zod `safeParse`). A malformed record is dropped or defaulted, never passed through
  as `any`.
- **`hooks/<resource>.ts`** owns the query keys and options. Components never call services directly.

## Query keys

Use tuples that start with the resource: `["items"]`, `["items", { tags }]`, `["item", id]`. Keep a key factory per
resource (`itemKeys.list(filter)`) so invalidation can't miss a variant.

## QueryClient defaults

```ts
{ queries: { staleTime: 10_000, retry: 2 }, mutations: { networkMode: "always" } }
```

- `staleTime` of a few seconds: navigations within that window don't refetch, and realtime keeps data fresh anyway.
- Mutations fail loudly and at once. Toast the typed error.

## Loaders and prefetch

Loaders **only touch the query cache**:

```ts
// lib/loaders.ts
export const itemsLoader = ({ context: { queryClient } }) => {
  void queryClient.prefetchQuery(tagsQuery());          // secondary: don't wait
  return queryClient.ensureQueryData(itemsQuery());     // what the screen needs: wait
};
```

- `ensureQueryData` returns cached data at once and fetches only when missing. A warm navigation is instant.
- With `defaultPreload: "intent"`, hovering or touching a link runs this loader, so the data is usually there
  before the click.
- `defaultPreloadStaleTime: 0` keeps the router from caching loader results on top of Query. There's one cache with
  one freshness rule.
- Data that refreshes on a timer of its own (or is expensive) should not be fetched on hover preload. Let the screen
  request it when mounted.
- About to open a detail? Prefetch its secondary data (attachments, related items) from the tile's intent handler.

## Loading and errors

Skeletons, thresholds, empty states, toasts and error copy live in `references/feedback-states.md`. Data rules that
matter here: refetches keep the old data on screen, and a query error is inline with retry, never a blank page.

## Realtime

The server's change feed patches the cache, so every screen and device shows a change within a second. How to subscribe is
the server's business (its docs, or the `pocketbase-backend` skill); `services/realtime.ts` turns its events into
`{ action, resource, record }` and the rest of the app sees only those. **No feed:** set `refetchOnWindowFocus` and a
`refetchInterval` on the screens where it matters, and skip this section.

- One `services/realtime.ts` holds the stream. It reconnects with exponential backoff (1 s → 60 s), at once on the
  browser's `online` event, and stays closed while offline.
- A hook mounted once in the root applies events:
  - **create, update:** `setQueryData` on the detail key, and patch or insert into list keys that hold it.
  - **delete:** remove the item from lists, and `removeQueries` for its detail.
  - When the patch is awkward (sorted, paged, filtered lists): `invalidateQueries` on the resource's list keys.
  - **After a reconnect** (events were missed): invalidate everything realtime covers.
- Don't also update optimistically for something realtime brings back within a second, unless the UI must react
  within the same frame (a checkbox tick). In that case the realtime echo must be idempotent.
- **Echo is not news.** Compare the event's `rev` (or id) with what the cache already holds; act only when it differs.
  Your own write coming back must trigger nothing (no refetch, no re-render). Debounce the reaction 250 ms so a burst
  of events is one refetch, and a delete is news only while the item is still held.
- **Reconnect from `EventSource.onerror` yourself:** close, wait, reopen (1 s doubling to 60 s, reset on `onopen`). Stop
  while `offline`; reopen at once on `online`. Treat every reconnect after the first as "events were missed".
- Mount all of this in **one `useLive()` hook in the root frame**. Feature hooks only read and write; none of them
  subscribes, so a screen can't forget to.

## Optimistic writes

Pick per resource; the choice is the biggest lever on how fast the app feels.

| Kind of data | Pattern |
|---|---|
| Toggles, reorders, edits of one item | Optimistic `onMutate` + rollback (below) |
| Personal data you must keep working offline | Local-first: write to a local copy, sync later (next section) |
| Creates the server must name or validate | Wait, but disable the control and show it busy; toast failures |
| Destructive and cheap to undo | Act at once, offer **Undo** in a toast (`feedback-states.md`) |

```ts
useMutation({
  mutationFn: services.setDone,
  onMutate: async (v) => {
    await qc.cancelQueries({ queryKey: itemKeys.all });           // an in-flight refetch would overwrite the guess
    const prev = qc.getQueryData(itemKeys.list());
    qc.setQueryData(itemKeys.list(), (xs) => xs?.map((x) => (x.id === v.id ? { ...x, done: v.done } : x)));
    return { prev };
  },
  onError: (e, _v, ctx) => { qc.setQueryData(itemKeys.list(), ctx?.prev); toast.error(message(e)); },
  onSettled: () => qc.invalidateQueries({ queryKey: itemKeys.all }),   // converge on the server's truth
});
```

- Roll back by restoring the snapshot, not by refetching: the row snaps back at once instead of after a round trip.
- Every write carries the version (`rev`) it was based on (`server-contract.md`). A `Conflict` is never retried
  blindly: re-read, merge or ask.
- **A tick that can be taken back:** show the row ticked and faded, wait ~1.5 s, then write. A second tap or the
  toast's Undo inside the window cancels and nothing was ever sent. Flush the wait on `visibilitychange: hidden` and
  `pagehide`, since timers don't reliably run in the background. It beats write-then-undo: no server churn, no rollback.
- Fire the haptic (`motion.md`) where the write starts, not where it lands.

## Local-first (for personal-scale data)

When the dataset is small (hundreds to low thousands of records) and must work offline, make a **local copy** the
single source for the UI. Skip optimistic-then-rollback altogether: there is nothing to roll back.

- **Memory first, IndexedDB behind it.** Hold the rows in `Map`s so reads and writes are synchronous. Persist with
  `idb-keyval` in one store, keys prefixed per table (`n:`, `t:`). Flush as one `setMany`/`delMany` batch 100 ms after the
  last change, and **immediately on `visibilitychange: hidden` and `pagehide`**. A failed IndexedDB write (private window,
  full disk) is swallowed: the app runs on memory.
- **A `ready` promise** resolves once the stored rows are loaded. Anything reading or syncing awaits it. On load, never
  overwrite a row written since the page opened (`if (!rows.has(k)) rows.set(k, stored)`).
- **Queries read the copy, not the network.** `LOCAL_QUERY = { networkMode: "always", staleTime: Infinity, retry: false }`.
  `always` keeps them running offline; `Infinity` because they change only when the copy does. A single `projectLocal(qc)`
  does `setQueryData(KEY, readFromCopy())` after every local edit and every sync. The cache is derived, never a second
  writable store.
- **Parse once per row version.** Memoise derived records by a signature (`updated|rev|id`) so the list redraws
  after each save without re-parsing the whole notebook.
- **First visit** (empty copy) does one sync before the first read, so the lists don't open empty and then fill.
  Every later visit paints from the copy on the first frame.
- **Sync engine** (pull, then push), one round at a time with overlapping calls coalesced into one rerun:
  triggers are app open, `visibilitychange`, `online`, 1.5 s after the last edit (a burst is one push), leaving an
  editor, and a realtime event that is news. After a failed round with edits waiting, retry in 30 s.
  Notes (long text) 3-way merge against the stored `base`; disjoint edits merge silently, overlap becomes a conflict the
  owner settles. Records merge field by field, the local edit winning a field both changed, so they never conflict.
- **Status as a tiny external store** (`useSyncExternalStore`): `{ waiting, conflicts, syncing, error }`, returning the
  same object until something changes. The UI shows it quietly (`feedback-states.md`).
- **Reachability is its own store**: offline means the browser says so **or** a request failed at the network while
  `navigator.onLine` still claims a connection (VPN or tailnet down). A response from the server clears it. Writes that
  have no local copy are refused up front while offline with a typed `Offline` error, and toasted.
- **Persisted query cache** for the server-owned lists that aren't in the copy: `persistQueryClient` into IndexedDB
  with an allow-list of key prefixes (new keys stay out until named), throttled to one write per second, `maxAge` 7 days
  with `gcTime >= maxAge`, and `buster` = the build id so a deploy drops the old cache and needs no migrations.
- **Never let "clear offline data" lose edits:** refuse while `waiting > 0`, disable the persister, clear, then reload.

## Loaders for a local-first app

`await ensureQueryData` the lists the screen draws (they answer from the copy at once); `void prefetchQuery` the
server-owned extras. On a hover/touch **preload**, read only the copy and skip the network extras: preload fires
repeatedly under a pointer, for a screen that may never open. Prefetch a detail's secondary data (attachments, related
items) from the tile's intent handler.
