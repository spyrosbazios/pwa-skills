---
name: pwa-frontend
description: Designs and builds the frontend of a web app, or redesigns and modernises an existing one, as a single installable PWA - a laptop app from `md` up, a phone app below it - that looks considered as well as works. Covers the design process (plan, wireframes, a real-looking mock, a screenshot review loop), screen composition, and a fixed stack - Vite, React 19, TypeScript, bun, Tailwind 4, shadcn/ui Mira with Animate UI, Motion, Hugeicons, TanStack Router, Query and Form, Zod, axios, vite-plugin-pwa. Frontend only, over any backend; servers belong to pocketbase-backend. Use it whenever someone wants to start, scaffold or kick off an app; revamp, redesign or migrate a React or web app; says an app looks bad, generic, dated or cluttered; adds a screen to an app built this way; wants an app installable or "native" on a phone; sets up a design system with light and dark themes; or asks how "our usual stack" or "the way we build apps" applies, even if they don't name the skill.
---

# PWA frontend

One codebase, one origin, two shells. The phone gets an installable app (bottom tabs, sheets, a share target, push) with no
app store; the laptop gets a full desktop layout. They share routes, data and design system, so a feature is built once.

**How it looks is the deliverable, not the finish.** The stack below makes good apps possible and ugly ones just as
easily: one app built on it passed every check, and its owner's verdict was "it looks like trash". What separated it from
the ones they love was deciding the design before the code, and looking at the result until it was right. Aim higher
than a first draft that works, and spend the larger part of the effort on the screens.

**This skill is the frontend only.** It works over whatever server the app has and never replaces it. What the UI needs
from a server, and what to do without it, is in `references/server-contract.md`. A new app that needs a server gets it
from the `pocketbase-backend` skill.

## Pick the mode

- **Kickoff**, a new app: `references/design-process.md` steps 1 to 4 (plan, wireframes, mock, one approval), then
  `references/setup.md`.
- **Revamp**, an existing app, whether the ask is its look, its stack or both: `references/revamp.md`. It starts from
  screenshots of the running app, before its code.
- **Feature**, an app already built this way: read the project's `AGENTS.md` and `docs/plan.md`, build from the app's own
  kit, choose what the kit lacks from `references/components.md` and `references/visuals.md`, and run the look loop on what
  changed. A new screen gets a wireframe first.

Copy this into your task list and work through it:

```
- [ ] Plan: one job per screen, the look in a sentence, the accent's meaning, density in numbers
- [ ] Wireframes: every screen, laptop and phone, real content
- [ ] Key screen mocked in its real look, one round of critique, then the owner's one approval
- [ ] Stack wired; key screen finished; kit lifted out of it; the other screens
- [ ] Look loop: render, judge, fix the worst, fresh eyes, render again
- [ ] Gates green, docs written, report with pictures and what is still weak
```

After the approval, carry on to the end without checking in. Decide what the plan leaves open, and report it.

## The stack

The pieces were chosen to work together: router loaders assume TanStack Query, Animate UI assumes shadcn's primitives, the
theme pipeline assumes Tailwind 4 variables. Treat the stack as fixed. If a project seems to need something else, raise it
with the owner instead of substituting quietly.

