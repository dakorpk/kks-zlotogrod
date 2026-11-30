// @ts-check
const { test, expect } = require('@playwright/test');
const { freezeTime, fillTicket } = require('./helpers');

test.describe('konfigurator biletu', () => {
  test.beforeEach(async ({ page }) => {
    await freezeTime(page);
    await page.goto('./#bilety');
  });

  test('do wyboru są tylko mecze domowe', async ({ page }) => {
    const options = page.locator('#ticket-match option');
    await expect(options).toHaveCount(3);
    await expect(options.first()).toContainText('Lazur Morzysko');
    await expect(page.locator('#ticket-match')).not.toContainText('Grafit Węglany');
  });

  test('bez trybuny pokazuje błąd przy polu i przenosi fokus', async ({ page }) => {
    await page.getByRole('button', { name: 'Zarezerwuj bilety' }).click();
    await expect(page.locator('#stand-error')).toHaveText('Wybierz trybunę na planie albo z listy.');
    await expect(page.locator('#ticket-form input[name="stand"]').first()).toBeFocused();
    await expect(page.locator('#ticket-card')).toBeHidden();
  });

  test('błąd trybuny znika po wyborze', async ({ page }) => {
    await page.getByRole('button', { name: 'Zarezerwuj bilety' }).click();
    await page.getByLabel(/Północna/).check();
    await expect(page.locator('#stand-error')).toBeHidden();
  });

  test('klik w trybunę na planie stadionu zaznacza ją na liście', async ({ page }) => {
    await page.locator('[data-stand-shape="west"]').click();
    await expect(page.getByLabel(/Zachodnia/)).toBeChecked();
    await expect(page.locator('[data-stand-shape="west"]')).toHaveClass(/is-selected/);
  });

  test('suma: 2 normalne + 1 ulgowy na wschodniej = 220 zł', async ({ page }) => {
    await fillTicket(page);
    await expect(page.locator('#qty-normal')).toHaveValue('2');
    await expect(page.locator('#qty-reduced')).toHaveValue('1');
    await expect(page.locator('[data-total]')).toHaveText('220 zł');
  });

  test('najwyżej 6 biletów łącznie', async ({ page }) => {
    const add = page.getByRole('button', { name: 'Dodaj bilet normalny' });
    for (let i = 0; i < 8; i++) {
      if (await add.isDisabled()) break;
      await add.click();
    }
    await expect(page.locator('#qty-normal')).toHaveValue('6');
    await expect(add).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Dodaj bilet ulgowy' })).toBeDisabled();
  });

  test('nie da się zejść poniżej zera, a zero biletów to błąd', async ({ page }) => {
    const remove = page.getByRole('button', { name: 'Usuń bilet normalny' });
    await remove.click();
    await expect(page.locator('#qty-normal')).toHaveValue('0');
    await expect(remove).toBeDisabled();
    await page.getByLabel(/Wschodnia/).check();
    await page.getByRole('button', { name: 'Zarezerwuj bilety' }).click();
    await expect(page.locator('#qty-error')).toHaveText('Dodaj co najmniej jeden bilet.');
    await expect(page.locator('#ticket-card')).toBeHidden();
  });

  test('rezerwacja daje kartę biletu z numerem i informacją, że nic nie wysłano', async ({ page }) => {
    await fillTicket(page);
    await page.getByRole('button', { name: 'Zarezerwuj bilety' }).click();
    const card = page.locator('#ticket-card');
    await expect(card).toBeVisible();
    await expect(card).toBeFocused();
    await expect(card.locator('[data-ticket-number]')).toHaveText(/^KZ-\d{4}$/);
    await expect(card).toContainText('Lazur Morzysko');
    await expect(card).toContainText('Wschodnia');
    await expect(card.locator('[data-ticket-count]')).toHaveText('2 normalne, 1 ulgowy');
    await expect(card.locator('[data-ticket-gate]')).toHaveText('C');
    await expect(card).toContainText('220 zł');
    await expect(card).toContainText('nic nie wysłano');
    await expect(page.locator('#ticket-form')).toBeHidden();
  });

  test('„Nowa rezerwacja” wraca do formularza', async ({ page }) => {
    await fillTicket(page);
    await page.getByRole('button', { name: 'Zarezerwuj bilety' }).click();
    await page.getByRole('button', { name: 'Nowa rezerwacja' }).click();
    await expect(page.locator('#ticket-form')).toBeVisible();
    await expect(page.locator('#ticket-card')).toBeHidden();
    await expect(page.locator('#ticket-match')).toBeFocused();
  });
});

test.describe('przejścia do biletów', () => {
  test('„Kup bilet” w karcie najbliższego meczu wybiera ten mecz', async ({ page }) => {
    await freezeTime(page);
    await page.goto('./');
    const firstId = await page.locator('[data-fixtures] .fixture').first().getAttribute('data-id');
    await page.locator('[data-buy-next]').click();
    await expect(page.locator('#ticket-match')).toHaveValue(/** @type {string} */ (firstId));
  });

  test('przycisk biletów przy meczu pucharowym wybiera ten mecz', async ({ page }) => {
    await freezeTime(page);
    await page.goto('./');
    const cup = page.locator('[data-fixtures] .fixture').nth(2);
    const id = await cup.getAttribute('data-id');
    await cup.locator('[data-buy]').click();
    await expect(page.locator('#ticket-match')).toHaveValue(/** @type {string} */ (id));
    await expect(page.locator('#ticket-match')).toBeFocused();
  });
});
