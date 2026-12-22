// Renders graphics.html frame by frame. Usage: node render_graphics.mjs <plan.json> <outdir> <tests.txt>
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const PW = process.env.PW_DIR; const { chromium } = createRequire(path.join(PW, 'x.js'))(fs.existsSync(path.join(PW, 'pc')) ? path.join(PW, 'pc') : 'playwright-core');
const plan = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).gfx; const out = path.resolve(process.argv[3]);
const only = process.argv[5]?.split(',');
fs.mkdirSync(out, { recursive: true });
const raw = fs.readFileSync(process.argv[4], 'utf8').split(/\r?\n/);
// Real vitest output, grouped under its file and suite the way the reporter's tree view does.
const G = 'tests/resolvers.test.ts > live resolvers against a fake site (Jira only) > ';
const lines = ['$ npx vitest run --reporter=verbose', '', 'tests/resolvers.test.ts', '  live resolvers against a fake site (Jira only)', ...raw.filter((l) => l.startsWith(' ✓ ' + G)).map((l) => '    ✓ ' + l.slice(3 + G.length))];
const sum = raw.filter((l) => /^\s+(Test Files|Tests) /.test(l)).map((l) => l.trim().replace(/^(Test Files|Tests)\s+/, (m, a) => a.padEnd(12))).join('\n');
const f64 = (p) => fs.readFileSync(path.join(PW, 'node_modules/@fontsource-variable', p)).toString('base64');
const b = await chromium.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--font-render-hinting=none'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), 'graphics.html')).href);
await p.addStyleTag({ content: `@font-face{font-family:Inter;src:url(data:font/woff2;base64,${f64('inter/files/inter-latin-wght-normal.woff2')}) format('woff2');font-weight:100 900}@font-face{font-family:'JetBrains Mono';src:url(data:font/woff2;base64,${f64('jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2')}) format('woff2');font-weight:100 800}` });
await p.evaluate(async () => { await Promise.all([document.fonts.load('700 20px Inter'), document.fonts.load('400 20px "JetBrains Mono"')]); });
await p.evaluate(([l, s]) => window.setTests(l, s), [lines, sum]);
await p.evaluate(() => { document.body.insertAdjacentHTML('beforeend', `<div id="lab" style="position:absolute;left:0;top:0;padding:4px 6px 6px 0;background:#fff;z-index:9;font-size:25px;color:#5a6781;letter-spacing:-.01em">Fictional records, from Dateline’s sample workspace</div>`); });
await p.locator('#lab').screenshot({ path: path.join(out, 'label.png') });
await p.evaluate(() => document.getElementById('lab').remove());
for (const [name, g] of Object.entries(plan)) {
  if (only && !only.includes(name)) continue;
  const N = Math.ceil((g.t1 - g.t0 + 0.6) * 30); let prev = '';
  for (let i = 0; i < N; i++) {
    await p.evaluate(([n, t, w]) => window.render(n, t, w), [name, i / 30, g.w]);
    fs.writeFileSync(path.join(out, `${name}_${String(i).padStart(4, '0')}.png`), await p.screenshot());
  }
  console.log(name, N);
}
await b.close();
