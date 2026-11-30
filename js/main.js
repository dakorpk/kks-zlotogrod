// Wejście strony: nawigacja, przyklejony „Kup bilet”, przełączniki strojów i kadry, terminarz i bilety.
import { drawGuilloche, rosette } from './guilloche.js';
import { initSchedule } from './schedule.js';
import { initTickets } from './tickets.js';

function initNav() {
  const toggle = document.querySelector('[data-nav-toggle]');
  const menu = document.getElementById('menu');
  if (!toggle || !menu) return;
  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-open', open);
  };
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => {
    if (e.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggle.focus();
    }
  });
}

/** Na telefonie „Kup bilet” pojawia się po minięciu startu i znika, gdy widać już sekcję biletów. */
function initStickyCta() {
  const cta = document.querySelector('.sticky-cta');
  const hero = document.getElementById('start');
  const tickets = document.getElementById('bilety');
  if (!cta || !hero || !tickets) return;
  const seen = { hero: true, tickets: false };
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) seen[en.target === hero ? 'hero' : 'tickets'] = en.isIntersecting;
    cta.classList.toggle('is-shown', !seen.hero && !seen.tickets);
  });
  io.observe(hero);
  io.observe(tickets);
}

function initKits() {
  const figure = document.querySelector('[data-kit-figure]');
  if (!figure) return;
  // Tłoczona rozeta na piersi stroju wyjazdowego.
  figure.querySelector('[data-kit-rosette]')?.setAttribute(
    'd',
    rosette({ cx: 160, cy: 190, r: 52, amp: 7, petals: 12, lines: 12, steps: 180 })
  );
  const captions = [...document.querySelectorAll('[data-kit-caption] [data-kit-text]')];
  for (const radio of document.querySelectorAll('input[name="kit"]')) {
    radio.addEventListener('change', () => {
      figure.dataset.kit = radio.value;
      for (const c of captions) c.hidden = c.dataset.kitText !== radio.value;
    });
  }
}

function initSquad() {
  const bar = document.querySelector('[data-squad-filters]');
  if (!bar) return;
  const buttons = [...bar.querySelectorAll('[data-position-filter]')];
  const groups = [...document.querySelectorAll('[data-squad-group]')];
  bar.hidden = false;
  bar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-position-filter]');
    if (!btn) return;
    const pos = btn.dataset.positionFilter;
    for (const b of buttons) b.setAttribute('aria-pressed', String(b === btn));
    for (const g of groups) g.hidden = pos !== 'all' && g.dataset.squadGroup !== pos;
  });
}

for (const el of document.querySelectorAll('[data-no-js]')) el.hidden = true;
drawGuilloche();
initNav();
initStickyCta();
initKits();
initSquad();

const tickets = initTickets();
initSchedule({
  onChange: (fixtures) => tickets?.setFixtures(fixtures),
  onBuy: (id, focus) => tickets?.choose(id, focus),
});
