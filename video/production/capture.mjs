// Captures real UI states of the running Dateline app at 3x, one frame at a time.
// Animations are stepped by hand at 30 fps, so nothing is dropped. Camera and cursor are added later by compose.py.
// Usage: PW_DIR=<dir with playwright-core and @fontsource-variable/inter> node capture.mjs <outdir>
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const PW = process.env.PW_DIR;
const req = createRequire(path.join(PW, 'x.js'));
const { chromium } = req(fs.existsSync(path.join(PW, 'pc')) ? path.join(PW, 'pc') : 'playwright-core');
const out = path.resolve(process.argv[2]);
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const URL = process.env.DATELINE_URL ?? 'http://localhost:3000/';
const inter = fs.readFileSync(path.join(PW, 'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2')).toString('base64');

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--hide-scrollbars', '--font-render-hinting=none'] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 3, colorScheme: 'light' });
await ctx.addInitScript(() => { try { localStorage.setItem('dateline.welcome.dismissed', '1'); } catch { /* ignore */ } });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
const db = { states: {}, seqs: {}, rects: {} };
let n = 0;

const settle = () => page.evaluate(async () => { for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(() => r())); });
const finish = () => page.evaluate(() => document.getAnimations().forEach((a) => { try { a.finish(); } catch { /* infinite */ } }));
const step = (dt) => page.evaluate((d) => {
  const w = (window.__an ??= new WeakMap());
  let live = 0;
  for (const a of document.getAnimations()) {
    const end = a.effect?.getComputedTiming().endTime ?? 0;
    if (!Number.isFinite(end)) continue;
    if (!w.has(a)) { a.pause(); w.set(a, 0); } else w.set(a, w.get(a) + d);
    const t = w.get(a);
    if (t >= end) a.finish(); else { a.currentTime = t; live++; }
  }
  return live;
}, dt);
async function shoot() {
  const file = `u${String(++n).padStart(4, '0')}.jpg`;
  await page.screenshot({ path: path.join(out, file), type: 'jpeg', quality: 96, scale: 'device', caret: 'initial', animations: 'allow' });
  return file;
}
async function rects(name, map) {
  const o = {};
  for (const [k, loc] of Object.entries(map)) {
    const b = await loc.first().boundingBox();
    if (!b) throw new Error(`no box for ${name}.${k}`);
    o[k] = [b.x, b.y, b.width, b.height].map((v) => Math.round(v * 10) / 10);
  }
  db.rects[name] = { ...(db.rects[name] ?? {}), ...o };
}
async function state(name, map) { await settle(); await finish(); await settle(); db.states[name] = await shoot(); if (map) await rects(name, map); }
/** Runs an action, then records its UI animation frame by frame. */
async function seq(name, act, max = 16) {
  const files = [];
  await act();
  await page.evaluate(() => new Promise((r) => setTimeout(r, 30)));
  await step(0);
  for (let i = 0; i < max; i++) { const live = await step(1000 / 30); files.push(await shoot()); if (!live && i > 1) break; }
  await finish();
  db.seqs[name] = files;
}
async function scrollSeq(name, to, frames = 34) {
  const from = await page.evaluate(() => window.scrollY);
  const files = [];
  for (let i = 1; i <= frames; i++) {
    const x = i / frames;
    const e = x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
    await page.evaluate((y) => window.scrollTo(0, y), from + (to - from) * e);
    files.push(await shoot());
  }
  db.seqs[name] = files;
}
const hover = async (loc) => { const b = await loc.boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await settle(); await finish(); };
const away = async () => { await page.mouse.move(1590, 895); await settle(); await finish(); };
const nav = (name) => page.getByRole('navigation', { name: 'Primary' }).getByRole('button', { name });
const btn = (name) => page.getByRole('button', { name });
const mask = async (css) => page.evaluate((c) => { let s = document.getElementById('__mask'); if (!s) { s = document.createElement('style'); s.id = '__mask'; document.head.appendChild(s); } s.textContent = c; }, css);

