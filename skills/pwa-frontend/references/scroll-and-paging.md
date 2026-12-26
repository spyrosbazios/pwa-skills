# Scroll restoration and paging

## Restore per list, not per history entry

The router's default keys a scroll position to a history entry, so reaching the same list by a tab, the rail or a
link starts at the top. Key it to **what the list shows** instead:

```ts
// router.ts
scrollRestoration: true,
getScrollRestorationKey: () => "app",          // one key: positions live per scroller id
scrollToTopSelectors: SCROLL_TOP,              // ids never seen start at the top
scrollRestorationBehavior: "instant",
```

```ts
// lib/scroll.ts
export const SCROLL_KEY = "app";
// The id is read back as an attribute selector, so strip characters that would break it
const of = (...parts: (string | null | undefined)[]) => parts.map((p) => (p ?? "").replace(/["\\]/g, "")).join("|");
export const listScroll = (screen: string, filter?: string) => of("list", screen, filter);
export const detailScroll = (id: string) => of("detail", id);
export const SCROLL_TOP = ["list", "detail"].map((k) => `[data-scroll-restoration-id^="${k}|"]`);
```

```tsx
<div className="overflow-y-auto" data-scroll-restoration-id={listScroll("home", tags.join(","))}>...</div>
```

- Every scroll container (not `window`) carries a `data-scroll-restoration-id`.
- Another filter means another id, which starts at the top. Coming back to the old filter finds its old place.
- Give each detail its own id, so the next item opens at its top rather than where the last one was left.
- State that changes **without** navigating (a switch toggled in place) gets no help from the router. Save and restore
  that scroller in a small hook.
- Because the detail layer keeps the list mounted (`routing.md`), closing a detail needs no restoration at all.

## Paging

Pick by where the full list lives.

**Server-paged (the default when the server pages):** `useInfiniteQuery` over the resource's list service.

```ts
useInfiniteQuery({
  queryKey: itemKeys.list(filter),
  queryFn: ({ pageParam }) => items.list({ page: pageParam, perPage: 30, filter }),
  initialPageParam: 1,
  getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
  maxPages: 20,                 // unbounded lists: cap memory
});
```

- Don't ask for a total nobody sees: counting is often the slow part. Without one, stop when a page returns fewer than
  `perPage` items.
- Sort by a stable key (newest first, then id) so pages don't shift under the reader.

**Already loaded (a small collection fetched whole):** render a window of 30 and grow it by 30 when a sentinel nears
the viewport. That avoids mounting hundreds of rich tiles at once.

**Both:** a sentinel `<div ref={sentinel}/>` after the last row, watched by an `IntersectionObserver` with
`rootMargin: "800px"` (load before the user hits the end). The sentinel shows skeleton rows while the next page loads.

- The restored scroll position needs the rows to exist. Keep the window size or page count per scroll id, so Back
  re-renders as deep as it was. Infinite queries keep their pages in the cache, which already covers this.
- Masonry and grids: compute columns from the container width (2 on a phone). Lay items out by rows so the
  reading order and the paging order match.
