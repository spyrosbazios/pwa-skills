#!/usr/bin/env node
// Screenshots every screen of a running web app at laptop and phone size, and measures what the eye judges:
// how far down the content starts, how many sizes, heights and radii are in use, what is said twice.
//
//   node look.mjs <base-url> <path>... [--out DIR] [--schemes dark,light] [--store JSON] [--wait MS] [--allow-writes]
//
//   node look.mjs http://127.0.0.1:5173 /feed /settings --out /tmp/look
//   node look.mjs file:///tmp/mock.html "" --out /tmp/look
//
// --store   localStorage to set before the app starts, e.g. '{"theme":"light"}', for an app that ignores the system's scheme
// Requests that would change data are refused unless --allow-writes, so it is safe on a live app.
// Needs Playwright with Chromium: found in the current project, else PLAYWRIGHT_FROM=/path/to/a/project/with/it.
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: "string", default: "look" },
    schemes: { type: "string", default: "dark,light" },
    store: { type: "string" },
    wait: { type: "string", default: "2500" }, // data, fonts and entry animations have settled by then on a LAN server
    "allow-writes": { type: "boolean", default: false },
  },
});
const [base, ...paths] = positionals;
if (!base) {
  console.error("usage: node look.mjs <base-url> <path>... [--out DIR] [--schemes dark,light] [--store JSON]");
  process.exit(2);
}

function playwright() {
  const roots = [process.env.PLAYWRIGHT_FROM, process.cwd(), join(process.cwd(), "web")].filter(Boolean);
  for (const root of roots)
    for (const name of ["playwright", "playwright-core", "@playwright/test"]) {
      if (!existsSync(join(root, "package.json"))) continue;
      try {
        return createRequire(resolve(root, "package.json"))(name).chromium;
      } catch {}
    }
  console.error(
    `Playwright not found from ${roots.join(", ")}.\n` +
      "Install it (bun add -d playwright && bunx playwright install chromium), or set PLAYWRIGHT_FROM to a project that has it.",
  );
  process.exit(2);
}

const VIEWS = {
  laptop: { viewport: { width: 1440, height: 900 } },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};

