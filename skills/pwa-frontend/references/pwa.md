# PWA, set up properly

Check the current `vite-plugin-pwa` docs (`https://vite-pwa-org.netlify.app/`) before wiring it. Its options
change between majors.

## Contents

- [The plugin](#the-plugin), [The service worker](#the-service-worker-swswts), [Updates](#updates-prompt-then-reload)
- [Manifest](#manifest), [Launch hand-off](#launch-hand-off-what-makes-the-installed-start-feel-native)
- [Share target](#share-target-when-the-app-receives-content), [Web Push](#web-push-when-the-app-notifies)
- [Install](#install)

## The plugin

```ts
VitePWA({
  strategies: "injectManifest",   // our own sw/sw.ts: share target and push need custom handlers
  srcDir: "sw", filename: "sw.ts",
  registerType: "prompt",         // a new build waits for the user; never swaps mid-session
  manifest: false,                // the manifest is served by the server (below), never baked in or cached
  includeAssets: ["icon.png"],
  injectManifest: {
    globPatterns: ["**/*.{js,css,html,woff2,ttf,png,svg}"],
    maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
  },
})
```

Inject a build id with Vite's `define` (`__BUILD_ID__: Date.now().toString(36)`) and an app version, and show both in
Settings. That answers "am I on the new build?" at a glance. The build id also keys the persisted query cache
(`PersistQueryClientProvider`'s `buster`): only the build that wrote a cache reads it back.

## The service worker (`sw/sw.ts`)

```ts
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
// SPA navigations fall back to index.html: never for the server's own paths. List every one of them
registerRoute(new NavigationRoute(createHandlerBoundToURL("index.html"),
  { denylist: [/^\/api\//, /^\/admin\//] }));
self.addEventListener("message", (e) => { if (e.data?.type === "SKIP_WAITING") void self.skipWaiting(); });
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
```

- **Precache the build only.** API responses are not cached: data freshness belongs to TanStack Query and realtime.
- Exception: immutable files (uploads whose URL changes when the content does: `server-contract.md`) are
  `CacheFirst`, so a screen with pictures draws offline:

  ```ts
  const FILES = /^\/api\/files\/(attachments|previews)\//;   // this server's immutable upload paths
  registerRoute(
    ({ url, request }) => url.origin === self.location.origin && FILES.test(url.pathname) && !request.headers.has("range"),
    new CacheFirst({ cacheName: "attachment-files", plugins: [
      new CacheableResponsePlugin({ statuses: [200] }),                  // never cache an error or a 206
      new ExpirationPlugin({ maxEntries: 400, maxAgeSeconds: 30 * 86400, purgeOnQuotaError: true }),
    ] }),
  );
  ```

  Skip `Range` requests (a stored whole is the wrong shape for a partial read). Name the cache once and share the name
  with Settings, which counts and clears it.
- Keep every server-owned path (the API, an admin UI, a second service) out of the navigation fallback, or those pages break.
- Resolve every URL the worker builds against `self.registration.scope`, not `/`: the app may be served under a base.

## Updates: prompt, then reload

A new build never replaces the page under someone typing. It waits, and says so.

- `useRegisterSW` (from `virtual:pwa-register/react`) exposes `needRefresh`. When it turns true, show a persistent
  sonner toast (`duration: Infinity`): "A new version is ready", actions **Reload** and **Later**.
- **Reload is a status button**, not a fire-and-forget: pressing it swaps its label in place to "Reloading…"
  (`e.preventDefault()` keeps the toast open, the same toast `id` updates it), registers
  `navigator.serviceWorker.addEventListener("controllerchange", () => location.reload(), { once: true })`, then calls
  `updateServiceWorker(true)`. The plugin's own reload only fires when a worker already controlled the page at load,
  so a first-visit page would sit on "Reloading…" forever without your listener.
- If the page has not gone after ~4 s (no worker waiting, failed hand-over), give the button back and show the error.
- **Later** hides it until the next check: the hourly `r.update()` re-offers a still-waiting worker
  (`if (r.waiting) setNeedRefresh(true)`), since a dismissed toast fires no new `waiting` event.
- Check for updates on an interval (hourly) and on `visibilitychange` to visible. An installed app can stay open for
  days.
- Settings gets a "Check for updates" action (`forceUpdate`): `registration.update()`, wait for an installing worker
  to reach `installed`, then `SKIP_WAITING` it and reload on `controllerchange`; reload anyway if none was found.
- Unsaved typing must survive a reload: drafts autosave a beat after the last keystroke (~800 ms) so the update, a
  crash or the OS killing the tab loses nothing.
- The same component is the one place the page **hears its service worker**: it handles the `navigate` message (below).

## Manifest

Serve it from a server route (`/manifest.webmanifest`, `Cache-Control: no-cache`) rather than baking it into the build; in
dev a small Vite plugin serves the same JSON from memory. Never precache it. If the server can't have that route, give the
plugin a static `manifest` in the default theme's colours instead of `false`. The plugin then links it itself, so the first
and last points below don't apply:

- Its `theme_color` and `background_color` are the **user's chosen theme's** ground (from the build's
  `manifest-colors.json`), so the OS splash matches the app. Chrome on Android re-reads it and updates the installed
  app within a day or two, so a theme change shows in the splash with a delay. That is Chrome's schedule; don't try
  to force it.
- `id`, `start_url: "/"`, `scope: "/"`, `display: "standalone"`, `orientation: "any"`. Build every URL from the
  build's `base`, never a literal `/`.
- Icons: 192 and 512 PNG, each as `purpose: "any"` and as a separate **maskable** version with the logo inside the
  central 80% safe zone. Add `apple-touch-icon` (180 px) in `index.html`.
- `shortcuts` for the 2–3 most common actions (new item, search) lead to URLs the router understands (flag
  params like `?ask=1` are consumed on arrival: `routing.md`, `shells-and-mobile.md` Back).
- Link it in `index.html`: `<link rel="manifest" href="/manifest.webmanifest">` and keep the `theme-color` meta in step.

## Launch hand-off (what makes the installed start feel native)

The boot layer (ground colour only, faded after the first render, 3 s cap): `design-system.md` "A launch without a flash".

## Share target (when the app receives content)

```json
"share_target": { "action": "/share", "method": "POST", "enctype": "multipart/form-data",
  "params": { "title": "title", "text": "text", "url": "url", "files": [{ "name": "files", "accept": ["image/*", "application/pdf"] }] } }
```

One `files` entry takes every kind. This exists only for the **installed** Android app; iOS has no share target.

- The service worker intercepts the `POST /share`, reads `formData()` once, stashes it in a named Cache entry, and
  responds `303` to `/share?shared=1` (`?shared=err` if reading failed, so the page can say "that couldn't be read"
  rather than show an empty box as if nothing was shared).
- The `/share` route (outside the shell, so it is a whole-window transition) takes the stash **once** and
  memoises the promise: React Strict Mode runs the effect twice in dev and the stash is emptied by the first read.
  It then `navigate({ search: {}, replace: true })`s so a reload does not look for a stash that is gone.
- It shows what will be saved (the link with its page title, the text, image thumbnails, PDF names) and writes
  **nothing until the user taps a destination**. Object URLs for previews are created in a memo and revoked on
  cleanup.
- Android puts a shared link in `text`, not `url`: look in both.
- Offer a **paste box** on the same route: browsers with no share target (desktop, iOS) get a way in, and a share
  that held nothing falls back to it.

## Web Push (when the app notifies)

- Push needs a server that stores subscriptions and sends (`server-contract.md`). The client only ever sees the VAPID
  **public** key, from an endpoint.
- The client asks for permission only after a user action ("Turn on reminders"), never on load. It then
  `pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })` and POSTs the subscription (with a device
  label) to the server.
- The SW's `push` handler validates the payload with a defensive reader (ignore anything malformed, never throw),
  then calls `showNotification(title, { body, tag, icon, data: { url } })`. Use `tag` so a newer notice for the same
  thing replaces the old one.
- `data.url` is checked to be **same-origin**; anything else falls back to the app's start URL.
- `notificationclick`: `notification.close()`, then focus an open client and `postMessage({ type: "navigate", url })`
  (the page calls `router.navigate`; `WindowClient.navigate()` would reload it and lose unsaved typing), or
  `clients.openWindow(url)` if none is open.
- Handle `pushsubscriptionchange`: browsers rotate and expire subscriptions. Take the new subscription (or subscribe
  again with the old `applicationServerKey`, else fetch the public key) and POST it, so reminders do not silently stop.

## Install

- Capture `beforeinstallprompt` and offer "Install app" in Settings (not a nagging banner).
- iOS has no prompt. Show a one-line hint (Share → Add to Home Screen) when `navigator.standalone` is false on iOS.
- Detect standalone with `matchMedia("(display-mode: standalone)")` to adjust chrome (e.g. hide "Install").
