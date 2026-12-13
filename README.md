# IPI Akademija – web stranica sa Student Fun Zone

Web programiranje 2026/2027 – Internacionalna poslovno-informaciona akademija Tuzla

Vlastita verzija stranice IPI Akademije, napravljena samo u **HTML-u, CSS-u i JavaScriptu** (bez frameworka).
Za izvoz u PNG/PDF korištene su dvije male dozvoljene biblioteke: **jsPDF** i **html2canvas**.

## Pokretanje

1. Otvoriti folder `ipi-akademija` u VS Code-u.
2. Desni klik na `index.html` → **Open with Live Server**.
3. Za izvoz u PDF potrebna je internet konekcija, jer se jsPDF i html2canvas učitavaju sa cdnjs-a.

## Struktura

```
ipi-akademija/
├── index.html                ← JEDINI index u projektu (okvir stranice)
├── css/stil.css              ← stil stranice (boje, font, dugmad, meni…)
├── js/app.js                 ← meni, ruter, novosti, kontakt forma, Fun Zone okvir
├── js/ikone.js               ← vlastiti set SVG ikonica (koriste ga sve stranice)
└── fun-zone/
    ├── zajednicko/
    │   ├── tema.css          ← iste boje i font kao stranica, za sve Fun Zone stranice
    │   └── embed.js          ← stranica se otvara samo unutar okvira
    ├── bingo/       bingo.html, bingo.css, bingo.js
    ├── kviz/        kviz.html, kviz.css, kviz.js
    ├── whiteboard/  whiteboard.html, style.css, javascript.js, marker.png
    ├── visionboard/ visionboard.html, style.css, javascript.js, slike/
    ├── kanban/      kanban.html, style1.css, javascript1.js
    └── akvarijum/   akvarijum.html, style.css, engine3d.js, javascript.js, grafike.js
```

### Preimenovane stranice (zadatak 4)

| Ranije | Sada |
|---|---|
| `whiteboard/index.html` | `fun-zone/whiteboard/whiteboard.html` |
| `visionboard/index.html` | `fun-zone/visionboard/visionboard.html` |
| `kanban/index1.html` | `fun-zone/kanban/kanban.html` |
| `akvarijum/index.html` | `fun-zone/akvarijum/akvarijum.html` |
| — (nova) | `fun-zone/bingo/bingo.html` |
| — (nova) | `fun-zone/kviz/kviz.html` |

## Zadatak 4 – integracija u stranicu IPI Akademije

- **Meni „Student Fun Zone“** je padajući meni sa svih 6 stranica, podijeljenih na *Igre* (Bingo, Kviz) i *Vježbe* (Whiteboard, Vision Board, Kanban, Akvarijum).
- **Sve stranice se otvaraju unutar okvira** (`index.html`), a ne kao zasebne stranice:
  - adresa izgleda ovako: `index.html#/fun-zone/kanban`;
  - stranica se učitava u okvir (`iframe`) ispod zaglavlja i menija stranice;
  - iznad nje je traka sa putanjom (Početna / Student Fun Zone / Kanban ploča), strelicama za prethodnu i sljedeću stranicu, padajućim izborom, dugmetom za ponovno učitavanje i prikazom preko cijelog ekrana.
- **Zaštita od otvaranja izvan okvira:** ako neko direktno otvori npr. `kanban.html`, skripta `embed.js` ga automatski prebaci na `index.html#/fun-zone/kanban`, pa se stranica ipak prikaže unutar okvira.
- **Samo jedan `index.html`:** sve ostale stranice su preimenovane (tabela iznad).

## Zadatak 5 – vlastiti stil i funkcionalnost

Stranica ne kopira ni rješenje sa vježbi ni originalnu stranicu. Sadržaj (programi, kontakt, novosti) preuzet je sa ipi-akademija.ba, a izbačeni su suvišni dijelovi: cookie banner, brojač posjeta, logotipi bez naziva i ponovljeni linkovi.

