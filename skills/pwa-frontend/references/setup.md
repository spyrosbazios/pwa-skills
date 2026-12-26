# Kickoff setup

**Design first.** Go through `design-process.md` steps 1 to 4 before step 1 here. Wiring a stack takes the same time
whatever the app looks like, and a shell built before anyone decided what the screens hold gets kept because it exists.

Then run the steps in order. Each one leaves a working app, so stop and fix anything that fails before moving on. Before
running any install, check the latest docs for each tool: CLIs change their prompts and flags.

## Layout

```
<app>/
  packages/core/          wire types, Zod schemas, defensive readers, theme tokens, pure logic. No React, no I/O.
  web/
    index.html            viewport meta, theme-color meta, boot script injected by a Vite plugin
    vite.config.ts        plugins: tanstackRouter (first), react, tailwind, theme, boot, VitePWA
    sw/sw.ts              the service worker
    src/
      main.tsx            imports the generated theme CSS, renders <Root/>
      root.tsx            providers: QueryClientProvider, theme, AnimateUIProvider, Toaster, RouterProvider
      router.ts           createRouter + QueryClient + every router option, in one place
      routes/             file routes; routeTree.gen.ts is generated and committed
      services/           api.ts (axios instance) + one file per resource + realtime.ts
      hooks/              query/mutation hooks per resource, media and gesture hooks
      lib/                pure, tested helpers: route-search, nav verbs, scroll ids, loaders
      components/         screens, shells, app components
      components/ui/      shadcn output: never edited by hand
    test/                 bun test
  server/                 the app's own server, if it has one (server-contract.md)
  docs/plan.md            what it is for, its screens, its look (design-process.md)
  design/                 wireframes.html, mock.html
  AGENTS.md               see docs.md
```

A small app may skip `packages/core` and keep `src/core/` instead. Make it a package as soon as a second client
(CLI, server, extension) appears.

## Steps

1. **Scaffold.** Use `bun create vite web --template react-ts`. Turn on TypeScript strict and set the `@/` alias to `src/` (plus
   `@/core/` to the core package) in both `tsconfig` and `vite.config.ts`.
   Add React Compiler, so nobody writes `useMemo` by hand: `bun add -d babel-plugin-react-compiler @rolldown/plugin-babel`, then
   `babel({ presets: [reactCompilerPreset()] })` right after `react()`; the preset comes from `@vitejs/plugin-react` 6.
2. **Tailwind 4.** `bun add tailwindcss @tailwindcss/vite`, add the plugin, and put `@import "tailwindcss";` in `index.css`.
3. **shadcn.** `bunx --bun shadcn@latest init -y --base radix --preset mira` (it needs step 2 and the `@/` alias first). Confirm `components.json` has
   `"style": "radix-mira"` and `"iconLibrary": "hugeicons"` (the Mira preset defaults; keep them). Then add what the first screens need:
   `bunx --bun shadcn@latest add button input field dialog drawer sheet dropdown-menu popover tooltip skeleton sonner command empty`.
   Later ones come from `components.md`, when a screen needs them. Two things that look wrong and one that is: `import { cn } from "cn"`
   is shadcn's own package, keep it; `sonner` brings `next-themes`, which this theme pipeline doesn't use; and `spinner` doesn't
   type-check with Hugeicons (2026-12-26), so spin `Loading03Icon` instead (`feedback-states.md`).
4. **Animate UI.**
   - `bun add @animate-ui/react motion`, and check that `radix-ui` is in `package.json`: it is an optional peer, so nothing
     complains until the build fails.
   - `bunx @animate-ui/cli@latest animate all` (rerun it after every `shadcn add`; it skips what is already animated)
   - **Install its agent skill in the project:** `bun x skills add imskyleen/animate-ui`. Every agent working in the repo
     then follows Animate UI's motion rules.
   - Wrap the app in `AnimateUIProvider` if the pace needs tuning (`tempo`).
5. **Icons.** `bun add @hugeicons/react @hugeicons/core-free-icons` (init usually adds them). `components.json` `iconLibrary` stays `hugeicons`.
6. **Theme pipeline.** Take the values and the typeface from `design/mock.html`, check that the face has every alphabet the app shows
   (Geist has no Greek, so Greek text fell back to a system font), build the theme module and the Vite
   plugin from `design-system.md`, then point shadcn's variables at your tokens. The preset's own greys and font are gone
   after this step.
7. **Router.** `bun add @tanstack/react-router` and `bun add -d @tanstack/router-plugin`. Add
   `tanstackRouter({ target: "react", autoCodeSplitting: true })` **before** `react()`. Create `src/router.ts` and the
   root and layout routes from `routing.md`.
   Then **read the libraries' own guides** instead of guessing: `bunx @tanstack/intent@latest list` shows the agent skills that
   ship inside the installed packages (Router, Table) and the command that prints each one. They match the installed version;
   Table 9, for one, differs from the version 8 most agents remember. Install shadcn's too: `bun x skills add shadcn/ui`.
8. **Query and HTTP.** `bun add @tanstack/react-query axios`. Create `services/api.ts`, the `QueryClient` in `router.ts`,
   and `lib/loaders.ts` (`data.md`).
9. **Forms.** `bun add @tanstack/react-form zod` (`forms.md`).
10. **Shells.** Build `shell.tsx` with the rail and the phone's tab bar, as the wireframes draw them (`shells-and-mobile.md`).
11. **PWA.** `bun add -d vite-plugin-pwa` and `bun add workbox-precaching workbox-routing workbox-strategies`.
    Add the service worker, icons and update toast (`pwa.md`).
12. **Connect the server.** Pick it with `server-contract.md`; if the app needs a new one, build it now with the
    `pocketbase-backend` skill. In dev, Vite's `server.proxy` sends the API's prefixes to it. Seed it with the wireframes'
    content, so every screen is judged on real data.
13. **Quality.** `bun add -d oxlint prettier`. Scripts: `"format": "prettier --write ."`,
    `"build": "tsc -b && vite build"`, `"typecheck": "tsc -b"`, `"lint": "oxlint"`, `"test": "bun test"`.
    Add Playwright's Chromium (`bun add -d playwright && bunx playwright install chromium`) for `scripts/look.mjs`.
14. **The key screen, finished**, then the kit lifted out of it, then every other screen (`design-process.md` steps 5
    and 6). This is where most of the time goes; steps 1 to 13 only make it possible.
15. **Docs.** Write `AGENTS.md` (`docs.md`).

## Providers (`root.tsx`)

```tsx
<QueryClientProvider client={queryClient}>
  <ThemeProvider>            {/* applies the chosen theme's variables + `dark` class */}
    <AnimateUIProvider>
      <RouterProvider router={router} />
      <Toaster />
    </AnimateUIProvider>
  </ThemeProvider>
</QueryClientProvider>
```

During development, mount the TanStack Router and Query devtools inside the root route, only when `import.meta.env.DEV`.
