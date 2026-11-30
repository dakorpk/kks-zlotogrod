/** Zbiera błędy konsoli i nieobsłużone wyjątki strony. Wywołaj przed page.goto. */
function collectConsoleErrors(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(String(err)));
  return errors;
}

/** true, gdy dokument jest szerszy niż okno (poziome przewijanie). */
async function hasHorizontalOverflow(page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
  );
}

/** Przewija całą stronę krokami (np. przed zrzutem całej strony). */
async function scrollThrough(page) {
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.6;
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 100));
    }
  });
}

/**
 * Ustala „teraz” w przeglądarce (czas Europe/Warsaw z konfiguracji) przed wczytaniem strony.
 * Domyślnie środa 2 grudnia 2026, 10:00 → pierwszy mecz w sobotę 5 grudnia o 18:00.
 */
async function freezeTime(page, iso = '2026-12-02T10:00:00+01:00') {
  await page.clock.install({ time: new Date(iso) });
}

/** Wypełnia konfigurator biletu: trybuna wschodnia, 2 normalne + 1 ulgowy (bez wysyłania). */
async function fillTicket(page) {
  const form = page.locator('#ticket-form');
  await form.getByLabel(/Wschodnia/).check();
  await form.getByRole('button', { name: 'Dodaj bilet normalny' }).click();
  await form.getByRole('button', { name: 'Dodaj bilet ulgowy' }).click();
}

module.exports = { collectConsoleErrors, hasHorizontalOverflow, scrollThrough, freezeTime, fillTicket };