**Stil**
- jedan sistem boja u CSS varijablama (`--primary`, `--navy`, `--bg`…), isti na stranici i u svih 6 Fun Zone stranica (`fun-zone/zajednicko/tema.css`);
- isti font, dugmad, kartice, modali i pozadina na svim stranicama;
- vlastiti logo (SVG u kodu) i ilustracija sa kodom na naslovnoj, napravljena samo HTML-om i CSS-om;
- **bez emojija** – sve ikonice su vlastiti SVG crteži u istom linijskom stilu (`js/ikone.js`):
  - u HTML-u se pišu kao `<i data-i="mail"></i>`, a skripta ih pretvori u SVG;
  - u JavaScriptu se koristi `ikona("mail")`;
  - u 3D akvarijumu se iste ikonice crtaju direktno na canvas (Path2D): oznake zona, stanje ribe (gladna, bježi, u borbi) i efekti.

**Funkcionalnost**
- **Ruter** bez ponovnog učitavanja stranice (`#/pocetna`, `#/studij/it`…):
  - aktivna stavka menija je označena;
  - naslov kartice u pretraživaču se mijenja;
  - stranica skroluje do traženog odjeljka (npr. određenog studijskog programa).
- **Meni:**
  - padajući podmeniji rade mišem i tastaturom;
  - na mobitelu se meni otvara dugmetom (hamburger);
  - zaglavlje ostaje na vrhu ekrana i dobije sjenu pri skrolanju.
- **Početna:** animirane brojke, kartice programa, „Zašto IPI“, najnovije vijesti i Fun Zone traka.
- **Studijski programi:** filter trogodišnji / četverogodišnji, oznaka izabranog programa.
- **Upis:** koraci upisa i česta pitanja (otvaraju se klikom).
- **Novosti:** pretraga po imenu ili temi.
- **Kontakt:** forma sa provjerom unosa, šalje poruku preko `mailto`, i link na mapu.
- Dugme „na vrh“, obavještenja i prikaz prilagođen mobitelu.

## Student Fun Zone

- **IT Bingo** (nova igra):
  - kartica 5×5 sa pojmovima iz informatike;
  - ručno ili automatsko izvlačenje;
  - polje se može označiti tek kad se pojam izvuče;
  - prepoznaje red, kolonu i dijagonalu, uz konfete i rekord u `localStorage`.
- **Web kviz** (nova igra):
  - oblasti HTML, CSS, JavaScript i Mješovito;
  - tajmer od 20 sekundi;
  - objašnjenje nakon svakog odgovora;
  - rezultat sa pregledom odgovora i rekordima po oblasti;
  - odgovaranje tasterima 1–4.
- **Whiteboard, Vision Board, Kanban:** vježbe sa dugmadima „Snimi kao PDF“ i „Pošalji mailom“ (pop-up sa poljem za email i dugmadima „Pošalji“ i „Poništi“).
- **3D Akvarijum:**
  - vlastiti 3D engine na `<canvas>`;
  - 6 oblika akvarijuma, LED lampa i polica sa hranom;
  - 10 vrsta riba sa zonama staništa, borbama i uginućem;
  - drag & drop, PNG/PDF, mail i čuvanje u `localStorage`.

## Izvori

- **Sadržaj:** studijski programi, kontakt podaci i obavještenja o odbranama preuzeti su sa službene stranice https://ipi-akademija.ba.
- **html2canvas** 1.4.1 – Niklas von Hertzen, MIT licenca – https://html2canvas.hertzen.com (učitano sa cdnjs.com)
- **jsPDF** 2.5.1 – MIT licenca – https://github.com/parallax/jsPDF (učitano sa cdnjs.com)
- **Grafike** – logo, ribe, biljke, dekor i tegle na polici su vlastiti SVG crteži u kodu. 3D engine akvarijuma je vlastiti kod, bez 3D biblioteka.
- **Ikonice** – vlastiti set SVG ikonica (`js/ikone.js`), bez emojija i bez vanjskih biblioteka ikonica.
- **Slike na Vision Boardu i `marker.png`** – materijali iz laboratorijskih vježbi.
