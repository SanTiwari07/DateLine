import { chromium } from 'playwright-core';
import fs from 'node:fs';

const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 810 },
  recordVideo: { dir: out, size: { width: 1440, height: 810 } },
  colorScheme: 'light',
});
const page = await ctx.newPage();
const t0 = Date.now();
const marks = [];
const log = (m) => { marks.push(`${((Date.now() - t0) / 1000).toFixed(1)} ${m}`); console.log(marks.at(-1)); };

async function caption(text) {
  await page.evaluate((t) => {
    let el = document.getElementById('__cap');
    if (!el) {
      el = document.createElement('div');
      el.id = '__cap';
      el.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99999;padding:14px 40px;background:rgba(15,23,42,.92);color:#fff;font:600 22px system-ui,sans-serif;text-align:center;pointer-events:none';
      document.body.appendChild(el);
    }
    el.textContent = t;
  }, text);
}
async function step(name, fn) {
  try { await fn(); log('ok ' + name); } catch (e) { log('FAIL ' + name + ' :: ' + String(e.message).split('\n')[0]); await page.screenshot({ path: `${out}/fail-${name.replace(/\W+/g, '_')}.png` }); throw e; }
}
const hold = (s) => page.waitForTimeout(s * 1000);

await page.goto('http://localhost:3000/');
await page.getByRole('heading', { name: /Can we send the Orion/ }).waitFor();
const nav = (n) => page.getByRole('navigation', { name: 'Primary' }).getByRole('button', { name: n });
const scrollTo = (y) => page.evaluate((v) => window.scrollTo({ top: v, behavior: 'smooth' }), y);
await step('s1 overview', async () => {
  await caption('Can we send the Orion announcement today? Dateline answers from the real records (Sample workspace).');
  await hold(4);
  await page.getByRole('button', { name: 'Got it' }).click();
  await hold(4);
});
await step('s2 team promises + checklist', async () => {
  await scrollTo(520);
  await caption('Each team’s promise against the baseline, with the exact source words.');
  await hold(5);
  await scrollTo(1100);
  await caption('An auto-built pre-send checklist: what is clear, blocking or still waiting.');
  await hold(5);
  await scrollTo(0);
});
await step('s3 compare', async () => {
  await page.getByRole('button', { name: 'Review date conflict' }).click();
  await caption('Compare: every promise beside its source text.');
  await hold(4);
  await page.getByRole('button', { name: /Why flagged/ }).click();
  await caption('Why flagged: the rule, and what was ignored on purpose.');
  await hold(5);
});
await step('s4 timeline', async () => {
  await nav(/^Timeline/).click();
  await caption('Timeline: every launch date on one line. Hollow markers were deliberately ignored.');
  await hold(6);
});
await step('s5 lab', async () => {
  await nav(/^What-if lab/).click();
  await caption('What-if lab: if the baseline moved, who would agree? Nothing is written.');
  await hold(7);
});
await step('s6 preview + followup', async () => {
  await page.getByRole('button', { name: /Open preview/ }).first().click();
  await caption('Preview a baseline of 15 January: Marketing and Sales agree, Legal still blocks.');
  await hold(6);
  await page.getByRole('button', { name: /Draft follow-up/ }).click();
  await caption('Exactly what would be written is shown first.');
  await hold(4);
  await page.getByRole('button', { name: 'Simulate task' }).click();
  await caption('Sample mode records a simulated task (SAMPLE-n). Live: one real Jira issue.');
  await hold(5);
  await page.getByRole('button', { name: 'Done' }).click();
});
await step('s7 edit source', async () => {
  await nav(/^Settings/).click();
  await caption('Someone fixes the real record: Operations changes to 15 January.');
  await hold(3);
  await page.getByRole('row', { name: /Operations/ }).getByRole('button', { name: 'Edit text' }).click();
  const ta = page.locator('#ed');
  await ta.fill((await ta.inputValue()).replace('22 January 2027', '15 January 2027'));
  await hold(3);
  await page.getByRole('button', { name: 'Save and check again' }).click();
  await hold(2);
  await nav(/^Overview/).click();
  await caption('Dateline rechecks the sources before anything is called verified.');
  await hold(5);
});
await step('s8 legal', async () => {
  await nav(/^Settings/).click();
  await caption('Legal approves.');
  await hold(2);
  await page.getByRole('row', { name: /Legal/ }).getByRole('button', { name: 'Edit text' }).click();
  const ta = page.locator('#ed');
  await ta.fill((await ta.inputValue()).replace('Decision pending', 'Decision approved'));
  await hold(2);
  await page.getByRole('button', { name: 'Save and check again' }).click();
  await hold(2);
  await nav(/^Overview/).click();
  await caption('All configured checks passed. Not a launch approval: that stays with you.');
  await hold(6);
});
await step('s9 activity + report', async () => {
  await nav(/^Activity/).click();
  await caption('Activity: every detection, follow-up and verification, with before and after.');
  await hold(5);
  await nav(/^Report/).click();
  await caption('Report: a shareable pre-send brief. Print, copy or download.');
  await hold(6);
});
await step('s10 palette + atlas', async () => {
  await page.keyboard.press('Control+k');
  await hold(1);
  await page.keyboard.type('atlas', { delay: 120 });
  await caption('Ctrl K: jump anywhere, switch initiative or run an action.');
  await hold(3);
  await page.keyboard.press('Enter');
  await nav(/^Overview/).click();
  await caption('A different scenario through the same engine. Rule-based, tuned for English phrasing.');
  await hold(6);
});
fs.writeFileSync(`${out}/marks.txt`, marks.join('\n'));
await ctx.close();
await browser.close();
