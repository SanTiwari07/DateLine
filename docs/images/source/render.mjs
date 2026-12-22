// Renders the README banner and the Devpost thumbnail. Usage: PW_DIR=<dir with playwright-core and @fontsource-variable/inter> node render.mjs
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const PW = process.env.PW_DIR; const { chromium } = createRequire(path.join(PW, 'x.js'))(fs.existsSync(path.join(PW, 'pc')) ? path.join(PW, 'pc') : 'playwright-core');
const here = path.dirname(fileURLToPath(import.meta.url));
const font = fs.readFileSync(path.join(PW, 'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2')).toString('base64');
const b = await chromium.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--disable-lcd-text'] });
for (const [name, width, height, scale] of [['banner', 1280, 420, 2], ['devpost-thumbnail', 1500, 1000, 1]]) {
  const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  await p.goto(pathToFileURL(path.join(here, `${name}.html`)).href);
  await p.addStyleTag({ content: `@font-face{font-family:Inter;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:100 900}` });
  await p.evaluate(() => document.fonts.load('800 40px Inter')); await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(here, '..', `${name}.png`) });
}
await b.close();