// Runs in the page.
function measure(phone) {
  const vw = innerWidth,
    vh = innerHeight;
  const shown = (el) => {
    const r = el.getBoundingClientRect(),
      s = getComputedStyle(el);
    return r.width > 1 && r.height > 1 && r.top < vh && r.bottom > 0 && r.left < vw && r.right > 0 && s.visibility !== "hidden" && +s.opacity > 0.05;
  };
  const tally = (list) => {
    const n = new Map();
    for (const x of list) n.set(x, (n.get(x) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]);
  };
  const all = [...document.body.querySelectorAll("*")].filter(shown);
  const ownText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const texts = all.filter(ownText);
  const size = (el) => Math.round(parseFloat(getComputedStyle(el).fontSize) * 2) / 2;

  // The content is the biggest group of three or more alike siblings outside the navigation: rows, tiles, cards.
  let list = null;
  for (const box of all) {
    if (box.closest("nav, aside, header, [role=tablist], [role=radiogroup], [role=toolbar], [role=navigation]")) continue;
    const kids = [...box.children].filter(shown).map((k) => k.getBoundingClientRect());
    if (kids.length < 3) continue;
    // Taller than most of the screen is a layer or a pane, not an item
    const alike = kids.filter((k) => Math.abs(k.width - kids.at(-1).width) < 4 && k.height > 20 && k.height < vh * 0.7);
    if (alike.length < 3) continue;
    const area = alike.reduce((n, k) => n + k.width * k.height, 0);
    if (!list || area > list.area) list = { area, top: Math.round(Math.min(...alike.map((k) => k.top))), count: alike.filter((k) => k.bottom <= vh + 4).length };
  }

  const controls = all.filter((el) => el.matches("button, a[href], input:not([type=hidden]), select, [role=button], [role=tab], [role=radio], [role=combobox]"));
  const box = (el) => el.getBoundingClientRect();
  const single = controls.filter((el) => box(el).height < 80 && box(el).width < 420);
  // One small label in a tall control. Under a finger 40 to 48px is right, whatever the text.
  const loose = single.filter((el) => {
    const inside = texts.filter((t) => el.contains(t));
    return inside.length === 1 && box(el).height / size(inside[0]) > 3.2 && box(el).height > (phone ? 48 : 32) && !el.querySelector("img");
  });
  const reach = (el) => {
    const r = box((el.matches("input, select") && el.closest("label")) || el), // a tap on the label is a tap on its field
      a = getComputedStyle(el, "::after");
    const grown = a.content !== "none" && a.position === "absolute";
    return [Math.max(r.width, grown ? parseFloat(a.width) || 0 : 0), Math.max(r.height, grown ? parseFloat(a.height) || 0 : 0)];
  };
  const name = (el) => (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40);
  const small = phone ? single.filter((el) => !el.closest("p") && Math.min(...reach(el)) < 39) : [];
  const radii = tally(all.map((el) => getComputedStyle(el).borderTopLeftRadius).filter((r) => r !== "0px" && !/%/.test(r)).map((r) => (parseFloat(r) > 99 ? "pill" : `${Math.round(parseFloat(r))}`)));
  const big = texts.reduce((m, el) => (size(el) > size(m) ? el : m), texts[0] ?? document.body);

  // A label's capitals should sit in the middle of its control. A font with odd metrics, or a line height that lost to
  // padding, puts every label in the app a few pixels high, and the eye reads that as cheap without knowing why.
  const pen = document.createElement("canvas").getContext("2d");
  const offBy = (el) => {
    const label = [...el.querySelectorAll("*"), el].filter((t) => ownText(t) && shown(t));
    if (label.length !== 1) return 0; // two lines, or a label and a count: nothing to centre on
    const icon = el.querySelector("svg"), middle = (r) => r.top + r.height / 2;
    if (icon && Math.abs(middle(box(icon)) - middle(box(label[0]))) > 6) return 0; // an icon above its label, as in a tab bar
    const node = [...label[0].childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()),
      range = document.createRange(),
      s = getComputedStyle(label[0]);
    range.selectNodeContents(node);
    const lines = range.getClientRects();
    if (lines.length !== 1) return 0;
    pen.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    const m = pen.measureText("H"),
      drawn = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent,
      baseline = lines[0].top + (lines[0].height - drawn) / 2 + m.fontBoundingBoxAscent;
    return baseline - m.actualBoundingBoxAscent / 2 - (box(el).top + box(el).height / 2);
  };
  const off = single.filter((el) => !el.matches("input, select") && box(el).height >= 24 && box(el).height <= 60 && !el.querySelector("img")).map((el) => [el, offBy(el)]).filter(([, d]) => Math.abs(d) > 1.5);
  const cut = texts.filter((el) => el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0 && getComputedStyle(el).overflowX === "hidden" && getComputedStyle(el).textOverflow !== "ellipsis" && box(el).width > 8);

  return {
    contentTop: list?.top ?? null,
    items: list?.count ?? 0,
    biggest: `${size(big)}px "${name(big)}"`,
    fonts: tally(texts.map(size)).map(([s, n]) => `${s}×${n}`),
    families: tally(texts.map((el) => getComputedStyle(el).fontFamily.split(",")[0].replace(/"/g, ""))).map(([f]) => f),
    heights: tally(single.map((el) => Math.round(box(el).height))).map(([h, n]) => `${h}×${n}`),
    radii: radii.map(([r, n]) => `${r}×${n}`),
    loose: tally(loose.map((el) => `${name(el)} (${Math.round(box(el).height)}px)`)).map(([n]) => n),
    small: tally(small.map((el) => `${name(el) || el.tagName.toLowerCase()} (${reach(el).map(Math.round).join("×")})`)).map(([n]) => n),
    off: tally(off.map(([el, d]) => `${name(el)} (${Math.abs(d).toFixed(0)}px ${d < 0 ? "high" : "low"})`)).map(([n]) => n),
    twice: tally(controls.filter((el) => !list || !el.closest("li, [role=listitem], article, tr")).map(name).filter((n) => n.length > 2)).filter(([, n]) => n > 1).map(([t, n]) => `${t} ×${n}`),
    cut: cut.slice(0, 5).map(name),
    sideways: document.documentElement.scrollWidth > vw + 1,
  };
}

const chromium = playwright();
mkdirSync(opt.out, { recursive: true });
const browser = await chromium.launch();
const some = (list, n = 6) => (list.length ? list.slice(0, n).join(", ") + (list.length > n ? `, +${list.length - n}` : "") : "none");
let failed = false;

async function screen(view, scheme, path) {
  const context = await browser.newContext({ ...VIEWS[view], colorScheme: scheme, serviceWorkers: "block" });
  if (opt.store) await context.addInitScript((s) => Object.entries(JSON.parse(s)).forEach(([k, v]) => localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v))), opt.store);
  if (!opt["allow-writes"])
    await context.route(/^https?:/, (r) => (["GET", "HEAD", "OPTIONS"].includes(r.request().method()) || /\/realtime\b/.test(r.request().url()) ? r.continue() : r.abort()));
  const page = await context.newPage(),
    errors = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 140)));
  const file = join(opt.out, `${(path.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "root")}-${view}-${scheme}.png`);
  try {
    await page.goto(base + path, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(Number(opt.wait));
    await page.screenshot({ path: file });
    const m = await page.evaluate(measure, view === "phone");
    return { view, scheme, path, file, errors, ...m };
  } catch (e) {
    failed = true;
    return { view, scheme, path, file, failed: String(e).split("\n")[0] };
  } finally {
    await context.close();
  }
}

for (const path of paths.length ? paths : ["/"]) {
  // Four small pages at a time is what a laptop, or a small server, takes without the timings drifting
  const shots = await Promise.all(Object.keys(VIEWS).flatMap((v) => opt.schemes.split(",").map((s) => screen(v, s, path))));
  console.log(`\n## ${path || "(page)"}`);
  for (const [i, s] of shots.entries()) {
    console.log(`\n${s.view}, ${s.scheme}: ${resolve(s.file)}`);
    if (s.failed) {
      console.log(`  FAILED     ${s.failed}`);
      continue;
    }
    if (s.errors.length) console.log(`  errors     ${some(s.errors, 3)}`);
    if (shots.slice(0, i).some((o) => o.view === s.view && !o.failed)) continue; // the other scheme: same layout
    console.log(`  content    starts at ${s.contentTop ?? "?"}px, ${s.items} whole items on the first screen`);
    console.log(`  biggest    ${s.biggest}`);
    console.log(`  text       ${some(s.fonts, 9)}   (${s.families.join(", ")})`);
    console.log(`  controls   ${some(s.heights, 9)}`);
    console.log(`  radii      ${some(s.radii, 9)}`);
    if (s.loose.length) console.log(`  loose      small text in a tall control: ${some(s.loose)}`);
    if (s.small.length) console.log(`  small      under 40px for a finger: ${some(s.small)}`);
    if (s.off.length) console.log(`  off centre label not in the middle of its control: ${some(s.off)}`);
    if (s.twice.length) console.log(`  twice      ${some(s.twice)}`);
    if (s.cut.length) console.log(`  cut off    ${some(s.cut)}`);
    if (s.sideways) console.log("  sideways   the page scrolls horizontally");
  }
}
await browser.close();
process.exit(failed ? 1 : 0);
