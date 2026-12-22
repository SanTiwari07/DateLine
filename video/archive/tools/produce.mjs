// Records the Dateline sample workspace with effects and mixes in the narration.
// Usage: PW_DIR=<dir with node_modules/playwright-core> node produce.mjs <workdir> [final.mp4]
// Needs: Chrome, ffmpeg, narration WAVs from make-voice.ps1 in video/archive/out/voice.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mux } from './mux.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(path.join(process.env.PW_DIR ?? process.cwd(), 'x.js'))('playwright-core');
const work = path.resolve(process.argv[2] ?? 'work');
const finalOut = path.resolve(process.argv[3] ?? path.join(here, '..', 'out', 'dateline-demo.mp4'));
const voiceDir = path.join(here, '..', 'out', 'voice');
const narration = JSON.parse(fs.readFileSync(path.join(here, '..', 'narration.json'), 'utf8'));
const URL = process.env.DATELINE_URL ?? 'http://localhost:3000/';
fs.rmSync(work, { recursive: true, force: true });
fs.mkdirSync(path.join(work, 'frames'), { recursive: true });

const dur = {};
for (const n of narration) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(voiceDir, `${n.id}.wav`)], { encoding: 'utf8' });
  dur[n.id] = parseFloat(r.stdout);
}
const PAD = 0.7;
const expected = narration.reduce((a, n) => a + dur[n.id] + PAD, 0);

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--hide-scrollbars'] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.2, acceptDownloads: true, colorScheme: 'light' });
await ctx.addInitScript(() => { try { localStorage.setItem('dateline.welcome.dismissed', '1'); } catch { /* ignore */ } });
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
const frames = [];
cdp.on('Page.screencastFrame', (f) => {
  const file = path.join(work, 'frames', `f${String(frames.length).padStart(6, '0')}.jpg`);
  fs.writeFileSync(file, Buffer.from(f.data, 'base64'));
  frames.push({ file, t: f.metadata.timestamp });
  cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
});

await page.goto(URL);
await page.getByRole('heading', { name: /Can we send the Orion/ }).waitFor();
await page.addScriptTag({ path: path.join(here, 'fx.js') });
await page.evaluate(() => { window.scrollTo(0, 0); window.FX.fade(false); });
await page.evaluate(() => window.FX.card('<div></div>'));
await page.waitForTimeout(500);
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 2 });
await page.waitForTimeout(400);

const T0 = Date.now() / 1000;
const marks = [];
const caps = [];
const nowRel = () => Date.now() / 1000 - T0;
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
const fx = (fn, ...a) => page.evaluate(([f, args]) => window.FX[f](...args), [fn, a]);
let doneDur = 0;
setInterval(() => { void page.evaluate((p) => window.FX?.progress(p), Math.min(1, nowRel() / (expected + 1))).catch(() => {}); }, 400);

function sentences(t) { return t.match(/[^.!?:]+[.!?:]?/g).map((s) => s.trim()).filter(Boolean); }

async function scene(id, run) {
  const n = narration.find((x) => x.id === id);
  const D = dur[id];
  const start = nowRel();
  marks.push({ id, start: start + 0.3, dur: D });
  // captions follow the narration, split by sentence, weighted by length
  const parts = sentences(n.text);
  const total = parts.reduce((a, p) => a + p.length, 0);
  let acc = 0;
  parts.forEach((p) => {
    const s = 0.3 + (acc / total) * D;
    acc += p.length;
    const e = 0.3 + (acc / total) * D;
    caps.push({ s: start + s, e: start + e - 0.05, text: p });
    setTimeout(() => { void fx('caption', p).catch(() => {}); }, s * 1000);
  });
  setTimeout(() => { void fx('caption', '').catch(() => {}); }, (0.3 + D + 0.2) * 1000);
  await run();
  const el = nowRel() - start;
  const want = D + 0.3 + PAD;
  if (el < want) await sleep(want - el);
  else console.log(`  ! ${id} actions ran ${(el - want).toFixed(1)}s past narration`);
  console.log(`${id}: narration ${D.toFixed(1)}s, scene ${(nowRel() - start).toFixed(1)}s`);
  doneDur += dur[id];
}

