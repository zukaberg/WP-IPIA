# IPI Akademija – Student Fun Zone

Projekat 1 iz Web programiranja, IPI Akademija Tuzla, 2026/2027.
Adnan (Nedim) Zukić

Napravio sam svoju verziju stranice IPI Akademije i dodao meni **Student Fun Zone**. U njemu su Bingo i Kviz, vježbe sa laboratorijskih (Whiteboard, Vision Board i Kanban) i nova stranica Akvarijum, koja je glavni dio zadatka.

Sve je urađeno u HTML-u, CSS-u i JavaScriptu, bez frameworka. Za PDF i slike sam koristio jsPDF i html2canvas, koje smo smjeli koristiti.

---

## Pokretanje

1. Skineš projekat (Code → Download ZIP) ili ga kloniraš:
   ```
   git clone https://github.com/zukaberg/WP-IPIA.git
   ```
2. Otvoriš folder u VS Code-u.
3. Desni klik na `index.html` → **Open with Live Server**.

Ne treba ništa instalirati. Za PDF dugmad, mapu na Kontaktu i font kod Kanbana treba internet, jer se to učitava online.

---

## Kako je složeno

Smije biti samo jedan `index.html`, pa sam ostale stranice preimenovao i ubacio u folder `fun-zone`. Sve se otvara unutar glavne stranice.

```
index.html          glavna stranica
css/stil.css        izgled
js/app.js           meni i otvaranje Fun Zone stranica
js/ikone.js         ikonice
img/                logo
fun-zone/
  zajednicko/       ono što koriste sve stranice (boje, kontrole...)
  bingo/            bingo.html
  kviz/             kviz.html
  whiteboard/       whiteboard.html
  visionboard/      visionboard.html
  kanban/           kanban.html
  akvarijum/        akvarijum.html
  akvarijum3d/      akvarijum3d.html (bonus)
```

Vježbe su prije imale svoje `index.html`, a sad se zovu `whiteboard.html`, `visionboard.html` i `kanban.html`.

---

## Šta ima

### Stranica
- Početna, O nama, Studijski programi, Upis, Novosti i Kontakt.
- U meniju Student Fun Zone su sve stranice i otvaraju se unutar sajta, ispod menija.
- Ako neko otvori npr. `kanban.html` direktno, vrati ga na glavnu stranicu.
- Tamna tema, kontakt forma i mapa.

### Akvarijum
- 10 vrsta riba, plus meduza, morski konjic, hobotnica i rak.
- Trava, alge, koral, kamenje, školjka, zvijezda, dvorac, sanduk s blagom, morska spužva, potopljeni brod i pijesak na dnu.
- Ribe i dekoracije prevlačiš mišem u akvarijum i premještaš ih, a brišeš ih u kantu, na X ili tasterom Delete.
- Boja vode i pozadina se mogu mijenjati.
- Dugmad **Snimi kao PNG** i **Snimi kao PDF**.

Bonus:
- Svaka riba ima svoju zonu (površina, sredina, dno) i tu pliva. Ako je staviš u pogrešnu zonu, vrati se.
- Ribe plivaju, idu mjehurići, a ribe možeš nahraniti (dugme ili dupli klik na vodu).
- Akvarijum se sam čuva u localStorage.
- Dodao sam još par svojih ideja: ribe ogladne i ako ih ne hraniš, uginu, a neke se tuku (npr. dva borca). Ima i noć, imena riba i dugme „Iznenadi me“.

### Vježbe
- Whiteboard, Vision Board i Kanban imaju **Snimi kao PDF** i **Pošalji mailom** (pop-up sa poljem za mail i dugmadima Pošalji i Poništi, uzet iz Kanbana).
- Whiteboard: boje, debljina, a kod brisanja je kursor spužva.
- Vision Board: ceduljice, slike i citati koje pomjeraš po ploči.
- Kanban: zadaci se prevlače kroz kolone, a ploča može izgledati i kao ručno nacrtana.

### Igre
- **Bingo**: izvlače se IT pojmovi, označavaš ih na kartici dok ne složiš liniju.
- **Kviz**: pitanja iz HTML-a, CSS-a i JavaScripta, 20 sekundi po pitanju.

### 3D akvarijum (bonus)
Dodatno sam napravio i 3D verziju akvarijuma, uz pomoć AI alata Claude Code. Može se birati oblik akvarijuma, ima LED lampu i policu sa hranom, a hobotnica pušta tintu kad se uplaši.

---

## Korištenje

- **Fun Zone**: klikni Student Fun Zone u meniju i izaberi stranicu.
- **Akvarijum**: povuci ribu ili biljku sa lijeve strane u vodu. Kad klikneš ribu, desno vidiš njene podatke i možeš joj promijeniti ime i veličinu. Gore su boje vode, noć, zone, imena i dugmad za hranu i snimanje.
- **3D akvarijum**: isto kao obični, samo što povlačenjem po praznom dijelu okrećeš kameru, a točkićem zumiraš.
- **Whiteboard**: izabereš boju i crtaš. Spužva briše, Čista ploča obriše sve.
- **Vision Board**: Post It, Slika i Citat dodaju stvari na ploču.
- **Kanban**: Dodaj zadatak, pa ga prevlačiš kroz kolone.
- **PDF i mail**: ikone na vrhu svake vježbe. Mail ne može sam dodati prilog, pa se PDF skine da ga dodaš ručno.

---

## Izvori

- jsPDF – https://github.com/parallax/jsPDF
- html2canvas – https://html2canvas.hertzen.com
- Ribe, biljke, dekoracije i ikonice sam nacrtao kao SVG u kodu.
- Logo – službeni logo IPI Akademije.
- Podaci o programima i kontakt – https://ipi-akademija.ba
- Slike na Vision Boardu i marker na Whiteboardu – sa vježbi.
- Mapa – Google Maps.
- Font kod Kanbana – Patrick Hand, Google Fonts.
- 3D akvarijum (bonus) – urađen uz pomoć Claude Code (AI alat).