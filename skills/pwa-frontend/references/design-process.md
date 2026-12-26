# Design process: decide the look before the code

The apps built this way that came out well had a plan, wireframes of every screen and one real-looking screen agreed
before the first component. The one that came out badly had none of that: it passed lint, types, tests and build, every
primitive was the right one, and its owner called it trash. Correct parts don't compose themselves. This phase is where
the composition gets decided, while changing it is still cheap.

## Contents

1. [The brief](#1-the-brief)
2. [Wireframes](#2-wireframes)
3. [The key screen, for real](#3-the-key-screen-for-real)
4. [One approval](#4-one-approval)
5. [Build outward from the key screen](#5-build-outward-from-the-key-screen)
6. [The look loop](#6-the-look-loop)
7. [What the owner corrects](#7-what-the-owner-corrects)

How much of it to do:

| The work | Do |
|---|---|
| A new app, or a revamp of the look | All of it |
| A new screen in an app that already has its look | A wireframe of that screen, laptop and phone; then 5 and 6. No approval stop |
| A change inside a screen | The look loop only |

## 1. The brief

Write `docs/plan.md`, one page. Take what the owner already said, fill the gaps with your own best call, and mark those
calls as yours, so the owner can overrule one in a word instead of answering a questionnaire.

- **What it is for**: who opens it, when, on which device, and what they want to have done a minute later.
- **What it isn't**: the features left out on purpose.
- **Screens**: every one, each with its *one job* in a sentence. Two screens with one job are one screen. For each, what
  has to be visible without scrolling.
- **The look, in one sentence** of concrete nouns: grounds, edges, the accent, the shape of the controls, what is
  brightest. "Layered near-black greys, hairline borders, one amber accent, pill-shaped tabs, quiet metadata, and the
  headline brightest in each row" can be built and checked. "Modern, clean and polished" can't.
- **The accent and what it means**: one colour that comes from the subject, and the only things it may mark (active,
  chosen, needs attention).
- **The typeface, with its reason**: a trading feed took IBM Plex Sans because I, l and 1 differ in tickers; a notes app
  took Atkinson Hyperlegible because it is read all day. The CLI having installed it is not a reason.
- **What can be shown**: the things this app is about that have a colour, a shape, an amount or a place, and how each is drawn
  (`visuals.md`). One of these is usually what people remember the app by.
- **Density, as a number**: how many items the main screen shows at 1440 × 900 and at 390 × 844. Count what the owner's
  current tool, or the best app of the kind, shows, and set the target from that.
- **How it behaves**, as a few rules that hold everywhere: what sideways, down and hold do; what saves itself; what must
  never move under the reader; what is one line until asked for.

If the owner names an app they like, look at it (screenshots, its site) and write down *what* makes it work, in numbers
and nouns. Borrow that and leave its branding.

## 2. Wireframes

Copy `assets/wireframes.html` to `design/wireframes.html` in the project and draw **every screen, laptop and phone side
by side**, in its greys. Grey on purpose: a layout that only works once it has colour doesn't work.

- **Real content**, taken from the app's own data or typed as it would really be: the longest title, the item with no
  picture, 0, 1 and 400 of something. "Lorem" and "Item 1" hide every problem worth finding here.
- **Numbered notes** beside each frame say why a thing is where it is, and what a tap, a swipe or a key does. If a note
  explains what a control is, the control needs a better label.
- Draw the pictures, marks and charts too, roughly. Each chart has its question written beside it (`visuals.md`).
- Draw the moments, not only the resting state: an item open, a selection being made, nothing here yet, offline.
- The phone frame is drawn for a thumb, not squeezed from the laptop's (`composition.md`, The phone is its own design).

Check them against `composition.md` before going on. Moving a box here costs a line; later it costs a screen.

## 3. The key screen, for real

Pick the screen the app will be judged by, the one that is open most. Build it once in the finished look as
`design/mock.html`, a single static page: the real typeface, the theme's values, real content, laptop and phone widths,
light and dark. It is a drawing, so raw colours are fine here and nowhere else.

Then look at it:

    node <skill>/scripts/look.mjs file://$PWD/design/mock.html "" --out /tmp/look

Put it through one round of the look loop (step 6) before anyone else sees it. A first render is a draft, and it usually
shows the habits listed in `composition.md` under Patterns to avoid.

## 4. One approval

Show the owner the plan's look and screens, the wireframes and the mock together, as pictures they can open. Ask one
question: build this? List the calls you made for them, so they can change one.

This is the only stop. After a yes, build to the end without checking in: every later question is either answered by
the plan or yours to decide and report. If nobody is there to answer (an unattended run), take your own recommendation,
say so in the report, and carry on.

## 5. Build outward from the key screen

1. Theme tokens and typeface from the mock (`design-system.md`), then the shell (`shells-and-mobile.md`).
2. The key screen, finished: real data, both widths, both themes, motion, loading, empty, error. Put it through the look
   loop until it is as good as the mock, or better.
3. Lift what it is made of into the app's own kit: the control row, pills, row or tile, section heading, empty state,
   sheet. Every other screen is built from that kit, which is what makes ten screens look like one app.
4. The other screens, each against its wireframe.

## 6. The look loop

Get a screen working end to end first, then spend most of the effort looking at it and improving it. Tests can't see it.

1. **Render** every route: `node <skill>/scripts/look.mjs <url> /feed /settings ... --out /tmp/look`. Open the
   screenshots, all of them: laptop and phone, light and dark. Then crop and enlarge a control row, a list row and a
   sheet: labels sitting high in their buttons, text touching a hairline and uneven gaps don't show at full size, and
   people feel them.
2. **Judge**, in this order:
   - What is brightest and heaviest when you squint? It should be the content, not a title or a toolbar.
   - How much of the first screen is content? Compare with the plan's number and the targets in `composition.md`.
   - What could go, with nobody missing it? What is said or offered twice?
   - What is said in words or a badge that could be shown? Which badge only reports that all is well?
   - Does each chart answer a question someone has here, in the form `visuals.md` gives for it?
   - Does the same kind of thing look the same on every screen, and does every screen start at the same edge?
   - On the phone: does the thumb reach it, does the bar or the keyboard cover anything, is anything cut off?
   - Does it still hold with the longest title, no picture and one item?
   - Would you know this app from its screenshot with the name covered?
3. **Fix the worst thing first**, at its root: a gap that is wrong on three screens is a kit or token fix.
4. **Get fresh eyes.** Give a subagent the screenshots and the plan, not your opinion of them, and ask: "You are a
   demanding product designer. Name the five weakest things you see, worst first: the screen, the spot, what is wrong and
   what to do instead. Don't list strengths." Fix what holds up.
5. **Render again** and compare with the last set.

Two rounds after the first draft is the default; more only when the owner asks or a screen still misses its targets.
Motion doesn't show in a still: record it, or step through it, before saying that it works.

Report with before and after pictures, what is still weak, and what couldn't be checked. Never claim a look or an
animation nobody has seen.

## 7. What the owner corrects

A correction is about a kind of thing, rarely one spot. "Remove the card around the search bar" means no boxes around
controls, on every screen. Fix the kind everywhere, then add one line with its reason to the project's `AGENTS.md` under
Look (`docs.md`), so the next agent starts from it.
