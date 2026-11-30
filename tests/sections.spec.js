// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('stroje sezonu', () => {
  test('domyślnie strój domowy, wybór wyjazdowego zmienia koszulkę i opis', async ({ page }) => {
    await page.goto('./#stroje');
    const figure = page.locator('[data-kit-figure]');
    await expect(page.getByRole('radio', { name: 'Domowy' })).toBeChecked();
    await expect(figure).toHaveAttribute('data-kit', 'home');
    await page.getByText('Wyjazdowy', { exact: true }).click();
    await expect(figure).toHaveAttribute('data-kit', 'away');
    await expect(page.locator('[data-kit-caption]')).toContainText('Granat');
  });

  test('strzałki klawiatury przełączają stroje', async ({ page }) => {
    await page.goto('./#stroje');
    await page.getByRole('radio', { name: 'Domowy' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio', { name: 'Wyjazdowy' })).toBeChecked();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-kit-figure]')).toHaveAttribute('data-kit', 'third');
  });
});

test.describe('pierwsza drużyna', () => {
  test('22 zawodników: 3 bramkarzy, 7 obrońców, 7 pomocników, 5 napastników', async ({ page }) => {
    await page.goto('./#druzyna');
    const players = page.locator('#druzyna .player');
    await expect(players).toHaveCount(22);
    await expect(page.locator('#druzyna .player[data-position="gk"]')).toHaveCount(3);
    await expect(page.locator('#druzyna .player[data-position="def"]')).toHaveCount(7);
    await expect(page.locator('#druzyna .player[data-position="mid"]')).toHaveCount(7);
    await expect(page.locator('#druzyna .player[data-position="fwd"]')).toHaveCount(5);
  });

  test('numery na koszulkach są unikalne', async ({ page }) => {
    await page.goto('./#druzyna');
    const numbers = await page.locator('#druzyna .player__number').allInnerTexts();
    expect(new Set(numbers).size).toBe(22);
  });

  test('filtr pozycji pokazuje tylko wybraną grupę', async ({ page }) => {
    await page.goto('./#druzyna');
    const gk = page.locator('[data-position-filter="gk"]');
    await gk.click();
    await expect(gk).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#druzyna .player').locator('visible=true')).toHaveCount(3);
    await page.locator('[data-position-filter="all"]').click();
    await expect(page.locator('#druzyna .player').locator('visible=true')).toHaveCount(22);
  });

  test('jeden kapitan i podany trener', async ({ page }) => {
    await page.goto('./#druzyna');
    await expect(page.locator('#druzyna .player[data-captain]')).toHaveCount(1);
    await expect(page.locator('[data-coach]')).toContainText('Trener');
  });
});

test.describe('klub', () => {
  test('oś historii zaczyna się w 1903 i idzie chronologicznie', async ({ page }) => {
    await page.goto('./#klub');
    const years = (await page.locator('#klub .timeline time').allInnerTexts()).map(Number);
    expect(years[0]).toBe(1903);
    expect([...years].sort((a, b) => a - b)).toEqual(years);
  });

  test('zasady klubu zamiast opinii', async ({ page }) => {
    await page.goto('./#klub');
    await expect(page.locator('#klub .principle')).toHaveCount(4);
  });
});
