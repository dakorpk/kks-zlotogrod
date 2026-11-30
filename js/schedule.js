// Terminarz na stronie: lista meczów, filtr, karta najbliższego meczu, odliczanie, pobieranie .ics.
import {
  CLUB, VENUE, MATCH_LENGTH_MS, buildFixtures, countdownParts, formatDate, formatTime, icsFilename, matchTitle, plural, toIcs,
} from './fixtures.js';

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Mały herb rywala: medalion w barwach klubu z inicjałami. */
function opponentBadge(o) {
  const [bg, fg] = o.colors;
  return `<svg class="badge" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
    <circle cx="20" cy="20" r="19" fill="${bg}"/>
    <circle cx="20" cy="20" r="15.5" fill="none" stroke="${fg}" stroke-width="1"/>
    <text x="20" y="24.5" text-anchor="middle" fill="${fg}" font-size="12" font-weight="600">${esc(o.short)}</text>
  </svg>`;
}

const clubBadge = '<svg class="badge badge--club" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><use href="#crest-mark"/></svg>';

function teamsHtml(f) {
  const us = `<span class="team team--us">${clubBadge}<span class="team__name">${CLUB}</span></span>`;
  const them = `<span class="team">${opponentBadge(f.opponent)}<span class="team__name" data-opponent>${esc(f.opponent.name)}</span></span>`;
  return f.home ? `${us}<span class="teams__sep" aria-hidden="true">–</span>${them}` : `${them}<span class="teams__sep" aria-hidden="true">–</span>${us}`;
}

function fixtureHtml(f) {
  const where = f.home ? 'Złote Wzgórze' : `Wyjazd, ${esc(f.opponent.city)}`;
  const buy = f.home
    ? `<a class="btn btn--gold btn--small" href="#bilety" data-buy="${f.id}">Bilety<span class="sr-only"> na mecz ${esc(matchTitle(f))}</span></a>`
    : '';
  return `<li class="fixture" data-id="${f.id}" data-home="${f.home}">
    <div class="fixture__when">
      <p class="fixture__date" data-fixture-date>${formatDate(f.date)}</p>
      <p class="fixture__time" data-fixture-time>${formatTime(f.date)}</p>
    </div>
    <div class="fixture__match">
      <p class="fixture__comp">${f.competition}, ${f.round}</p>
      <p class="teams"><span class="sr-only">${esc(matchTitle(f))}. </span><span aria-hidden="true" class="teams__row">${teamsHtml(f)}</span></p>
      <p class="fixture__where"><span class="venue-tag ${f.home ? 'venue-tag--home' : ''}">${f.home ? 'U siebie' : 'Na wyjeździe'}</span> ${where}</p>
    </div>
    <div class="fixture__actions">
      <button class="btn btn--line btn--small" type="button" data-ics="${f.id}">Do kalendarza<span class="sr-only">: ${esc(matchTitle(f))}</span></button>
      ${buy}
    </div>
  </li>`;
}

function countdownHtml(parts) {
  if (!parts) return 'Mecz trwa';
  const unit = (n, label) => `<span class="cd"><b>${n}</b> ${label}</span>`;
  return [unit(parts.days, plural(parts.days, 'dzień', 'dni', 'dni')), unit(parts.hours, 'godz.'), unit(parts.minutes, 'min')].join(' ');
}

function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Uruchamia terminarz. Po zakończeniu najbliższego meczu przelicza listę i woła onChange(fixtures).
 * @param {{ onChange: (fixtures: ReturnType<typeof buildFixtures>) => void, onBuy: (id: string, focus: boolean) => void }} hooks
 */
export function initSchedule({ onChange, onBuy }) {
  const list = document.querySelector('[data-fixtures]');
  const card = document.querySelector('[data-next-match]');
  const filters = [...document.querySelectorAll('[data-filter]')];
  if (!list || !card) return;

  let fixtures = [];
  let filter = 'all';

  const applyFilter = () => {
    for (const li of list.children) {
      const home = li.getAttribute('data-home') === 'true';
      li.hidden = (filter === 'home' && !home) || (filter === 'away' && home);
    }
    for (const b of filters) b.setAttribute('aria-pressed', String(b.dataset.filter === filter));
  };

  const renderCard = () => {
    const next = fixtures[0];
    const nextHome = fixtures.find((f) => f.home);
    card.querySelector('[data-next-comp]').textContent = `${next.competition}, ${next.round}`;
    card.querySelector('[data-next-teams]').innerHTML =
      `<span class="sr-only">${esc(matchTitle(next))}. </span><span class="teams__row" aria-hidden="true">${teamsHtml(next)}</span>`;
    card.querySelector('[data-next-teams] [data-opponent]').setAttribute('data-next-opponent', '');
    card.querySelector('[data-next-when]').textContent =
      `${formatDate(next.date)}, ${formatTime(next.date)}, ${next.home ? VENUE.stadium : next.opponent.city}`;
    const buy = card.querySelector('[data-buy-next]');
    buy.dataset.match = nextHome.id;
    buy.textContent = next.home ? 'Kup bilet' : 'Bilety na najbliższy mecz u siebie';
    card.hidden = false;
  };

  const tick = () => {
    const now = new Date();
    const next = fixtures[0];
    if (now.getTime() >= next.date.getTime() + MATCH_LENGTH_MS) {
      render(now);
      return;
    }
    card.querySelector('[data-countdown]').innerHTML = countdownHtml(countdownParts(next.date, now));
  };

  function render(now) {
    fixtures = buildFixtures(now);
    list.innerHTML = fixtures.map(fixtureHtml).join('');
    applyFilter();
    renderCard();
    tick();
    onChange(fixtures);
  }

  for (const b of filters) {
    b.addEventListener('click', () => {
      filter = b.dataset.filter;
      applyFilter();
    });
  }
  document.querySelector('[data-fixture-filters]')?.removeAttribute('hidden');

  list.addEventListener('click', (e) => {
    const ics = e.target.closest('[data-ics]');
    if (ics) {
      const f = fixtures.find((x) => x.id === ics.dataset.ics);
      if (f) download(icsFilename(f), toIcs(f));
      return;
    }
    const buy = e.target.closest('[data-buy]');
    if (buy) {
      e.preventDefault();
      onBuy(buy.dataset.buy, true);
    }
  });

  card.querySelector('[data-buy-next]').addEventListener('click', (e) => {
    e.preventDefault();
    onBuy(e.currentTarget.dataset.match, true);
  });

  render(new Date());
  setInterval(tick, 10_000);
}