// ---------- helpers ----------
const nav = (name) => page.getByRole('navigation', { name: 'Primary' }).getByRole('button', { name });
async function box(loc) { await loc.scrollIntoViewIfNeeded(); const b = await loc.boundingBox(); if (!b) throw new Error('no box'); return { x: b.x, y: b.y, w: b.width, h: b.height }; }
async function go(loc, { click = true } = {}) {
  const b = await box(loc);
  await page.evaluate(([x, y]) => window.FX.cursorTo(x, y), [b.x + b.w / 2, b.y + b.h / 2]);
  await page.evaluate(([x, y]) => window.FX.ripple(x, y), [b.x + b.w / 2, b.y + b.h / 2]);
  if (click) await loc.click();
}
const spot = async (loc, pad = 14) => { const b = await box(loc); await page.evaluate(([r, p]) => window.FX.spot(r, p), [b, pad]); return b; };
const unspot = () => page.evaluate(() => window.FX.clear());
const call = async (id, text, x, y, tone = '') => page.evaluate(([i, t, a, b, o]) => window.FX.callout(i, t, a, b, o), [id, text, x, y, tone]);
const scrollTop = (y) => page.evaluate((v) => window.scrollTo({ top: v, behavior: 'smooth' }), y);
const scrollToEl = (sel, off = 110) => page.evaluate(([s, o]) => { const el = document.querySelector(s); window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - o, behavior: 'smooth' }); }, [sel, off]);
const transition = async () => { await fx('fade', true); await sleep(0.4); };
const clearAll = async () => { await fx('clear'); };
const typeInto = async (loc, text, delay = 28) => {
  await loc.click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace');
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) { await loc.pressSequentially(lines[i], { delay }); if (i < lines.length - 1) await page.keyboard.press('Enter'); }
};

const introHtml = `
  <div class="fxlogo"><svg width="78" height="78" viewBox="0 0 26 26"><path d="M3 8h14M3 13h20M9 18h14" stroke="#fff" stroke-width="2.6" stroke-linecap="round" fill="none"/><circle cx="19" cy="8" r="2.6" fill="#fff"/></svg></div>
  <div class="fxbig fxrise" style="animation-delay:.5s">Dateline</div>
  <div class="fxtag fxrise" style="animation-delay:.9s">Can we send the announcement today?</div>
  <div class="fxsm fxrise" style="animation-delay:1.4s">Atlassian Codegeist 2026 &nbsp;·&nbsp; Apps for Business Teams</div>`;
const hookHtml = `
  <div class="fxtag fxrise" style="font-size:58px;color:#0f1b33;font-weight:800;margin:0">Can we send the Orion announcement today?</div>
  <div class="fxhookrow">
    <div class="fxchip red" style="animation-delay:.5s"><small>Marketing promises</small><b>15 Jan</b><i>customer-facing</i></div>
    <div class="fxchip red" style="animation-delay:.9s"><small>Sales promises</small><b>15 Jan</b><i>customer-facing</i></div>
    <div class="fxneq">&ne;</div>
    <div class="fxchip blue" style="animation-delay:1.8s"><small>Operations delivers</small><b>22 Jan</b><i>baseline</i></div>
    <div class="fxchip amber" style="animation-delay:3.4s"><small>Legal sign-off</small><b>Pending</b><i>blocks sending</i></div>
  </div>
  <div class="fxsm fxrise" style="animation-delay:4.4s">Scattered across Jira issues and Confluence pages</div>`;
const outroHtml = `
  <div class="fxlogo"><svg width="78" height="78" viewBox="0 0 26 26"><path d="M3 8h14M3 13h20M9 18h14" stroke="#fff" stroke-width="2.6" stroke-linecap="round" fill="none"/><circle cx="19" cy="8" r="2.6" fill="#fff"/></svg></div>
  <div class="fxbig fxrise" style="animation-delay:.3s">Dateline</div>
  <div class="fxpillrow fxrise" style="animation-delay:.9s"><span>Find the disagreement</span><span>Preview the fix</span><span>Verify the result</span></div>
  <div class="fxurl fxrise" style="animation-delay:1.5s">github.com/Shambhavi500/Dateline</div>
  <div class="fxsm fxrise" style="animation-delay:2.2s">Built by Sanskar Tiwari and Shambhavi Patil</div>
  <div class="fxsm fxrise" style="animation-delay:2.6s;font-size:22px;margin-top:14px">Sample workspace shown &nbsp;·&nbsp; Synthetic voiceover &nbsp;·&nbsp; Rule-based detection, tuned for English phrasing</div>`;