await page.goto(URL, { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
await page.addStyleTag({ content: `@font-face{font-family:Inter;src:url(data:font/woff2;base64,${inter}) format('woff2');font-weight:100 900;font-display:block}` });
await page.getByRole('heading', { name: /Can we send the Orion/ }).waitFor();
await page.evaluate(() => document.fonts.load('700 16px Inter').then(() => document.fonts.ready));

// ---------- A: the records, one at a time ----------
await nav(/^Sources/).click(); await away();
for (const [k, t] of [['mkt', 'campaign brief'], ['sales', 'Sales playbook'], ['ops', 'delivery record'], ['legal', 'Legal sign-off: India']]) {
  const card = page.locator('article.card', { hasText: t });
  await card.evaluate((el) => { document.querySelectorAll('[data-k]').forEach((e) => e.removeAttribute('data-k')); el.setAttribute('data-k', '1'); });
  await mask('body *{visibility:hidden!important} [data-k],[data-k] *{visibility:visible!important} [data-k]{border-color:transparent!important;box-shadow:none!important}');
  await state(`rec_${k}`, { card, text: card.locator('.excerpt'), title: card.locator('h3') });
}
await mask('');
await state('sources');

// ---------- B: overview ----------
await nav(/^Overview/).click(); await away();
await mask('body *{visibility:hidden!important} .hero h1{visibility:visible!important}');
await state('h1only', { h1: page.locator('.hero h1') });
await mask('');
const review = btn(/Review date conflict/);
await state('overview', { hero: page.locator('.hero'), h1: page.locator('.hero h1'), verdict: page.locator('.hero .verdict'), strip: page.locator('.strip-sample'), foot: page.locator('.side .foot'), review });
await hover(review); await state('overview_h');

// ---------- C: evidence ----------
await seq('open_conflict', () => review.click(), 8); await away();
const why = btn(/Why flagged/);
await state('conflict', { cards: page.locator('.cmp'), h1: page.locator('main h1'), why });
await nav(/^Timeline/).click(); await away();
await state('timeline', { axis: page.locator('.axis'), h1: page.locator('main h1') });
await page.goto(URL + '#/overview'); await settle(); await review.click();
await hover(why); await why.click(); await away();
await state('why', { panel: page.locator('[aria-label="Why flagged"]'), last: page.locator('[aria-label="Why flagged"] ul').last(), h1: page.locator('main h1') });

// ---------- D: what-if lab ----------
await nav(/^What-if lab/).click(); await away(); await page.waitForTimeout(500);
const best = page.locator('.cand.best');
const open = best.getByRole('button', { name: /Open preview/ });
await state('lab', { h1: page.locator('main h1'), banner: page.locator('.banner.info'), best, legal: best.locator('.chip.dim'), open, cands: best.locator('..') });
await hover(open); await state('lab_h');
await seq('open_preview', () => open.click(), 10); await away(); await page.waitForTimeout(300);
const create = btn(/Create follow-up/);
await state('impact', { map: page.locator('svg.map'), banner: page.locator('main .banner, main [class*=strip]').first(), create, h1: page.locator('main h1') });
await hover(create); await state('impact_h');

// ---------- E: follow-up ----------
await seq('open_sheet', async () => { await create.click(); await page.locator('.draft').waitFor(); }, 14); await away();
const sim = btn('Simulate task');
await state('sheet', { drawer: page.locator('.drawer'), draft: page.locator('.draft'), sim });
await hover(sim); await state('sheet_h');
await sim.dblclick(); await page.evaluate(() => getSelection().removeAllRanges()); await away(); await page.waitForTimeout(200);
const done = btn('Done');
await state('receipt', { drawer: page.locator('.drawer'), done, key: page.locator('.drawer p strong').first() });
await hover(done); await state('receipt_h');
await done.click(); await away(); await page.waitForTimeout(200);
await state('linked', { note: page.getByText(/Follow-up SAMPLE-1/), h1: page.locator('main h1') });

// ---------- F: correct the sources, recheck ----------
async function edit(prefix, row, find, typed) {
  await nav(/^Settings/).click(); await away();
  const e = page.getByRole('row', { name: row }).getByRole('button', { name: 'Edit text' });
  await state(`${prefix}_table`, { table: page.locator('table.tbl'), edit: e, h1: page.locator('main h1') });
  await hover(e); await state(`${prefix}_table_h`);
  await e.click(); await away();
  const ed = page.locator('#ed');
  const save = btn('Save and check again');
  await page.evaluate(() => window.scrollTo(0, 0));
  await state(`${prefix}_open0`);
  const need = await page.evaluate(() => Math.max(0, document.documentElement.scrollHeight - innerHeight));
  if (need > 0) await scrollSeq(`${prefix}_scroll`, need, 20);
  await state(`${prefix}_open`, { ed, save, panel: page.locator('.panel') });
  await ed.evaluate((el, f) => { el.focus(); const i = el.value.indexOf(f); el.setSelectionRange(i, i + f.length); }, find);
  await state(`${prefix}_sel`);
  const files = [];
  for (const ch of typed) { await page.keyboard.type(ch); await settle(); files.push(await shoot()); }
  db.seqs[`${prefix}_type`] = files;
  await hover(save); await state(`${prefix}_save_h`);
  await save.click(); await away(); await page.waitForTimeout(400);
  await state(`${prefix}_saved`);
}
await edit('ops', /Operations/, '22', '15');
await nav(/^Findings/).click(); await away();
const row = page.getByRole('row', { name: /Customer launch dates disagree/ });
await state('findings_v', { row, pill: row.locator('.pill, [class*=pill]').first(), table: page.locator('table.tbl'), h1: page.locator('main h1') });
await edit('legal', /Legal/, 'pending', 'approved');
await nav(/^Overview/).click(); await away();
await state('passed', { hero: page.locator('.hero'), h1: page.locator('.hero h1'), verdict: page.locator('.hero .verdict'), tiles: page.locator('.grid.c4').first() });

// ---------- G: Atlas ----------
await page.keyboard.press('Control+k'); await page.waitForTimeout(80);
await state('pal', { palette: page.locator('.palette') });
{ const files = []; for (const ch of 'atlas') { await page.keyboard.type(ch); await settle(); files.push(await shoot()); } db.seqs.pal_type = files; }
await rects('pal', { palette: page.locator('.palette') });
await page.keyboard.press('Enter'); await page.waitForTimeout(400);
await nav(/^Overview/).click(); await away(); await page.evaluate(() => window.scrollTo(0, 0));
await state('atlas', { hero: page.locator('.hero'), h1: page.locator('.hero h1') });
await nav(/^Findings/).click(); await away();
await state('atlas_findings', { table: page.locator('table.tbl') });
const titles = await page.locator('table.tbl button.ttl').allTextContents();
console.log('atlas findings:', titles);
for (let i = 0; i < titles.length; i++) {
  await nav(/^Findings/).click(); await page.locator('table.tbl button.ttl').nth(i).click(); await away();
  await state(`atlas_f${i}`, { h1: page.locator('main h1'), cards: page.locator('.cmpgrp') });
}
fs.writeFileSync(path.join(out, 'capture.json'), JSON.stringify(db, null, 1));
console.log(`${n} frames, console errors: ${errors.length}`, errors.slice(0, 3));
await browser.close();
