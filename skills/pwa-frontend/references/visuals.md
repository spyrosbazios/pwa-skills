# Visuals: show it, don't describe it

People see a colour, a length or a shape before they read a word. So before writing a label, a badge or a line of
explanation, ask whether the thing can be shown. Take the first of these that fits:

1. **Draw the thing itself** ([below](#draw-the-thing-itself)).
2. **Change how it looks**: a done row fades, an unread one is semibold, an active one is lit.
3. **Add one small mark**: a dot, a ring, a bar, a sparkline.
4. **A chart**, when there is a question that only a chart answers.
5. **Words**, when nothing above says it. Often that is one figure or one word, and that is fine.

## Contents

- [Draw the thing itself](#draw-the-thing-itself), [States without badges](#states-without-badges)
- [Which chart](#which-chart), [Bar or ring](#bar-or-ring), [When not to chart](#when-not-to-chart)
- [Building them](#building-them)

## Draw the thing itself

A 3D-printing app listed its filaments in Settings. A name, a colour name and a badge each would have worked. It draws
each one as its **spool, wound in its own colour**, and the owner singled it out as the best thing in the redesign: you
find the orange one without reading. The same app draws a print plate as the bed seen from above, with every piece's outline
where it lies.

Go through what the app is about and look for things that have a **colour, a shape, an amount, a place or a face**:

| The thing | Drawn as |
|---|---|
| A material, a paint, a tag | itself in its own colour: a spool, a swatch, a tinted tile |
| A theme, a layout, a font to choose | a small preview of the outcome; the font's name set in that font |
| A disk, a tank, a battery | its shape, filled to its level |
| Slots, seats, shelves, rooms, a plate | the plan, with what is taken filled in |
| A day, a schedule, a night's sleep | a strip of time with its blocks |
| A book, a film, a person, an app | its cover, poster, face or icon |

- **It is drawn from the item's data**, so two items look different. The same picture on every item is an icon.
- Keep it plain: flat shapes, a dozen or two lines of SVG, recognisable at 40px and good at 96px.
- **Structure takes tokens, the item's own colour is data** (`fill={colour}`). That is the one place a component may hold a colour
  it didn't get from the theme. Give it an edge that shows on both grounds, and try it with white, black and the ground's own
  colour.
- Unknown is a plain grey version that nobody takes for a real value.
- The name stays, under or beside it. The picture is for finding, the name for being sure.

## States without badges

- **Normal is silent.** Ready, online, synced, enabled and up to date get no badge and no text. If everything is well on a screen,
  nothing on it says so, or one line says it once for all.
- **One item shows one state**: the one that changes what the user would do next. The rest is in its detail.
- **One state is said once.** Never a badge and a sentence and an icon for the same fact.
- A badge is for a word that must be read to act ("1 failed", "Expired"). Three or more badges in a row are a list of
  attributes: make them plain `faint` text, or drop them.
- No text that explains the interface. If a control needs a sentence, first try a better label, then a picture of what
  it does.

## Which chart

Write down the question the chart answers, in the user's words. The question picks the form:

| The question | Use | Not |
|---|---|---|
| How far along is this one? | a bar in its row, or a ring ([below](#bar-or-ring)) | a percentage alone, if it moves |
| How close is it to the limit? | a bar with the limit marked; it changes colour only past the limit | a gauge with a needle |
| Which way is it going? (in a row or beside a figure) | a sparkline, no axes, the latest value beside it | an arrow and a percentage without a period |
| How did it change over time? | a line; an area when it is one amount that starts at zero | columns for 60 days |
| How much in each day, week or month? | columns | a line joining separate totals |
| Which is the biggest? | horizontal bars, sorted, the name on the left and the value at the end | a pie |
| What is it made of? | one stacked bar with its parts labelled; a donut for 2 to 4 parts with the total in the middle | a pie of eight slices |
| Did it meet the target, or beat last time? | the bar with a tick at the target, and the difference in words ("€40 under") | two bars and a legend |
| When does it happen? | a grid of days or hours, shaded in 4 or 5 steps of one colour | 24 columns |
| Do these two go together? | a scatter | two lines on two axes |
| What is the exact figure, for many things? | a `Table` with right-aligned figures | any chart |
| What is it now? | the figure | a chart of one number |

Radar charts are for comparing the *shape* of two or three things over the same 5 to 8 qualities. For anything else, bars.

## Bar or ring

Both say "this much of the whole". People compare lengths well and angles badly, so what matters is whether it is
compared.

| Use a bar | Use a ring |
|---|---|
| it has a row's width to spare | the space is small and square: a tile's corner, a tab, an icon button, a phone header |
| several are read against each other | it stands alone |
| the difference between 62% and 68% matters | "about a third", "nearly done" is enough |
| there is a limit or a target to mark | it goes *around* what it measures: a play button, a cover, a person, a countdown, a control's own value |

- A ring needs a real whole: 100% must mean finished or full. Sales, followers and temperatures have none.
- 16 to 24px is a mark with no text. 36px holds two digits, 56px holds "100%". The stroke is about a tenth of
  the width, and a sixth at mark size (`size-5 stroke-[5.5]`), or it disappears.
- **Rings inside each other: three at most**, each with its own goal, and only as the lead of a screen. Never to rank things.
- A half ring (a gauge) only where zones matter, such as good, high and too high. Otherwise a bar says it in less room.
- One kind per place: a list doesn't show rings on some rows and bars on others.

## When not to chart

A chart is a cost: space, colour and a moment's thought. Most screens have none, and that is right.

- **Cover it with your hand.** If the user would do the same thing without it, take it out.
- One chart leads a screen at most. Rows may carry one small mark each, the same kind, and only if it tells the rows apart. The same
  grey bar under every row only doubles the list's height.
- Under about six points there is no trend: print the figures. A flat line is a sentence ("Same as last week").
- Never a chart to fill a space, or a row of cards that each have a sparkline because the first one did.

## Building them

- **Marks are plain SVG or a `div`**, never a chart library: a ring, a bar, a sparkline and a strip are 10 to 20 lines each and sit
  in the app's kit. **Charts with axes are shadcn's `chart`** (`shadcn add chart`, Recharts), which brings the tooltip and the legend.
- Load the `dataviz` skill too, if the agent has one, before drawing a chart with axes.

```tsx
/** One value out of a whole, 0 to 100. Whatever uses it says the figure in text, so the ring is for the eye only. */
export function Ring({ value, className }: { value: number; className?: string }) {
  return (
    <svg viewBox="0 0 36 36" aria-hidden className={cn("size-9 -rotate-90 fill-none stroke-3 text-dim", className)}>
      <circle cx="18" cy="18" r="15" className="stroke-fg/12" />
      <circle cx="18" cy="18" r="15" pathLength={100} strokeDasharray={`${value} 100`} strokeLinecap="round"
        className={cn("stroke-current transition-[stroke-dasharray] duration-200", value <= 0 && "opacity-0")} />
    </svg>
  );
}
```

- **Colour**: the accent marks the one part the chart is about (today, the chosen one) and the rest is quiet. Thin things (a line, a
  6px bar, a ring) are quiet in `dim`; **filled columns need `--chart-2`**, a quarter-strength `fg`, because a block of `dim` is the
  heaviest thing on the page. Several series take `--chart-1` to `--chart-5`, which point at the theme (`design-system.md`). `warn` and `down` mean trouble here too.
- **Label the thing itself**: a name at the end of its line beats a legend, and two series never need one. A target line says what it
  is ("goal 45"). Gridlines are faint or gone. An axis has as few labels as still make sense.
- **Bars start at zero**, and bars in one column share one scale, or €238 draws longer than €322. A line may start higher.
- **Height**: 20 to 24px for a sparkline, 160 to 240px for a chart in a page. On a phone it takes the full width with fewer labels,
  and a press shows the value that hovering shows on a laptop.
- **The figure is always there as text**: printed beside a mark, which is then `aria-hidden`, or in the label of a `role="img"`.
- A value that changes glides once. Charts don't draw themselves in on every visit.
- **Loading** is a skeleton of the same height. **No data** is one line in the chart's place, not empty axes.
- Look at it with real data: one point, none, one huge outlier, the longest name, light and dark.