// ---------- scenes ----------
await scene('intro', async () => { await fx('card', introHtml); await sleep(2); });

await scene('s1', async () => { await transition(); await fx('card', hookHtml); await fx('fade', false); await sleep(5.5); });

await scene('s2', async () => {
  await fx('hideCard'); await sleep(0.8);
  const hero = await spot(page.locator('.hero'), 10);
  await call('hold', 'Hold: 2 promises differ, Legal pending', hero.x + hero.w - 520, hero.y + hero.h + 24, 'red');
  await sleep(6.5);
  await clearAll();
  await spot(page.locator('.grid.c4').first(), 10);
  await sleep(1);
});

await scene('s3', async () => {
  await clearAll();
  await scrollToEl('#cmp-h', 100); await sleep(1.3);
  const strip = await spot(page.locator('.cmp.strip'), 12);
  await call('d1', '7 days before baseline', strip.x + strip.w * 0.36, strip.y - 62, 'red');
  await sleep(4.2);
  await clearAll();
  await scrollToEl('#chk-h', 100); await sleep(1.3);
  const chk = await spot(page.locator('section:has(#chk-h)'), 8);
  await call('c1', 'Clear, blocking or waiting', chk.x + chk.w - 360, chk.y + 30, 'amber');
  await sleep(2);
});

await scene('s4', async () => {
  await clearAll(); await scrollTop(0); await sleep(0.8);
  await go(page.getByRole('button', { name: /Review date conflict/ }));
  await sleep(1.2);
  await spot(page.locator('.cmp').first(), 10);
  await sleep(3.2);
  await clearAll();
  await go(page.getByRole('button', { name: /Why flagged/ }));
  await sleep(0.8);
  const why = await spot(page.locator('[aria-label="Why flagged"]'), 12);
  await call('w1', 'Ignored on purpose, with reasons', why.x + why.w - 420, why.y - 66, 'green');
  await sleep(2.5);
});

await scene('s5', async () => {
  await clearAll();
  await go(nav(/^Timeline/));
  await sleep(1.4);
  await spot(page.locator('.axis'), 16);
  const g = await page.evaluate(() => window.FX.rectOf('.axis .pt.ghost', 0));
  if (g) await call('g1', 'Hollow = deliberately ignored', g.x - 40, g.y - 70, 'amber');
  await sleep(4.8);
});

await scene('s6', async () => {
  await clearAll();
  await go(nav(/^What-if lab/));
  await sleep(0.4);
  await spot(page.locator('.cand').first().locator('..'), 10);
  await sleep(5.2);
  await clearAll();
  const best = await spot(page.locator('.cand.best'), 10);
  await call('b1', '2 of 2 promises would agree', best.x + 150, best.y - 64, 'green');
  await sleep(3.1);
  await clearAll();
  const legal = await spot(page.locator('.cand.best .chip.dim').first(), 8);
  await call('b2', 'A date cannot approve anything', legal.x + 260, legal.y - 6, 'amber');
  await sleep(3.4);
  await clearAll();
  await spot(page.locator('.banner.info').first(), 10);
  await sleep(2);
});

await scene('s7', async () => {
  await clearAll();
  await go(page.locator('.cand.best').getByRole('button', { name: /Open preview/ }));
  await sleep(1);
  await go(page.getByRole('button', { name: /Draft follow-up/ }));
  await sleep(0.8);
  await spot(page.locator('.draft'), 10);
  await sleep(2.8);
  await clearAll();
  await go(page.getByRole('button', { name: 'Simulate task' }));
  await sleep(1);
  await spot(page.locator('.drawer'), 4);
  await sleep(2.4);
  await clearAll();
  await go(page.getByRole('button', { name: 'Done' }));
});

