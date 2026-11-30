// Konfigurator biletu: mecz → trybuna (lista albo plan stadionu) → liczba biletów → karta biletu.
// Rezerwacja pokazowa: nic nie jest wysyłane ani zapisywane.
import { formatDate, formatTime, matchTitle, plural } from './fixtures.js';

export const MAX_TICKETS = 6;
const TYPES = ['normal', 'reduced'];
const TYPE_WORDS = { normal: ['normalny', 'normalne', 'normalnych'], reduced: ['ulgowy', 'ulgowe', 'ulgowych'] };

const money = (n) => `${n} zł`;
// Krótka data w polu „Mecz”, żeby nazwa rywala mieściła się na telefonie: „5 gru”.
const shortDate = new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'short' });

function ticketNumber() {
  const [n] = crypto.getRandomValues(new Uint32Array(1));
  return `KZ-${1000 + (n % 9000)}`;
}

export function initTickets() {
  const form = document.getElementById('ticket-form');
  const card = document.getElementById('ticket-card');
  if (!form || !card) return null;

  const select = form.querySelector('#ticket-match');
  const standGroup = form.querySelector('#stand-group');
  const standError = form.querySelector('#stand-error');
  const qtyError = form.querySelector('#qty-error');
  const radios = [...form.querySelectorAll('input[name="stand"]')];
  const shapes = [...document.querySelectorAll('[data-stand-shape]')];
  const inputs = Object.fromEntries(TYPES.map((t) => [t, form.querySelector(`#qty-${t}`)]));
  const total = form.querySelector('[data-total]');
  let fixtures = [];

  const stand = () => radios.find((r) => r.checked) || null;
  const qty = (t) => Number(inputs[t].value) || 0;
  const count = () => TYPES.reduce((sum, t) => sum + qty(t), 0);

  function setError(el, message, invalidEl) {
    el.textContent = message;
    el.hidden = !message;
    invalidEl.setAttribute('aria-invalid', String(Boolean(message)));
  }

  function update() {
    const s = stand();
    for (const t of TYPES) {
      const price = form.querySelector(`[data-price="${t}"]`);
      price.textContent = s ? money(Number(s.dataset[t])) : 'wybierz trybunę';
      form.querySelector(`[data-dec="${t}"]`).disabled = qty(t) <= 0;
      form.querySelector(`[data-inc="${t}"]`).disabled = count() >= MAX_TICKETS;
    }
    total.textContent = s ? money(TYPES.reduce((sum, t) => sum + qty(t) * Number(s.dataset[t]), 0)) : '—';
    for (const shape of shapes) shape.classList.toggle('is-selected', s?.value === shape.dataset.standShape);
    if (s) setError(standError, '', standGroup);
    if (count() > 0) setError(qtyError, '', inputs.normal);
  }

  /** Utrzymuje liczbę biletów w granicach 0…6 łącznie (także po wpisaniu z klawiatury). */
  function clamp(t) {
    const others = count() - qty(t);
    const value = Math.min(Math.max(Math.trunc(qty(t)), 0), MAX_TICKETS - others);
    inputs[t].value = String(value);
  }

  form.addEventListener('click', (e) => {
    const inc = e.target.closest('[data-inc]');
    const dec = e.target.closest('[data-dec]');
    if (!inc && !dec) return;
    const t = (inc || dec).dataset[inc ? 'inc' : 'dec'];
    inputs[t].value = String(qty(t) + (inc ? 1 : -1));
    clamp(t);
    update();
  });

  for (const t of TYPES) {
    inputs[t].addEventListener('change', () => {
      clamp(t);
      update();
    });
  }
  for (const r of radios) r.addEventListener('change', update);

  for (const shape of shapes) {
    shape.addEventListener('click', () => {
      const r = radios.find((x) => x.value === shape.dataset.standShape);
      r.checked = true;
      r.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const s = stand();
    const n = count();
    setError(standError, s ? '' : 'Wybierz trybunę na planie albo z listy.', standGroup);
    setError(qtyError, n > 0 ? '' : 'Dodaj co najmniej jeden bilet.', inputs.normal);
    if (!s) {
      radios[0].focus();
      return;
    }
    if (n === 0) {
      inputs.normal.focus();
      return;
    }
    showCard(s);
  });

  function showCard(s) {
    const f = fixtures.find((x) => x.id === select.value);
    const parts = TYPES.filter((t) => qty(t) > 0).map((t) => `${qty(t)} ${plural(qty(t), ...TYPE_WORDS[t])}`);
    card.querySelector('[data-ticket-number]').textContent = ticketNumber();
    card.querySelector('[data-ticket-match]').textContent = matchTitle(f);
    card.querySelector('[data-ticket-when]').textContent = `${formatDate(f.date)}, ${formatTime(f.date)}`;
    card.querySelector('[data-ticket-stand]').textContent = s.dataset.name;
    card.querySelector('[data-ticket-gate]').textContent = s.dataset.gate;
    card.querySelector('[data-ticket-count]').textContent = parts.join(', ');
    card.querySelector('[data-ticket-total]').textContent = total.textContent;
    form.hidden = true;
    card.hidden = false;
    card.focus();
  }

  card.querySelector('[data-ticket-reset]').addEventListener('click', () => {
    card.hidden = true;
    form.hidden = false;
    select.focus();
  });

  update();

  return {
    /** Lista meczów domowych w polu „Mecz”; zachowuje wybór, jeśli mecz nadal jest w terminarzu. */
    setFixtures(all) {
      fixtures = all.filter((f) => f.home);
      const previous = select.value;
      select.innerHTML = fixtures
        .map((f) => `<option value="${f.id}">${f.opponent.name}, ${shortDate.format(f.date)}, ${formatTime(f.date)}${f.competition === 'Puchar' ? ', Puchar' : ''}</option>`)
        .join('');
      if (fixtures.some((f) => f.id === previous)) select.value = previous;
    },
    /** Wybiera mecz, przewija do biletów i ustawia fokus na polu „Mecz”. */
    choose(id, focus) {
      if (!fixtures.some((f) => f.id === id)) return;
      if (!card.hidden) {
        card.hidden = true;
        form.hidden = false;
      }
      select.value = id;
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      document.getElementById('bilety').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      if (focus) select.focus({ preventScroll: true });
    },
  };
}
