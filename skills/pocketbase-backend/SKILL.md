---
name: pocketbase-backend
description: Builds and changes the server side of web apps - PocketBase (collections, migrations, JS hooks, API rules, realtime, files) in Docker, plus an optional Bun sidecar for AI calls, Web Push, schedulers and heavy libraries, all behind one origin. Use it when a new app needs a server; when adding or changing a collection, field, index, API rule, migration or hook; when adding a sidecar or a server-side job; when moving an existing app's data to PocketBase; or when a web client needs something its PocketBase server does not offer yet (a change feed, edit conflicts, paging, push, a manifest route). Server only - screens, design and the client's data layer belong to pwa-frontend.
---

# PocketBase backend

One binary gives collections (SQLite), REST, realtime (SSE), file storage with thumbnails, cron, JS hooks and an admin UI.
For a personal-scale app, that is the whole backend. A Bun sidecar joins it only for what PocketBase's JS VM can't do.

This skill ends at the HTTP boundary. The client on the other side is the `pwa-frontend` skill's.

**An existing server on another stack stays on it.** Moving it here is the owner's decision, never a side effect of
another task.

PocketBase changes between minor versions. Check `https://pocketbase.io/docs/` for the version the project pins before
writing a hook or a migration.

## Layout

```
server/
  Dockerfile              FROM a pinned PocketBase image; COPY pb_migrations and pb_hooks INTO the image
  docker-compose.yml      pocketbase (+ sidecar), a named volume for pb_data
  pb_migrations/          one file per schema change: <timestamp>_<what>.js
  pb_hooks/               <area>.pb.js route and event hooks
  pb_hooks/lib/           shared code, require()d by hooks, unit-tested with bun test
  sidecar/                only if needed (below)
```

## Rules

- **Schema is migrations.** Every collection, field, index and API rule is a migration file. A change is a **new**
  file. Never edit an applied one, and never click schema changes into the admin UI on a live instance.
- **Hooks and migrations are baked into the image, never bind-mounted.** PocketBase restarts on any hook change and
  applies pending migrations at start, so a mounted checkout deploys whatever is on disk, reviewed or not. Ship them
  with `docker compose up -d --build`.
- **Each hook handler runs in its own VM.** It can't see its file's top-level scope, so shared code goes in `lib/` and
  is loaded inside the handler: ``require(`${__hooks}/lib/x.js`)``. CommonJS only. That also makes it testable.
- **Hooks hold invariants, not product logic:** shape checks, cascades, computed fields and compare-and-swap. The
  client owns UX decisions.
- **No auth by default.** API rules are open, and the server is reachable only over a private network (VPN or tailnet,
  behind a reverse proxy). PocketBase and the sidecar bind to loopback or the internal Docker network, never to a public
  interface. If an app ever needs to be public, that is a separate design decision: add PocketBase auth and
  per-collection rules first, as their own change.
- **Outbound fetches to user-supplied URLs** (link previews, readers) go through one guard that resolves the host,
  rejects private and loopback addresses on every redirect hop, and pins the checked address for the connection.

## What the web client gets, and how

The client uses plain REST and SSE, with no PocketBase SDK, so it has one HTTP client and one error mapping. These rows
answer `pwa-frontend`'s `references/server-contract.md`.

| Need | In PocketBase |
|---|---|
| Records | `/api/collections/<c>/records`: list, get, create, update, delete |
| Paging | `?page=&perPage=&sort=-created,id&filter=`. `skipTotal=1` when the total isn't shown, since counting is the slow part. `totalItems` and `totalPages` are then `-1`, so the last page is the one with fewer than `perPage` items |
| Field errors | `400` with `data.<field>.message` |
| Edit conflicts | A `rev` number on editable records. A hook rejects an update whose `rev` isn't the stored one (409) and increments it on success |
| Change feed | `EventSource("/api/realtime")`. On its `PB_CONNECT` event, POST `/api/realtime` with `{ clientId, subscriptions: ["items/*", "tags/*"] }`. Each event is `{ action, record }`. The server drops a connection that has been silent for 5 minutes, so reconnecting is normal |
| Immutable files | `/api/files/<collection>/<record>/<filename>`. Every upload gets a random suffix, so a URL's content never changes. `?thumb=WxH` only for sizes listed on the field; any other size returns the original |
| App manifest | A hook route at `/manifest.webmanifest`, `Cache-Control: no-cache`, with colours from the chosen theme and the build's `manifest-colors.json` |
| Push | A collection of subscriptions with a device label; the sidecar sends (below) |
| Paths the service worker must leave alone | `/api/`, `/_/` (the admin UI), and every sidecar prefix |

## The Bun sidecar: only when needed

Add `server/sidecar/` (Bun + TypeScript, `Bun.serve` or Hono) when the app needs something PocketBase's JS VM can't do
well:

- LLM or AI calls (streaming, SDKs, long requests)
- Web Push sending (`web-push`), background schedulers with real timers
- Heavy libraries (PDF, image processing, HTML parsing), native dependencies
- Third-party APIs whose SDKs need Node or Bun

Rules:

- Mount it under its own prefix on the **same origin** (`/agent/*`, `/svc/*`), routed by the reverse proxy and by Vite's dev
  proxy. The browser never sees a second origin, so there's no CORS.
- It reads and writes data **through PocketBase's REST API** with the same `rev` contract as any client. It never
  opens the SQLite file.
- It imports the app's shared `core` package for types and readers.
- API keys live only here, read from files mounted as Docker secrets, never from the client and never in the repo.
- **Web Push:** the VAPID private key is one of those secrets; the public key comes from an endpoint. Record what was sent
  so a restart doesn't resend, and delete subscriptions that answer 404 or 410.

## One origin

- Production: the reverse proxy routes `/` to PocketBase. PocketBase serves the built web app from `pb_public/`
  (copied into the image or a volume at build), `/api` and `/_/` itself, and `/agent` goes to the sidecar.
- Development: `bun run dev` with Vite's `server.proxy` sending `/api` and `/agent` to a running server
  (`APP_SERVER=http://... bun run dev`).

## Moving an existing app here

Migrations reproduce the schema, then a one-shot script imports the data. Run it once, check the counts against the old
store, and delete the script and the old backend in the same change. Agree the cut-over with the owner first.

## Data safety

`pb_data` is the database. Never `docker compose down -v`, delete it or prune its volume without the owner's go-ahead.
Never commit it, `.env` or key files.

## Done means

1. Every migration applies in order to an **empty** throwaway volume, and the server starts.
2. `bun test` is green over `pb_hooks/lib/` and the sidecar.
3. Each changed endpoint was called for real: the good case, a rejected one, and a stale `rev` where there is one.
4. The project's `AGENTS.md` names `server/pb_migrations/` as the schema's one home and lists the bind addresses.
