// YouTube thumbnail: the logo and name, centred on white. Usage: PW_DIR=<dir> node render_logo_thumbnail.mjs <out.png>
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const PW = process.env.PW_DIR; const { chromium } = createRequire(path.join(PW, 'x.js'))(fs.existsSync(path.join(PW, 'pc')) ? path.join(PW, 'pc') : 'playwright-core');
const f = fs.readFileSync(path.join(PW, 'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2')).toString('base64');
const b = await chromium.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--disable-lcd-text'] }); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), 'thumbnail-logo.html')).href);
await p.addStyleTag({ content: `@font-face{font-family:Inter;src:url(data:font/woff2;base64,${f}) format('woff2');font-weight:100 900}` }); await p.evaluate(() => document.fonts.load('800 80px Inter')); await p.waitForTimeout(400);
await p.screenshot({ path: process.argv[2] }); await b.close();
