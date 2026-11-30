// Zrzuty do przeglądu wizualnego:
//   z tego folderu: npm run shots   z katalogu portfolio: npm run shots:zlotogrod   → zrzuty/
const path = require('path');
const { test, expect } = require('@playwright/test');
const { scrollThrough, freezeTime, fillTicket } = require('./helpers');

const out = (info, name) => path.join(__dirname, '..', 'zrzuty', `${info.project.name}-${name}.png`);

test.describe('zrzuty @shots', () => {
  test.beforeEach(async ({ page }) => {
    await freezeTime(page);
  });

  test('hero po sekwencji @shots', async ({ page }, info) => {
    await page.goto('./');
    await page.waitForLoadState('networkidle');
    await page.clock.runFor(4000);
    await page.waitForTimeout(3500);
    await page.screenshot({ path: out(info, '01-hero') });
  });

  test('hero w trakcie rysowania herbu @shots', async ({ page }, info) => {
    await page.goto('./');
    await page.waitForTimeout(900);
    await page.screenshot({ path: out(info, '01b-hero-w-trakcie') });
  });

  test('cała strona @shots', async ({ page }, info) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    await page.waitForLoadState('networkidle');
    await scrollThrough(page);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.screenshot({ path: out(info, '02-cala-strona'), fullPage: true });
  });

  test('sekcje w kadrze @shots', async ({ page }, info) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    await page.waitForLoadState('networkidle');
    for (const [id, name] of [['#mecze', '03-mecze'], ['#stroje', '04-stroje'], ['#druzyna', '05-druzyna'], ['#klub', '06-klub'], ['#bilety', '07-bilety'], ['#kontakt', '08-stopka']]) {
      await page.locator(id).evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
      await page.waitForTimeout(300);
      await page.screenshot({ path: out(info, name) });
    }
  });

  test('stroje: wyjazdowy i trzeci @shots', async ({ page }, info) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./#stroje');
    await page.getByText('Wyjazdowy', { exact: true }).click();
    await page.locator('#stroje').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
    await page.screenshot({ path: out(info, '09-stroj-wyjazdowy') });
    await page.getByText('Trzeci', { exact: true }).click();
    await page.screenshot({ path: out(info, '10-stroj-trzeci') });
  });

  test('bilety: błąd i karta biletu @shots', async ({ page }, info) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./#bilety');
    await page.getByRole('button', { name: 'Zarezerwuj bilety' }).click();
    await page.locator('#bilety').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
    await page.screenshot({ path: out(info, '11-bilety-blad') });
    await fillTicket(page);
    await page.getByRole('button', { name: 'Zarezerwuj bilety' }).click();
    await expect(page.locator('#ticket-card')).toBeVisible();
    await page.locator('#ticket-card').screenshot({ path: out(info, '12-karta-biletu') });
  });

  test('menu telefonu @shots', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'tylko telefon');
    await page.goto('./');
    await page.locator('[data-nav-toggle]').click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: out(info, '13-menu') });
  });

  test('320 px @shots', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'tylko telefon');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('./');
    await page.screenshot({ path: out(info, '14-320px') });
  });
});