| Layer | Choice |
|---|---|
| Runtime, package manager | bun (unless the repo's lockfile says otherwise: never add a second manager) |
| Build | Vite, `@vitejs/plugin-react`, TypeScript strict |
| Styling | Tailwind CSS 4 (`@tailwindcss/vite`), tokens as CSS variables |
| Components | shadcn/ui on Radix in the **Mira** style (`"style": "radix-mira"`, `"iconLibrary": "hugeicons"`), added only by its CLI |
| Motion | Animate UI (`@animate-ui/react`) over the shadcn primitives; Motion (`motion/react`) for everything custom |
| Icons | Hugeicons (`@hugeicons/react` + `@hugeicons/core-free-icons`), Mira's default |
| Routing | TanStack Router, file routes, `@tanstack/router-plugin` |
| Server state | TanStack Query |
| Forms | TanStack Form + Zod, drawn with shadcn's `Field` components |
| HTTP | axios, one instance, wrapped by a `services/` layer |
| PWA | `vite-plugin-pwa` (injectManifest) + Workbox |
| Toasts | sonner (shadcn) |
| Format, lint, test | Prettier, oxlint, `bun test` |

Add these when a screen needs them, and nothing else for the same job:

| Job | Choice |
|---|---|
| Rings, bars, sparklines, drawings of things | plain SVG in the app's kit (`references/visuals.md`) |
| Charts with axes | shadcn's `chart` (Recharts) |
| A table that sorts, filters or selects | TanStack Table 9 inside shadcn's `Table` |
| A list with thousands of rows on screen at once | TanStack Virtual; below that, a growing window (`references/scroll-and-paging.md`) |
| Markdown | `react-markdown` + `remark-gfm` |
| Fonts | `@fontsource-variable/<face>` |
| App icons from one SVG | `@vite-pwa/assets-generator` |
| Dates and numbers | the browser's `Intl` |

## The rules, and why

How it looks and feels:

1. **Content first, chrome last.** The first screen belongs to what people came for: no hero titles or taglines, one
   compact control row, no boxes around things. → `references/composition.md`
2. **One home per fact and action.** Said or offered twice, one copy goes stale and nobody knows which is real.
   → `references/composition.md`
3. **Every visual value is a token.** Colours, radii, fonts and timings are defined once and generated into CSS
   variables, light and dark both. A raw colour in a component breaks theming the day a second theme exists.
   → `references/design-system.md`, `references/design-system-craft.md`
4. **Show it, don't describe it.** Draw the thing itself in its own colour and shape, then a mark, then a chart, then words. What is
   normal is silent, and a chart needs a question. → `references/visuals.md`
5. **Pick the component by what the user is doing**, not by what the last screen used. → `references/components.md`
6. **One app, two shells, split at `md` (768px).** Same routes and components, but the phone is composed for a thumb
   and not squeezed from the laptop. → `references/shells-and-mobile.md`
7. **Skeletons, not spinners, and nothing jumps.** A screen draws its own shape while it waits, and a fast load never
   flashes. → `references/feedback-states.md`
8. **Motion shows what happened**: rows close the gap, panes carry their content, presses answer. → `references/motion.md`

How it works:

9. **The URL is the state.** Every screen, open item, filter, tab and section lives in the address, as plain query
   strings (`?item=abc&tags=a,b`), so Back, reloads, shared links and notifications land in the right place for free.
   → `references/routing.md`
10. **Details open over the list, not instead of it.** `?item=<id>` on the current route, in a layer; the list stays
   mounted, so Back returns instantly with its scroll and images intact. → `references/routing.md`
11. **Lists come back where they were left.** Scroll is restored per list, and pages grow as the user scrolls.
   → `references/scroll-and-paging.md`
12. **Prefetch on intent; one cache.** Links preload their chunk and data on hover or touch. Loaders only fill the
    TanStack Query cache and the router keeps none, so freshness has one owner. → `references/data.md`
13. **Realtime wherever the server has a change feed.** It updates the cache, so every open screen and device follows
    within a second, with no polling. → `references/data.md`
14. **Installable properly.** Our own service worker, precaching the build only; updates on prompt; a theme-correct launch;
    share target and Web Push when the app needs them. → `references/pwa.md`
15. **Shared logic outside the UI.** Wire types, Zod schemas, defensive readers and pure domain logic live in a
    dependency-light `core` package that every client (web, CLI, server) imports.

## Hard no-gos

- Raw colours (hex, rgb, hsl, oklch) in components, CSS modules or chart options. Use tokens.
- Hand-edits to `src/components/ui/`. It is generated by shadcn's and Animate UI's CLIs. Re-add through them, wrap it in a
  component of your own, or override it in `index.css`.
- Emoji or dingbats as icons. Use Hugeicons.
- `console.log`, `console.debug` or `console.info` left in shipped code.
- `eslint-disable` / oxlint ignores, `@ts-ignore`, or a relaxed config to get a check to pass. Fix the code.
- Hand-edits to generated files (`routeTree.gen.ts`).

## Done means

1. **It has been looked at.** `scripts/look.mjs` run over every route touched, every picture opened (laptop and phone,
   light and dark), its numbers held against the targets in `references/composition.md`, and the look loop done: two
   rounds after the first draft, one of them with fresh eyes (`references/design-process.md` step 6).
2. **It feels finished**: no launch flash, a press answer on every tappable, no flash on a fast load, an empty state for
   every list, Undo for every destructive action, and reduced motion still reads.
3. **The gates are green**, in this order: format → `oxlint` → `tsc -b` → `bun test` → `vite build`. They prove that it
   runs. They say nothing about 1.
4. **The docs are true** (`references/docs.md`), and the report shows pictures, what is still weak and what couldn't be
   checked.

## Files

| File | Read it when |
|---|---|
| `references/design-process.md` | Before any new app, redesign or new screen; and for the look loop at the end |
| `references/composition.md` | Laying out or judging any screen: targets, recipes per kind of screen, patterns to avoid |
| `references/components.md` | Every new screen: which component for what the user is doing, laptop and phone, and what not to use |
| `references/visuals.md` | Any state, amount, trend or thing with a look: what to draw, bar or ring, which chart, when none |
| `references/design-system-craft.md` | Styling a piece: type scale, control sizes, surfaces, radius, focus, icons |
| `references/design-system.md` | Tokens, themes, accents, the launch without a flash |
| `references/motion.md` | Anything that moves; press feedback, haptics, optimistic ticks, keyboard, focus |
| `references/shells-and-mobile.md` | The two shells, safe areas, the on-screen keyboard, sheets, touch and gestures, Back |
| `references/feedback-states.md` | Loading, empty, saving, offline, errors, toasts, the words in the UI |
| `references/setup.md` | Kickoff: install and wire everything, in order |
| `references/revamp.md` | Revamp: the verdict, the audit, migration order |
| `references/routing.md` | Routes, search params, navigation verbs, the detail layer, view transitions |
| `references/data.md` | Query client, loaders, prefetch, services, realtime, optimistic writes, local-first |
| `references/scroll-and-paging.md` | Scroll restoration ids, infinite lists |
| `references/forms.md` | TanStack Form + Zod + shadcn Field |
| `references/pwa.md` | Manifest, service worker, updates, share target, push |
| `references/server-contract.md` | Before planning screens over a server: what the UI needs from it, and the fallbacks |
| `references/docs.md` | The project's `AGENTS.md`, its plan, and where facts live |
| `assets/wireframes.html` | Copy into the project and draw its screens in it |
| `scripts/look.mjs` | Run it, don't read it: `node scripts/look.mjs <url> /path ... --out DIR` takes the screenshots and prints the measurements. Refuses writes, so it is safe on a live app |
