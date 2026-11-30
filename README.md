# KKS Złotogród 1903: pokazowa strona klubu piłkarskiego

**Na żywo:** https://dakorpk.github.io/kks-zlotogrod/

Projekt do portfolio. **KKS Złotogród to klub fikcyjny**, z fikcyjnego miasta. Zawodnicy, rywale, terminarz i ceny biletów są przykładowe i oznaczone na stronie. Nie ma tabeli, wyników, rekordów, liczby trofeów ani opinii. Konfigurator biletów niczego nie wysyła, nie zapisuje i nie pobiera opłat.

Kierunek wizualny „papier wartościowy”: klub założyli w 1903 roku pracownicy miejskiej mennicy, więc grafika czerpie z grawerunku i giloszu (rozety jak na banknotach). Królewska biel, granat `#0d1838` i złoto (`#c8a24c` jako ozdoba i na granacie, `#7a5b17` jako tekst na jasnym tle, kontrast AA). Kroje: Bodoni Moda (nagłówki, cyfry) i Instrument Sans (treść).

## Co jest na stronie

- **Start „Złota korona”**: herb rysuje się złotą linią jak grawerunek, wypełnia heraldycznym szrafowaniem (poziome kreski = błękit, kropki = złoto) i przechodzi po nim jeden błysk. Pod nim hasło „Biel zobowiązuje.” i karta najbliższego meczu z odliczaniem.
- **Terminarz**: pięć najbliższych meczów. Daty liczone są od dzisiejszego dnia, więc strona się nie „przeterminowuje”. Jest filtr u siebie / na wyjeździe oraz przycisk „Do kalendarza”, który pobiera prawdziwy plik `.ics` (RFC 5545, czas w UTC, zawijanie linii po bajtach UTF-8).
- **Stroje sezonu**: koszulka w SVG z przełącznikiem domowy / wyjazdowy / trzeci (natywne przyciski radio, działają strzałki).
- **Pierwsza drużyna**: 22 zawodników w czterech grupach, z filtrem pozycji oraz oznaczeniem kapitana i wychowanków.
- **Klub**: oś historii od 1903 roku i cztery zasady klubu zamiast opinii.
- **Bilety**: plan stadionu w SVG (klik w trybunę zaznacza ją na liście), wybór meczu domowego i liczby biletów (1–6), suma na żywo. Na końcu karta biletu z numerem `KZ-xxxx`, bramą i informacją, że nic nie wysłano.
- Na telefonie przyklejony przycisk „Kup bilet”, który znika przy sekcji biletów.

Bez JavaScriptu kadra, historia, zasady i stroje są widoczne. Terminarz i bilety pokazują wtedy komunikat. Przy `prefers-reduced-motion: reduce` strona nie odtwarza żadnej animacji, a herb od razu jest gotowy.

## Uruchomienie

Czysty HTML, CSS i JavaScript, bez budowania. Moduły ES wymagają serwera:

```powershell
python serve.py 4320
```

Strona będzie pod adresem http://localhost:4320/.

## Testy (Playwright + axe)

```powershell
npm install
npx playwright install chromium
npm test        # testy funkcjonalne i dostępność WCAG 2 AA (telefon + komputer)
npm run shots   # zrzuty ekranu telefon/komputer do zrzuty/
```

Testy terminarza zamrażają czas przeglądarki (`page.clock`), np. środa 2 grudnia 2026, 10:00 → pierwszy mecz w sobotę 5 grudnia o 18:00. Sprawdzają też sobotę przed i po pierwszym gwizdku oraz zmianę odliczania na „Mecz trwa”.

## Struktura

| Plik | Rola |
|---|---|
| `index.html` | Cała treść: herb, koszulka i plan stadionu jako inline SVG, kadra, historia, formularz biletów |
| `css/style.css` | Style mobile first, animacja herbu (tylko bez ograniczenia ruchu) |
| `js/fixtures.js` | Czyste funkcje: terminarz od daty, odliczanie, odmiana liczebników, generowanie `.ics` |
| `js/schedule.js` | Terminarz na stronie: lista, filtr, karta najbliższego meczu, pobieranie `.ics` |
| `js/tickets.js` | Konfigurator biletu i karta biletu |
| `js/guilloche.js` | Rozety gilosza rysowane w przeglądarce |
| `fonts/` | Podzbiory krojów (woff2) i licencje OFL |
| `js/main.js` | Start: menu, przyklejony przycisk, stroje, filtr kadry, połączenie terminarza z biletami |
| `tests/` | Testy Playwright (smoke, terminarz, sekcje, bilety, dostępność, zrzuty) |

## Kroje pisma

Fonty są na własnym serwerze (`fonts/`), strona nie łączy się z Google Fonts. To fonty zmienne (Bodoni Moda prosta i kursywa, grubości 400–700; Instrument Sans 400–600), przycięte do potrzebnych znaków: ASCII, Latin-1, polskie litery, kilka znaków z imion zawodników (š, ı) oraz typograficzne cudzysłowy, myślniki i minus. Razem około 140 KB. Podzbiory pobrano z Google Fonts parametrem `text`, a zestaw znaków jest ten sam co `unicode-range` w `css/style.css`. Test `fonts.spec.js` sprawdza, że obejmuje on każdy znak strony, także terminarz i bilet. Licencje SIL OFL 1.1 leżą obok plików.

Autor: Oskar Piwowar.
