# Design system

The goal: change a colour in one place and the whole app follows: every component, light and dark, every accent, the
installed app's launch colours and the browser's theme colour. This file is the pipeline. How the pieces look is
`design-system-craft.md`, how a screen is put together `composition.md`, motion `motion.md`.

## Contents

- [One source](#one-source): palettes, tints, many themes, accents
- [Generated, never copied](#generated-never-copied): the Vite plugin and the runtime hook
- [Tailwind 4 mapping](#tailwind-4-mapping-indexcss)
- [A launch without a flash](#a-launch-without-a-flash)

## One source

`core/theme.ts` exports the themes as data. At least `light` and `dark` are required; more are cheap (below).

```ts
// Values come from the approved mock (design-process.md). Say what each is for beside it, the accent above all.
export type Palette = {
  bg: string; card: string; raised: string; line: string;    // grounds and edges
  fg: string; dim: string; faint: string;                    // text, by emphasis
  brand: string; up: string; down: string; warn: string;     // accent and statuses
};
export type Theme = { name: ThemeName; label: string; scheme: "light" | "dark"; C: Palette; TINT: Tint };
export const THEMES: Record<ThemeName, Theme> = { light: theme(...), dark: theme(...) };
export const DEFAULT_THEME: ThemeName = "dark";
```

- **Raw colour values live only in this file.** Name tokens by role (`dim`, `raised`, `down`), not hue (`gray-500`): a
  role survives a redesign.
- **Surfaces climb a visible step**: `bg` < `card` < `raised` in lightness (dark) so a section reads as its own colour,
  not a hairline on the same black; in light, `card` is the lightest (white) and `raised` a step darker than `bg`.
  `line` sits one step beyond `raised`. Never pure-white text on dark: `fg` is a soft off-white (~92% lightness).
- Text has three strengths and nothing else: `fg`, `dim` (secondary), `faint` (meta, placeholders).
- Add a pure-black "OLED" dark (`bg` true black, near-black `card`) as a theme, not a special case: same shape.

### Tints are derived, not written

Every translucent fill is made once from the palette, so "the brand at 14%" exists in one line:

```ts
const alpha = (hex: string, a: number) => `rgba(${channels(hex).join(", ")}, ${a})`;   // channels: #rrggbb -> [r,g,b]
const tints = (C: Palette) => ({
  muted: alpha(C.fg, 0.07),        // pressed / tonal fill (shadcn --muted)
  accent: alpha(C.brand, 0.14),    // selected fill (shadcn --accent; an opaque raised vanishes on popovers)
  "brand-soft": alpha(C.brand, 0.1), "brand-line": alpha(C.brand, 0.26),   // a brand-coloured section: wash + edge
  "down-soft": alpha(C.down, 0.06), "down-subtle": alpha(C.down, 0.16),    // same pair for up and warn
  scrim: alpha("#000000", 0.55),   // what lies under a sheet or dialog (the one literal besides the palettes: this file only)
});
```

A theme is `theme(name, label, scheme, palette)` returning `{ ..., C, TINT: tints(C) }`; nothing else is hand-written.

### Many themes, one rule

A theme is 11 values, so ship a dozen (named community palettes work: Nord, Catppuccin, Rosé Pine, Tokyo Night,
Gruvbox, Solarized, plus a paper/sepia and a blue-grey light). Hold every one to **AA (4.5:1) for `fg`, `dim` and the
four coloured roles on `bg`**. When a borrowed palette fails (its red, green, yellow, or its blue brand on light),
deepen that value one step in the theme and say why in a comment. A unit test that computes contrast for every theme
keeps new ones honest. On light grounds `brand`, `up`, `down` and `warn` are the deep tone (they are text); on dark
they are the pale tone (about 8:1 on black).

### Accents over any theme

```ts
export const ACCENTS = { violet: { label: "Violet", dark: "...", light: "..." }, /* ~18 */ };   // pale tone for dark, deep for light
export const accentColor = (t: Theme, a: AccentName) => (a === "theme" ? t.C.brand : ACCENTS[a][t.scheme]);
const cache = new Map<string, Theme>();
export function withAccent(t: Theme, a: AccentName): Theme {          // brand swapped, tints made again
  if (a === "theme") return t;
  const key = `${t.name}:${a}`;
  if (!cache.has(key)) { const C = { ...t.C, brand: ACCENTS[a][t.scheme] }; cache.set(key, { ...t, C, TINT: tints(C) }); }
  return cache.get(key)!;
}
```

`"theme"` keeps the theme's own brand. Two tones per accent is what makes one pick look right on both a black and a
white ground. The cache gives one object per pair, so an effect depending on it re-runs only when the pick changes.

## Generated, never copied

- A small Vite plugin turns the default theme (plus `themeVars(theme)`: palette, tints, any categorical colours) into
  `:root { --app-bg: ...; }` as a virtual module (`virtual:app-theme.css`). Declare Vite's `Plugin` shape structurally
  in `core` so `core` stays dependency-free; each client type-checks it against its own Vite.
- **Import it from `main.tsx`.** Tailwind's CSS `@import` can't resolve Vite virtual modules.
- The same plugin writes `manifest-colors.json` (`{ [theme]: bg }`) for the server's manifest, and injects the default
  `<meta name="theme-color">`.
- The marketing site, extension and any native companion import the same `core/theme.ts`, so one edit reaches all.
- `index.css` also holds a literal `:root` default (the default theme's values, `color-scheme`) so the page is right
  even before the virtual module or any script runs.

### Runtime

One hook mounted once at the root, in a **layout effect** (before paint) writes the look in force:

```ts
useLayoutEffect(() => {
  const { scheme, vars } = pageTheme(withAccent(THEMES[theme], accent));
  const root = document.documentElement;
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(`--app-${k}`, v);
  root.style.colorScheme = scheme;                         // scrollbars, form controls, system bars
  root.classList.toggle("dark", scheme === "dark");        // Tailwind's variant
  root.dataset.scheme = scheme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", vars.bg);
}, [theme, accent, scheme]);
```

Theme and accent are synced preferences (`data.md`), kept in `localStorage` too so the boot script can read them.

## Tailwind 4 mapping (`index.css`)

```css
@import "tailwindcss";
@custom-variant dark (&:is(.dark *));

@theme inline {
  --font-sans: "Your Face", system-ui, sans-serif;  --font-mono: "Your Mono", ui-monospace, monospace;
  --color-bg: var(--app-bg);   --color-raised: var(--app-raised); --color-line: var(--app-line);
  --color-fg: var(--app-fg);   --color-dim: var(--app-dim);       --color-faint: var(--app-faint);
  --color-brand: var(--app-brand); --color-up: var(--app-up); --color-down: var(--app-down); --color-warn: var(--app-warn);
  --radius-sm: calc(var(--radius) * 0.6);  --radius-md: calc(var(--radius) * 0.8);  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) * 1.4);  --radius-2xl: calc(var(--radius) * 1.8);
}
/* shadcn's variables pointed at ours, so its components follow the theme */
:root {
  --radius: 0.75rem;
  --background: var(--app-bg);  --foreground: var(--app-fg);  --card: var(--app-card);
  --popover: var(--app-raised); --secondary: var(--app-raised);
  --primary: var(--app-fg);     --primary-foreground: var(--app-bg);   /* the main button is the page's inverse; the accent stays for active and chosen */
  --muted: var(--app-muted);    --muted-foreground: var(--app-dim);
  --accent: var(--app-accent);  --accent-foreground: var(--app-brand);
  --destructive: var(--app-down); --border: var(--app-line); --input: var(--app-line); --ring: var(--app-brand);
  /* chart series, in order of use: the one the chart is about first. Left alone, Mira's are five greys, the same in light and
     dark. An app with no categorical colours adds two hues to its theme for 3 and 4 */
  --chart-1: var(--app-brand); --chart-2: color-mix(in oklab, var(--app-fg) 26%, var(--app-bg)); --chart-3: var(--app-note-blue-line);
  --chart-4: var(--app-note-green-line); --chart-5: var(--app-faint);
}
/* generated ui/ overlays paint bg-black/10: point them at the theme's scrim (unlayered, so it beats the utility) */
[data-slot$="-overlay"] { background-color: var(--app-scrim); }
/* shadcn's chart styles miss Recharts 3.8's axis labels, which stay #666 in every theme (2026-12-26) */
.recharts-cartesian-axis-tick-value, .recharts-polar-angle-axis-tick-value { fill: var(--app-dim); }
```

Components then use `bg-raised text-dim border-line`, never a literal. `--radius` is the single knob for the app's
personality (see craft: radius). Because `ui/` is generated and never hand-edited, every override of it goes in
`index.css` by `data-slot`.

## A launch without a flash

An installed PWA goes OS splash → blank page → app unless you stop it. Three pieces make the three agree:

1. **The manifest** (`pwa.md`): `background_color` and `theme_color` are the user's theme's `bg`, so the OS splash is
   already the right colour.
2. **An inline boot script** in `<head>`, injected by a Vite plugin from the same `core/theme.ts`. It must run before
   any bundle and survive broken storage:

   ```ts
   const data = { themes: { [name]: [bg, fg, brand, scheme] }, accents: { [name]: [onDark, onLight] } };   // read at build
   // emitted: (function(){ var T=..., A=..., t=DEFAULT, a="theme";
   //   try { var p = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}") || {}; if (T[p.theme]) t = p.theme; if (p.accent === "theme" || A[p.accent]) a = p.accent; } catch (e) {}
   //   var l = T[t], s = l[3], b = a === "theme" ? l[2] : A[a][s === "dark" ? 0 : 1], r = document.documentElement;
   //   r.style.setProperty("--app-bg", l[0]); /* fg, brand likewise */ r.style.colorScheme = s;
   //   r.classList.toggle("dark", s === "dark"); r.dataset.scheme = s; meta[name=theme-color].content = l[0]; })();
   ```

   Ship only bg, fg, brand and scheme (the tuple), not whole palettes: the rest arrives with the hook. The storage key
   lives in a tiny import-free module (`lib/storage-keys.ts`) because the build reads it in Node before the app exists.
3. **A cover layer**: the plugin also injects `<div id="splash" aria-hidden>` into the body and an inline `<style>`:
   `position:fixed; inset:0; z-index:1000; background:var(--app-bg)`; `[data-done]` sets `opacity:0; pointer-events:none`
   with a 300 ms `cubic-bezier(0.23,1,0.32,1)` transition, none under reduced motion.

   Remove it with `router.subscribe("onRendered")`: two nested `requestAnimationFrame`s later (the screen beneath has
   painted), set `data-done`, then `remove()` after the fade. A 3 s cap removes it anyway, so a screen that never
   renders (a loader stuck on first sync) isn't hidden forever.

**Ground only, no logo.** The OS splash has just shown the icon; a second one in the page read as two splash screens.
`index.html` carries a default `class="dark"` (matching `DEFAULT_THEME`) so even the frame before the script is right.
