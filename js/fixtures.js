// Terminarz pokazowy: daty liczone od „teraz”, żeby strona nigdy się nie przeterminowała.
// Czyste funkcje bez DOM — używa ich schedule.js (lista, karta meczu) i tickets.js.

export const CLUB = 'KKS Złotogród';
export const VENUE = { stadium: 'Stadion Złote Wzgórze', city: 'Złotogród' };
export const MATCH_LENGTH_MS = 2 * 60 * 60 * 1000;

const KICKOFF_SATURDAY = { hour: 18, minute: 0 };

export const OPPONENTS = {
  lazur: { name: 'Lazur Morzysko', city: 'Morzysko', short: 'LM', colors: ['#245f9c', '#ffffff'] },
  grafit: { name: 'Grafit Węglany', city: 'Węglany', short: 'GW', colors: ['#3a3d45', '#e4e6ea'] },
  bursztyn: { name: 'Bursztyn Mierzeja', city: 'Mierzeja', short: 'BM', colors: ['#a9640c', '#fff4e0'] },
  zorza: { name: 'Zorza Szronowo', city: 'Szronowo', short: 'ZS', colors: ['#2f7563', '#eef6f3'] },
  kuznia: { name: 'Kuźnia Żelazny Bród', city: 'Żelazny Bród', short: 'KŻ', colors: ['#6e2620', '#f4e9dc'] },
};

// Przesunięcie w dniach od „bazowej” soboty, godzina, gospodarz, rywal, rozgrywki.
const PLAN = [
  { days: 0, hour: 18, minute: 0, home: true, opponent: 'lazur', competition: 'Liga', round: '14. kolejka' },
  { days: 8, hour: 15, minute: 0, home: false, opponent: 'grafit', competition: 'Liga', round: '15. kolejka' },
  { days: 11, hour: 20, minute: 30, home: true, opponent: 'bursztyn', competition: 'Puchar', round: '1/8 finału' },
  { days: 14, hour: 20, minute: 0, home: false, opponent: 'zorza', competition: 'Liga', round: '16. kolejka' },
  { days: 22, hour: 17, minute: 30, home: true, opponent: 'kuznia', competition: 'Liga', round: '17. kolejka' },
];

/**
 * Najbliższa sobota z meczem: dziś, jeśli jest sobota przed pierwszym gwizdkiem,
 * w przeciwnym razie kolejna sobota. Zwraca północ tego dnia (czas lokalny).
 * @param {Date} now
 */
export function baseSaturday(now) {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const kickoff = new Date(day);
  kickoff.setHours(KICKOFF_SATURDAY.hour, KICKOFF_SATURDAY.minute, 0, 0);
  let offset = (6 - day.getDay() + 7) % 7;
  if (offset === 0 && now >= kickoff) offset = 7;
  day.setDate(day.getDate() + offset);
  return day;
}

const pad = (n) => String(n).padStart(2, '0');
const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const slug = (s) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * Pięć najbliższych meczów pierwszej drużyny.
 * @param {Date} now
 * @returns {{id:string, date:Date, home:boolean, opponent:{name:string,city:string,short:string,colors:string[]}, competition:string, round:string}[]}
 */
export function buildFixtures(now) {
  const base = baseSaturday(now);
  return PLAN.map((p) => {
    const date = new Date(base.getFullYear(), base.getMonth(), base.getDate() + p.days, p.hour, p.minute);
    const opponent = OPPONENTS[p.opponent];
    return {
      id: `${isoDay(date)}-${slug(opponent.name)}`,
      date,
      home: p.home,
      opponent,
      competition: p.competition,
      round: p.round,
    };
  });
}

/** „KKS Złotogród – Lazur Morzysko”: gospodarz zawsze pierwszy. */
export function matchTitle(f) {
  return f.home ? `${CLUB} – ${f.opponent.name}` : `${f.opponent.name} – ${CLUB}`;
}

export function venueOf(f) {
  return f.home ? `${VENUE.stadium}, ${VENUE.city}` : f.opponent.city;
}

const dateFmt = new Intl.DateTimeFormat('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' });
const timeFmt = new Intl.DateTimeFormat('pl-PL', { hour: '2-digit', minute: '2-digit' });

/** „sobota, 5 grudnia” */
export const formatDate = (d) => dateFmt.format(d);
/** „18:00” */
export const formatTime = (d) => timeFmt.format(d);

/**
 * Części odliczania do pierwszego gwizdka albo null, gdy mecz już trwa.
 * Minuty zaokrąglane w górę, żeby przed meczem nigdy nie pokazać „0 min”.
 */
export function countdownParts(kickoff, now) {
  const ms = kickoff.getTime() - now.getTime();
  if (ms <= 0) return null;
  const totalMinutes = Math.ceil(ms / 60000);
  return {
    days: Math.floor(totalMinutes / 1440),
    hours: Math.floor((totalMinutes % 1440) / 60),
    minutes: totalMinutes % 60,
  };
}

/** Polska odmiana liczebnika: 1 normalny, 2 normalne, 5 normalnych. */
export function plural(n, one, few, many) {
  if (n === 1) return one;
  const tens = n % 100;
  const units = n % 10;
  if (units >= 2 && units <= 4 && (tens < 12 || tens > 14)) return few;
  return many;
}

// --- iCalendar (RFC 5545) ---

const icsDate = (d) =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;

const icsText = (s) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

const encoder = new TextEncoder();

/** Zawija linię do 75 bajtów UTF-8, nie rozcinając znaków (kontynuacja zaczyna się spacją). */
function fold(line) {
  const out = [];
  let current = '';
  let bytes = 0;
  for (const ch of line) {
    const size = encoder.encode(ch).length;
    const limit = out.length === 0 ? 75 : 74;
    if (bytes + size > limit) {
      out.push(current);
      current = '';
      bytes = 0;
    }
    current += ch;
    bytes += size;
  }
  out.push(current);
  return out.join('\r\n ');
}

/**
 * Plik .ics z jednym wydarzeniem. Czas w UTC, więc kalendarz w dowolnej strefie pokaże właściwą godzinę.
 * @param {ReturnType<typeof buildFixtures>[number]} f
 * @param {Date} [stamp]
 */
export function toIcs(f, stamp = new Date()) {
  const end = new Date(f.date.getTime() + MATCH_LENGTH_MS);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//KKS Zlotogrod//Terminarz (projekt pokazowy)//PL',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${f.id}@kks-zlotogrod.example`,
    `DTSTAMP:${icsDate(stamp)}`,
    `DTSTART:${icsDate(f.date)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsText(matchTitle(f))}`,
    `LOCATION:${icsText(venueOf(f))}`,
    `DESCRIPTION:${icsText(`${f.competition}, ${f.round}. Projekt pokazowy: klub i mecz są fikcyjne.`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

export const icsFilename = (f) => `kks-zlotogrod-${f.id}.ics`;
