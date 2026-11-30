// @ts-check
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const { freezeTime, fillTicket } = require('./helpers');

async function axe(page) {
  const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  return res.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
}

test.describe('dostępność (axe, WCAG 2 AA)', () => {
  test('strona bez naruszeń', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    await page.waitForLoadState('networkidle');
    expect(await axe(page)).toEqual([]);
  });

  test('błędy formularza i karta biletu bez naruszeń', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await freezeTime(page);
    await page.goto('./#bilety');
    await page.getByRole('button', { name: 'Zarezerwuj bilety' }).click();
    expect(await axe(page)).toEqual([]);
    await fillTicket(page);
    await page.getByRole('button', { name: 'Zarezerwuj bilety' }).click();
    await expect(page.locator('#ticket-card')).toBeVisible();
    expect(await axe(page)).toEqual([]);
  });

  test('pola błędów są powiązane z polami (aria-describedby, aria-invalid)', async ({ page }) => {
    await page.goto('./#bilety');
    await page.getByRole('button', { name: 'Zarezerwuj bilety' }).click();
    const group = page.locator('#stand-group');
    await expect(group).toHaveAttribute('aria-invalid', 'true');
    await expect(group).toHaveAttribute('aria-describedby', /stand-error/);
  });

  test('menu telefonu otwiera się i zamyka klawiszem Esc', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'tylko telefon');
    await page.goto('./');
    const toggle = page.locator('[data-nav-toggle]');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#menu a[href="#druzyna"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
  });

  test('menu telefonu zamyka się po wyborze sekcji', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'tylko telefon');
    await page.goto('./');
    await page.locator('[data-nav-toggle]').click();
    await page.locator('#menu a[href="#druzyna"]').click();
    await expect(page.locator('[data-nav-toggle]')).toHaveAttribute('aria-expanded', 'false');
  });

  test('komputer: menu widoczne bez przycisku', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'tylko komputer');
    await page.goto('./');
    await expect(page.locator('[data-nav-toggle]')).toBeHidden();
    await expect(page.locator('#menu a[href="#mecze"]')).toBeVisible();
  });
});

test.describe('przyklejony „Kup bilet” na telefonie', () => {
  test('ukryty na górze, widoczny w treści, ukryty przy biletach', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'tylko telefon');
    await page.goto('./');
    const cta = page.locator('.sticky-cta');
    await expect(cta).not.toHaveClass(/is-shown/);
    await page.locator('#druzyna').scrollIntoViewIfNeeded();
    await expect(cta).toHaveClass(/is-shown/);
    await page.locator('#ticket-form').scrollIntoViewIfNeeded();
    await expect(cta).not.toHaveClass(/is-shown/);
  });
});

test.describe('ograniczony ruch', () => {
  test('przy prefers-reduced-motion nic się nie animuje, herb od razu gotowy', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    await page.waitForLoadState('networkidle');
    const running = await page.evaluate(() => document.getAnimations().length);
    expect(running).toBe(0);
    const opacity = await page.locator('[data-crest] .crest__fill').first().evaluate((el) => getComputedStyle(el).opacity);
    expect(opacity).toBe('1');
  });

  test('bez ograniczenia herb rysuje się animacją', async ({ page }) => {
    await page.goto('./');
    const count = await page.locator('[data-crest]').evaluate((el) => el.getAnimations({ subtree: true }).length);
    expect(count).toBeGreaterThan(0);
  });

  test('widoczny fokus klawiatury na linkach', async ({ page }) => {
    await page.goto('./');
    await page.keyboard.press('Tab');
    const outline = await page.evaluate(() => {
      const el = document.activeElement;
      const cs = el ? getComputedStyle(el) : null;
      return cs ? cs.outlineStyle : 'none';
    });
    expect(outline).not.toBe('none');
  });
});
