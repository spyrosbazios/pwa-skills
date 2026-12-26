# PWA skills

Two skills for coding agents (Claude Code, Codex and others that read `SKILL.md`):

| Skill | What it does |
|---|---|
| `pwa-frontend` | Designs, builds or redesigns a web app as one installable PWA: a full layout on a laptop, an app on a phone. It plans and wireframes first, then builds, then checks its own screenshots. |
| `pocketbase-backend` | Builds the server side with PocketBase in Docker, plus a Bun sidecar when one is needed. |

`pwa-frontend` works over any backend. It uses `pocketbase-backend` only when a new app needs a server, so install both
if you want full apps.

## Install

You need Node.js or Bun. Run one of these in your project folder:

```bash
# npm
npx skills@latest add spyrosbazios/pwa-skills

# pnpm
pnpm dlx skills@latest add spyrosbazios/pwa-skills

# Bun
bunx skills@latest add spyrosbazios/pwa-skills
```

It asks which skills and which agents to install for. Useful options, the same for all three:

| Option | Effect |
|---|---|
| `--global` | Install for all your projects, not only this one |
| `--skill pwa-frontend` | Install only that skill |
| `--agent claude-code` | Install for Claude Code only |

**Without a package manager:** download this repository and copy the folders in `skills/` to `~/.claude/skills/`
(Claude Code) or `~/.agents/skills/` (other agents).

Start a new agent session afterwards.

## Update

```bash
npx skills@latest update       # or: pnpm dlx skills@latest update / bunx skills@latest update
```

## Use

Ask in plain words, or name the skill. In Claude Code:

```
/pwa-frontend build an app that tracks my houseplants
/pwa-frontend this app looks dated, redesign it
/pwa-frontend add a statistics screen
```

For a new app or a redesign, it shows you a plan, wireframes and a realistic mock, and asks for one approval before it
builds.

## Good to know

- **The stack is opinionated**: React, Vite, TypeScript, Tailwind 4, shadcn/ui (Mira), Animate UI, TanStack Router and
  Query, Hugeicons. The examples in the skill come from real apps built with it.
- **New projects use Bun**, whichever way you installed the skill. A project that already has an npm or pnpm lockfile
  keeps its own package manager.
- The screenshot check needs Node.js and [Playwright](https://playwright.dev) with Chromium in the project.

## License

[MIT](LICENSE)
