# Project docs

Docs exist so the next agent doesn't rediscover what the last one learned the hard way. Keep each fact in one place
and link to it from everywhere else.

## Files

- `docs/plan.md`: what the app is for, its screens, its look and how it behaves (`design-process.md`). It is kept true:
  when the owner changes their mind, the plan changes in the same commit.
- `README.md`: what the app is, how to run it, the scripts.
- `AGENTS.md` (the real file; `CLAUDE.md` is a symlink beside it): rules for anyone changing the code.
- Each module with its own rules (`web/`, `server/`) may have its own `README.md`.

## `AGENTS.md` sections

1. **One paragraph:** what the app is and its modules.
2. **Where facts live:** a table of `Path | Holds | Authority`. Point to the canonical file for each contract (schema
   = the server's migrations, theme = `core/theme.ts`, routes = `web/src/routes/`, search params =
   `web/src/lib/route-search.ts`, wire types = `core/`). Mark the canonical ones.
3. **Commands:** the handful an agent reaches for (dev, test, typecheck, build, deploy-locally).
4. **Ownership:** a table of each module, what it owns and what it must never do (e.g. `web/`: "never colours of its own;
   never talks to anything but its own origin").
5. **Look:** the look sentence, what the accent means, the density numbers, and one line per correction the owner made,
   with its reason ("no box around a control: they read as separate widgets"). Also the habits this project's first
   renders showed, so they aren't repeated. Link to `core/theme.ts` for values.
6. **Footguns that actually bit:** only real incidents, each with the date and the rule it produced.
7. **Invariants:** the rules that break the app or lose data if ignored (what the service worker must not cache, `rev` on every write).

**A design rule carries its reason and where it applies, or it isn't written.** "Controls are at least 48 pixels high",
with nothing about fingers, made every later redesign of one app come out clumsy on a laptop, because each agent obeyed
it. A written look is a record of decisions, open to change when the owner dislikes the result.

## Never write

- Anything the code already says plainly (function lists, prop tables, file trees beyond the top level).
- "X is deprecated". Delete X instead.
- Port numbers or hostnames owned by another doc. Link to it.
- Secrets, or where their values are. Name the secret, never the value.
