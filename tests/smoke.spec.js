// @ts-check
const { test, expect } = require('@playwright/test');
const { collectConsoleErrors, hasHorizontalOverflow } = require('./helpers');

test.describe('strona się ładuje', () => {
  test('tytuł, pasek demo, brak błędów i poziomego przewijania', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await page.goto('./');
    await expect(page).toHaveTitle(/KKS Złotogród/);
    const bar = page.locator('[data-demo-bar]');
    await expect(bar).toBeVisible();
    await expect(bar).toHaveText('Projekt pokazowy. Klub fikcyjny, dane przykładowe.');
    await page.waitForLoadState('networkidle');
    expect(errors).toEqual([]);
    expect(await hasHorizontalOverflow(page)).toBe(false);
    for (const note of await page.locator('[data-no-js]').all()) await expect(note).toBeHidden();
  });

  test('nagłówek strony to hasło klubu', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('Biel zobowiązuje.');
  });

  test('pasek demo zostaje widoczny po przewinięciu', async ({ page }) => {
    await page.goto('./');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(page.locator('[data-demo-bar]')).toBeInViewport();
  });

  test('brak poziomego przewijania przy 320 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('./');
    await page.waitForLoadState('networkidle');
    expect(await hasHorizontalOverflow(page)).toBe(false);
  });

  test('nawigacja prowadzi do wszystkich sekcji', async ({ page }) => {
    await page.goto('./');
    for (const id of ['mecze', 'stroje', 'druzyna', 'klub', 'bilety']) {
      await expect(page.locator(`#menu a[href="#${id}"]`).first()).toHaveCount(1);
      await expect(page.locator(`section#${id}`)).toHaveCount(1);
    }
    await expect(page.locator('#menu .nav-menu__cta')).toHaveText('Kup bilet');
  });

  test('bez zmyślonych statystyk, opinii i odniesień do prawdziwych klubów', async ({ page }) => {
    await page.goto('./');
    await page.waitForLoadState('networkidle');
    const text = await page.locator('body').innerText();
    expect(text).not.toMatch(/\d+\s*%|trofe|tytuł(y|ów) mistrz|★|opinie kibiców/i);
    expect(text).not.toMatch(/\bReal\b|Madry|Madrid|Bernab|Ekstraklas|Puchar Polski|Milan|Rossoneri/i);
  });
});

test.describe('bez JavaScriptu', () => {
  test.use({ javaScriptEnabled: false });

  test('kadra i historia są widoczne, terminarz wyjaśnia brak JS', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('#druzyna .player')).toHaveCount(22);
    await expect(page.locator('#klub .timeline li').first()).toBeVisible();
    await expect(page.locator('#mecze')).toContainText('Terminarz wymaga włączonego JavaScriptu');
  });
});
