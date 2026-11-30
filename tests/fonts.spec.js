// @ts-check
// Kroje pisma z własnego serwera: bez Google Fonts, podzbiory z polskimi znakami, licencje OFL obok plików.
const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');
const { freezeTime, fillTicket } = require('./helpers');

const ROOT = path.join(__dirname, '..');
const FONTS_DIR = path.join(ROOT, 'fonts');
const FILES = ['bodoni-moda-italic-pl.woff2', 'bodoni-moda-pl.woff2', 'instrument-sans-pl.woff2'];

/** Zakresy unicode-range z @font-face w style.css, np. „U+20-7E” → [0x20, 0x7e]. */
function cssRanges() {
  const css = fs.readFileSync(path.join(ROOT, 'css', 'style.css'), 'utf-8');
  const all = [...css.matchAll(/unicode-range:\s*([^;]+);/g)].map((m) => m[1].trim());
  expect(all.length).toBe(3);
  expect(new Set(all).size).toBe(1); // jeden zestaw znaków dla wszystkich plików
  return all[0].split(',').map((part) => {
    const [a, b] = part.trim().replace(/^U\+/i, '').split('-');
    return [parseInt(a, 16), parseInt(b || a, 16)];
  });
}

test.describe('kroje pisma z własnego serwera', () => {
  test('strona nie łączy się z Google Fonts i wczytuje lokalne pliki woff2', async ({ page }) => {
    const google = [];
    const local = [];
    page.on('request', (r) => { if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) google.push(r.url()); });
    page.on('response', (r) => { if (/\/fonts\/[^/]+\.woff2$/.test(r.url())) local.push(`${r.status()} ${path.basename(r.url())}`); });
    await page.goto('./');
    await page.waitForLoadState('networkidle');
    expect(google).toEqual([]);
    expect([...new Set(local)].sort()).toEqual(FILES.map((f) => `200 ${f}`));
  });

  test('Bodoni Moda (prosta i kursywa) oraz Instrument Sans są wczytane z polskimi literami', async ({ page }) => {
    await page.goto('./');
    const res = await page.evaluate(async () => {
      await document.fonts.load('500 40px "Bodoni Moda"', 'Żółć');
      await document.fonts.load('italic 500 40px "Bodoni Moda"', 'Żółć');
      await document.fonts.load('400 16px "Instrument Sans"', 'Żółć');
      return {
        loaded: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family.replace(/"/g, '')} ${f.style}`),
        bodoni: document.fonts.check('500 40px "Bodoni Moda"', 'Zażółć gęślą jaźń'),
        italic: document.fonts.check('italic 500 40px "Bodoni Moda"', 'Zażółć gęślą jaźń'),
        sans: document.fonts.check('400 16px "Instrument Sans"', 'Zażółć gęślą jaźń'),
      };
    });
    expect(res.loaded).toEqual(expect.arrayContaining(['Bodoni Moda normal', 'Bodoni Moda italic', 'Instrument Sans normal']));
    expect(res.bodoni && res.italic && res.sans).toBe(true);
  });

  test('fonty są zmienne: grubości 400 i 700 Bodoni Moda różnią się szerokością', async ({ page }) => {
    await page.goto('./');
    const [w400, w700] = await page.evaluate(async () => {
      await document.fonts.load('400 40px "Bodoni Moda"');
      await document.fonts.load('700 40px "Bodoni Moda"');
      const c = /** @type {CanvasRenderingContext2D} */ (document.createElement('canvas').getContext('2d'));
      return [400, 700].map((w) => { c.font = `${w} 40px "Bodoni Moda"`; return c.measureText('Złotogród').width; });
    });
    expect(Math.abs(w700 - w400)).toBeGreaterThan(5);
  });

  test('każdy znak na stronie (także w terminarzu i na bilecie) mieści się w podzbiorze fontów', async ({ page }) => {
    const ranges = cssRanges();
    await freezeTime(page);
    await page.goto('./');
    await fillTicket(page);
    await page.getByRole('button', { name: 'Zarezerwuj bilety' }).click();
    const text = await page.evaluate(() =>
      document.body.textContent + [...document.querySelectorAll('option')].map((o) => o.textContent).join(''));
    const outside = [...new Set(text)]
      .filter((ch) => !/\s/.test(ch) || ch === ' ')
      .filter((ch) => {
        const cp = /** @type {number} */ (ch.codePointAt(0));
        return !ranges.some(([a, b]) => cp >= a && cp <= b);
      });
    expect(outside).toEqual([]);
  });

  test('nagłówki i treść są wczytywane z wyprzedzeniem (preload)', async ({ page }) => {
    await page.goto('./');
    for (const file of ['bodoni-moda-pl.woff2', 'instrument-sans-pl.woff2']) {
      const preload = page.locator(`link[rel="preload"][as="font"][href$="${file}"]`);
      await expect(preload).toHaveCount(1);
      await expect(preload).toHaveAttribute('crossorigin', /.*/);
      await expect(preload).toHaveAttribute('type', 'font/woff2');
    }
  });

  test('pliki fontów ważą razem najwyżej 200 KB i mają licencje OFL', async () => {
    const files = fs.readdirSync(FONTS_DIR);
    const woff2 = files.filter((f) => f.endsWith('.woff2')).sort();
    expect(woff2).toEqual(FILES);
    const total = woff2.reduce((s, f) => s + fs.statSync(path.join(FONTS_DIR, f)).size, 0);
    expect(total).toBeLessThanOrEqual(200 * 1024);
    for (const lic of ['OFL-BodoniModa.txt', 'OFL-InstrumentSans.txt']) {
      expect(files).toContain(lic);
      expect(fs.readFileSync(path.join(FONTS_DIR, lic), 'utf-8')).toContain('SIL OPEN FONT LICENSE');
    }
  });
});
