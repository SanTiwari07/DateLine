// Thumbnail: one headline over a straight crop of the real evidence screen. Usage: node render_thumbnail.mjs <conflict.jpg> <out.png>
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const PW = process.env.PW_DIR; const { chromium } = createRequire(path.join(PW, 'x.js'))(fs.existsSync(path.join(PW, 'pc')) ? path.join(PW, 'pc') : 'playwright-core');
const [img, out] = process.argv.slice(2); const z = +(process.env.Z ?? 2.45), x = +(process.env.X ?? 332), y = +(process.env.Y ?? 520);
const f = fs.readFileSync(path.join(PW, 'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2')).toString('base64');
const html = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'thumbnail.html'), 'utf8').replace('IMG', pathToFileURL(path.resolve(img)).href).replace('BSpx', `${1600 * z}px`).replace('PXpx', `${-x * z}px`).replace('PYpx', `${-y * z}px`);
const tmp = path.join(path.dirname(path.resolve(out)), '_thumb.html'); fs.writeFileSync(tmp, html);
const b = await chromium.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true }); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto(pathToFileURL(tmp).href); await p.addStyleTag({ content: `@font-face{font-family:Inter;src:url(data:font/woff2;base64,${f}) format('woff2');font-weight:100 900}` }); await p.evaluate(() => document.fonts.load('800 80px Inter')); await p.waitForTimeout(400);
await p.screenshot({ path: out }); await b.close(); fs.unlinkSync(tmp);
