// Browser-Test mit Chrome über playwright-core: node tests/browser-check.mjs <html> <ausgabeordner>
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
const [, , file, outDir] = process.argv;
await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const url = 'file://' + path.resolve(file);
const results = [];
for (const [name, vp, scheme] of [['desktop-hell', { width: 1280, height: 900 }, 'light'], ['desktop-dunkel', { width: 1280, height: 900 }, 'dark'], ['mobil-390', { width: 390, height: 844 }, 'light'], ['mobil-390-dunkel', { width: 390, height: 844 }, 'dark']]) {
  const ctx = await browser.newContext({ viewport: vp, colorScheme: scheme, locale: 'de-CH', timezoneId: 'Europe/Zurich' });
  const page = await ctx.newPage();
  const errors = [];
  const network = [];
  page.on('console', (m) => { if (m.type() !== 'error') return; (/Failed to load resource|ERR_TUNNEL|ERR_FAILED|CORS/.test(m.text()) ? network : errors).push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await page.goto(url);
  await page.waitForTimeout(1200);
  // Einmal durch die Seite scrollen, damit alle Abschnitte eingeblendet sind
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } window.scrollTo(0, 0); });
  await page.waitForTimeout(600);
  const info = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth,
    dark: document.documentElement.classList.contains('dark'),
    h1: document.querySelector('h1')?.textContent,
    price: document.querySelector('.shimmer')?.textContent ?? null,
    mood: [...document.querySelectorAll('#marktlage .font-serif.text-2xl')].map((e) => e.textContent),
    toast: document.querySelector('[role=status]')?.textContent ?? null,
    wide: [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1 && !e.closest('.overflow-x-auto, .overflow-hidden, nav, .ticker-track')).slice(0, 5).map((e) => e.tagName + '.' + (e.className?.toString?.() ?? '').slice(0, 60)),
  }));
  await page.screenshot({ path: `${outDir}/${name}.png`, fullPage: false });
  if (name.startsWith('mobil')) await page.screenshot({ path: `${outDir}/${name}-voll.png`, fullPage: true });
  if (name === 'desktop-hell') {
    await page.screenshot({ path: `${outDir}/${name}-voll.png`, fullPage: true });
    // Tastatur: Befehlspalette, Maximieren + Esc
    await page.keyboard.press('Control+k');
    const pal = await page.locator('[aria-label="Befehlspalette"]').count();
    await page.keyboard.press('Escape');
    const maxBtn = page.locator('button[aria-label$="maximieren"]').first();
    let fs = null;
    if (await maxBtn.count()) { await maxBtn.click(); fs = await page.locator('[role=dialog]').count(); await page.keyboard.press('Escape'); fs = [fs, await page.locator('[role=dialog]').count()]; }
    await page.locator('body').click({ position: { x: 5, y: 400 } });
    await page.keyboard.press(' ');
    const paused = await page.locator('.ticker-track.paused').count();
    info.keys = { palette: pal, fullscreenOpenClose: fs, tickerPausedAfterSpace: paused };
  }
  results.push({ name, jsErrors: errors, networkMessages: network.length, ...info });
  await ctx.close();
}
// Druckansicht
const ctx = await browser.newContext({ viewport: { width: 1000, height: 900 } });
const p = await ctx.newPage();
await p.goto(url); await p.waitForTimeout(800); await p.emulateMedia({ media: 'print' });
await p.pdf({ path: `${outDir}/druck.pdf`, format: 'A4' });
await browser.close();
console.log(JSON.stringify(results, null, 1));
