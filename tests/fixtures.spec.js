// @ts-check
const fs = require('fs');
const { test, expect } = require('@playwright/test');
const { freezeTime } = require('./helpers');

const fixtures = (page) => page.locator('[data-fixtures] .fixture');

test.describe('terminarz liczony od dzisiejszej daty', () => {
  test('w środę pierwszy mecz jest w najbliższą sobotę o 18:00', async ({ page }) => {
    await freezeTime(page, '2026-12-02T10:00:00+01:00');
    await page.goto('./');
    await expect(fixtures(page)).toHaveCount(5);
    const first = fixtures(page).first();
    await expect(first.locator('[data-fixture-date]')).toContainText('sobota, 5 grudnia');
    await expect(first.locator('[data-fixture-time]')).toHaveText('18:00');
    await expect(first).toContainText('Lazur Morzysko');
    await expect(first).toHaveAttribute('data-home', 'true');
  });

  test('kolejne mecze: niedziela wyjazd, środa puchar, sobota wyjazd, niedziela dom', async ({ page }) => {
    await freezeTime(page);
    await page.goto('./');
    const dates = await fixtures(page).locator('[data-fixture-date]').allInnerTexts();
    expect(dates).toEqual([
      'sobota, 5 grudnia',
      'niedziela, 13 grudnia',
      'środa, 16 grudnia',
      'sobota, 19 grudnia',
      'niedziela, 27 grudnia',
    ]);
    await expect(fixtures(page).nth(2)).toContainText('Puchar');
  });

  test('w sobotę po 18:00 pierwszy mecz przesuwa się o tydzień', async ({ page }) => {
    await freezeTime(page, '2026-12-05T19:00:00+01:00');
    await page.goto('./');
    await expect(fixtures(page).first().locator('[data-fixture-date]')).toContainText('sobota, 12 grudnia');
  });

  test('w sobotę przed 18:00 mecz jest dziś', async ({ page }) => {
    await freezeTime(page, '2026-12-05T17:00:00+01:00');
    await page.goto('./');
    await expect(fixtures(page).first().locator('[data-fixture-date]')).toContainText('sobota, 5 grudnia');
    await expect(page.locator('[data-countdown]')).toHaveText('0 dni 1 godz. 0 min');
  });

  test('filtr: u siebie 3 mecze, na wyjeździe 2', async ({ page }) => {
    await freezeTime(page);
    await page.goto('./');
    const home = page.locator('[data-filter="home"]');
    await home.click();
    await expect(home).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-filter="all"]')).toHaveAttribute('aria-pressed', 'false');
    await expect(fixtures(page).locator('visible=true')).toHaveCount(3);
    await page.locator('[data-filter="away"]').click();
    await expect(fixtures(page).locator('visible=true')).toHaveCount(2);
    await page.locator('[data-filter="all"]').click();
    await expect(fixtures(page).locator('visible=true')).toHaveCount(5);
  });

  test('tylko mecze domowe mają przycisk biletów', async ({ page }) => {
    await freezeTime(page);
    await page.goto('./');
    await expect(page.locator('.fixture[data-home="true"] [data-buy]')).toHaveCount(3);
    await expect(page.locator('.fixture[data-home="false"] [data-buy]')).toHaveCount(0);
  });
});

test.describe('odliczanie do najbliższego meczu', () => {
  test('w środę o 10:00 zostają 3 dni i 8 godzin', async ({ page }) => {
    await freezeTime(page);
    await page.goto('./');
    await expect(page.locator('[data-countdown]')).toHaveText('3 dni 8 godz. 0 min');
    await expect(page.locator('[data-next-opponent]')).toHaveText('Lazur Morzysko');
  });

  test('po pierwszym gwizdku pokazuje, że mecz trwa', async ({ page }) => {
    await freezeTime(page, '2026-12-05T17:59:00+01:00');
    await page.goto('./');
    await expect(page.locator('[data-countdown]')).toHaveText('0 dni 0 godz. 1 min');
    await page.clock.runFor(90_000);
    await expect(page.locator('[data-countdown]')).toHaveText('Mecz trwa');
  });
});

test.describe('dodaj do kalendarza', () => {
  test('mecz domowy: plik .ics w UTC, z polskimi znakami i CRLF', async ({ page }) => {
    await freezeTime(page);
    await page.goto('./');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      fixtures(page).first().locator('[data-ics]').click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^kks-zlotogrod-2026-12-05-.+\.ics$/);
    const body = fs.readFileSync(await download.path(), 'utf8');
    expect(body).toContain('BEGIN:VCALENDAR\r\n');
    expect(body).toContain('BEGIN:VEVENT\r\n');
    expect(body).toContain('DTSTART:20261205T170000Z\r\n');
    expect(body).toContain('DTEND:20261205T190000Z\r\n');
    expect(body).toContain('SUMMARY:KKS Złotogród – Lazur Morzysko\r\n');
    expect(body).toContain('LOCATION:Stadion Złote Wzgórze\\, Złotogród\r\n');
    expect(body).toContain('END:VCALENDAR');
  });

  test('mecz wyjazdowy: gospodarz pierwszy w tytule', async ({ page }) => {
    await freezeTime(page);
    await page.goto('./');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      fixtures(page).nth(1).locator('[data-ics]').click(),
    ]);
    const body = fs.readFileSync(await download.path(), 'utf8');
    expect(body).toContain('SUMMARY:Grafit Węglany – KKS Złotogród\r\n');
    expect(body).toContain('DTSTART:20261213T140000Z\r\n');
  });
});
