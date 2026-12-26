# Server contract: what the UI needs, whoever serves it

This skill builds the client. The server is another job, and the UI must not care what it is written in.

## Which server

- **The app has one:** it stays, whatever it is. Read its routes before planning screens, and adapt to it inside
  `services/`: that layer is where its shapes become `core` types, so nothing above it knows. Never swap, rewrite or
  re-schema a server as part of UI work.
- **A new app that needs one:** build it with the `pocketbase-backend` skill, as its own step.
- **A new app that keeps everything on the device:** none. Use the local-first copy (`data.md`) without its sync.

## The contract

| The UI needs | For | If the server can't |
|---|---|---|
| One origin: the app and its API under one host, the API under known prefixes | no CORS; the service worker knows what to leave alone | the reverse proxy and Vite's `server.proxy` put them under one |
| JSON errors with a real status and a message, by field when a field is wrong | typed errors, messages on the form's fields | map what it does send in `services/api.ts` |
| Paged lists with a stable sort and a way to tell the last page | infinite lists | fetch whole and render a growing window, if the list is small |
| A version on every editable record (`rev`, `updated` or an ETag), and 409 on a stale write | two devices never overwrite each other silently | last write wins: say so in the report |
| A change feed (SSE or WebSocket) saying what changed | realtime | refetch on focus, plus an interval on the screens where it matters |
| Upload URLs that change when the content does | pictures offline | don't cache them in the service worker |
| A route for the manifest | a splash in the user's own theme | a static manifest in the default theme's colours |
| Somewhere to store push subscriptions, and a sender | notifications | leave push out |
| `index.html` for unknown app paths; `index.html` and `sw.js` never cached for long | deep links, updates that arrive | must be fixed: the app breaks without it |

**A gap is reported, not patched over.** Use the fallback, list the gap in the audit or the report with what the UI would
gain, and let the owner decide. A small additive route in a server the project owns is fine when the task needs it; a new
schema, a new store or a new framework is its own change.