await scene('s8', async () => {
  await clearAll();
  await go(nav(/^Settings/));
  await sleep(0.8);
  await go(page.getByRole('row', { name: /Operations/ }).getByRole('button', { name: 'Edit text' }));
  await sleep(0.4);
  await typeInto(page.locator('#ed'), 'Orion Plus will be available in India on 15 January 2027.\nConfirmed general availability date.', 20);
  await sleep(0.5);
  await go(page.getByRole('button', { name: 'Save and check again' }));
  await sleep(1.3);
  await go(nav(/^Findings/));
  await sleep(0.8);
  const row = await spot(page.getByRole('row', { name: /Customer launch dates disagree/ }), 6);
  await call('v1', 'Verified by recheck', row.x + row.w - 420, row.y - 66, 'green');
  await sleep(2);
});

await scene('s9', async () => {
  await clearAll();
  await go(nav(/^Settings/));
  await sleep(0.3);
  await go(page.getByRole('row', { name: /Legal/ }).getByRole('button', { name: 'Edit text' }));
  await typeInto(page.locator('#ed'), 'Legal sign-off is required before the India announcement.\nDecision approved.', 16);
  await sleep(0.2);
  await go(page.getByRole('button', { name: 'Save and check again' }));
  await sleep(0.7);
  await go(nav(/^Overview/));
  await sleep(0.5);
  const hero = await spot(page.locator('.hero'), 10);
  await call('o1', 'All configured checks passed', hero.x + 40, hero.y + hero.h + 22, 'green');
  await call('o2', 'Not a launch approval', hero.x + 560, hero.y + hero.h + 22, 'amber');
  await sleep(2.6);
});

await scene('s10', async () => {
  await clearAll();
  await go(nav(/^Activity/));
  await sleep(0.8);
  await spot(page.locator('.feed').first(), 12);
  await sleep(3.4);
  await clearAll();
  await go(nav(/^Report/));
  await sleep(0.8);
  await go(page.getByRole('button', { name: /Download \.md/ }));
  await sleep(0.4);
  await spot(page.locator('.paper'), 8);
  await sleep(2);
});

await scene('s11', async () => {
  await clearAll();
  await page.keyboard.press('Control+k');
  await sleep(0.6);
  await page.keyboard.type('atlas', { delay: 170 });
  await sleep(0.9);
  await page.keyboard.press('Enter');
  await sleep(1);
  await go(nav(/^Overview/));
  await sleep(0.8);
  const hero = await spot(page.locator('.hero'), 10);
  await call('a1', 'Atlas: a different scenario, same engine', hero.x + 40, hero.y + hero.h + 22, 'green');
  await sleep(2.5);
});

await scene('outro', async () => {
  await clearAll(); await transition();
  await fx('card', outroHtml); await fx('fade', false);
  await sleep(6.5);
});
await sleep(1.2);
await fx('caption', '');
await sleep(0.8);

await cdp.send('Page.stopScreencast');
await sleep(0.5);
const totalRel = nowRel();
await browser.close();
fs.writeFileSync(path.join(work, 'marks.json'), JSON.stringify({ T0, first: frames[0].t, marks, caps, frames: frames.length }, null, 1));
console.log(`recorded ${frames.length} frames over ${totalRel.toFixed(1)}s`);

// ---------- video from frames ----------
const first = frames[0].t;
const list = frames.map((f, i) => `file '${f.file.replace(/\\/g, '/')}'\nduration ${Math.max(0.001, (frames[i + 1]?.t ?? f.t + 1) - f.t).toFixed(4)}`).join('\n');
fs.writeFileSync(path.join(work, 'frames.txt'), list + `\nfile '${frames.at(-1).file.replace(/\\/g, '/')}'\n`);
const silent = path.join(work, 'silent.mp4');
const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(work, 'frames.txt'), '-vf', 'fps=30,scale=1920:1080:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-movflags', '+faststart', silent], { stdio: 'inherit' });
if (r.status !== 0) throw new Error('ffmpeg video failed');
const vdur = parseFloat(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', silent], { encoding: 'utf8' }).stdout);
mux({ work, finalOut, voiceDir, vdur });
