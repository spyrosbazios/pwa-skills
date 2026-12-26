# Revamp: look first, audit second, then change it screen by screen

An existing app has working behaviour worth keeping. It usually also has a layout that isn't, and **a better stack under the
same layout is the same app to its owner**. One revamp moved every layer, swapped the primitives and passed every test;
the reply was "it looks like trash, redesign it". So the look is judged first and redesigned on purpose, and the stack
moves underneath it.

## Contents

- [1. Look](#1-look)
- [2. Audit](#2-audit-read-only)
- [3. Redesign and approve](#3-redesign-and-approve)
- [4. Migrate](#4-migrate-one-layer-per-change)

If the owner only wants it to look better ("redesign it", "make it modern"), do 1 and 3, then rebuild the screens. Raise
the stack only where it stands in the way. If they only want the stack moved, say in the approval that the look stays as
it is, and show it.

**The server stays as it is.** A revamp changes the client; the present API is a fixed input (`server-contract.md`). If the
owner also wants the server moved, that is a separate change with the `pocketbase-backend` skill, before or after this one.

## 1. Look

Before reading any code, open the running app the way its owner does:

    node <skill>/scripts/look.mjs <url> /every /route --out /tmp/look-before

Look at every screenshot and write the verdict before the code can explain things away. For each screen: its job, what
the eye goes to first, how much of the first screen is content, what is said or offered twice, and the worst thing about
it. Put the measured numbers beside the targets in `composition.md`. Keep the pictures; they are the "before".

**An existing `DESIGN.md`, theme or style rule is evidence, not law.** It often recorded the very look that is being
replaced ("controls at least 48 pixels", "a bold title on wide pages", "a faint glow behind the page"), and every
redesign that obeyed it came out the same. List the rules you intend to drop and why, get them approved with the
design, then rewrite the document. Rules about behaviour, safety and data stay.

## 2. Audit (read-only)

Produce one report with these sections. Delegate the reading to subagents when the app is large: one per area.

**Stack gap**: a table of each layer in SKILL.md's stack vs. what the app uses now, with a migration cost
(S / M / L) for each.

**Rule gap**: each SKILL.md rule (tokens, URL state, prefetch, skeletons, scroll, detail layer, shells, PWA, realtime,
core package) marked *met*, *partly* or *missing*, with the file that shows it.

**Server gap**: each row of `server-contract.md` the present server doesn't meet, the fallback you'll use, and what the UI
would gain if it did.

**No-go count**: raw colours, edited `components/ui/`, emoji icons, stray `console.*`, lint or ts suppressions. Give
counts and the worst files.

**Component audit**: the part that needs judgement. Inventory every UI component the app renders (its own and
third-party), then judge each **by the purpose it serves**, not by what it is called:

| Component | Where used | Purpose (what the user is doing) | Verdict | Replacement | Why |
|---|---|---|---|---|---|
| `Modal.tsx` | delete item | confirm a destructive action | swap | shadcn `AlertDialog` (Animate UI) | focus trap, Esc, motion for free |
| `SidePanel.tsx` | item detail | read and edit one item | swap | detail layer (`?item=`) + `Drawer` on phone | Back closes it; list stays mounted |
| `Spinner.tsx` | list loading | wait for content | swap | `Skeleton` in the list's shape | no layout shift |
| `TagChip.tsx` | item tiles | show a tag | keep + tokenise | — | fine; uses raw hex |
| `Tabs` (lib X) | settings | switch sections | swap | URL `?section=` + shadcn `Tabs` (Animate UI) | sections linkable |

Verdicts:

- **keep:** right component for the purpose, already on the stack.
- **tokenise:** right component, but its styling uses raw values.
- **animate:** right shadcn component, but it isn't run through Animate UI yet.
- **swap:** a better primitive exists for this purpose. Name it.
- **merge:** two or more components serve one purpose. Pick one.
- **delete:** unused or replaced by the platform.
- **show:** words or a badge that a drawing, a mark or a chart would say faster (`visuals.md`).
- **silence:** a badge or a line that only reports that all is well, or explains the interface.

Judge against `components.md`, which has a component for each purpose on laptop and phone, and against `visuals.md`.
Recommend an animated one only when it serves the purpose better, not because it moves.

**What could be shown**: list the things this app is about that have a colour, a shape, an amount or a place, and how each is
presented now. The ones that are only words today are often the best part of the redesign.

## 3. Redesign and approve

Go through `design-process.md` steps 1 to 4, with the app's real data in the wireframes. Start from each screen's job and
not from its present layout: keeping the old arrangement is a decision to defend, like any other.

Show the owner, in one go: the before pictures with the verdict, the plan and wireframes, the key screen's mock beside
the present one, the audit tables, and the order of work. Wait for the go-ahead and any changed verdicts. That is the
only stop.

## 4. Migrate, one layer per change

Each step ends with the gates green and the app working:

1. **Tooling:** bun, Vite, TypeScript strict, oxlint. No behaviour change.
2. **Tokens:** the theme module and pipeline, then replace raw colours. Light and dark.
3. **shadcn + Animate UI:** add the primitives, run `animate`, install the `imskyleen/animate-ui` skill, and build the
   app's kit (control row, pills, row or tile, heading, empty state, sheet) from the mock.
4. **Router and shells:** file routes, URL state, nav verbs, detail layer, rail and tab bar. Old routes redirect to new ones.
5. **Screens, the key one first.** Recompose each to its wireframe, applying the component verdicts as you go, and put it
   through the look loop. A screen whose components were swapped inside the old layout isn't done.
6. **Data:** services + Query + loaders + prefetch + skeletons, and realtime if the server has a feed. Remove the old
   fetching layer **completely** in the same step. No two data paths.
7. **PWA.**

Finish with `look.mjs` again over the same routes, and show before and after side by side with the numbers of both.

When a step replaces something, delete the old implementation in the same change: no compatibility shims and no
"legacy" folders.
