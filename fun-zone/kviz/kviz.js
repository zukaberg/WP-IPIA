// ======================================================================
//  WEB KVIZ – pitanja i logika
//  a = ponuđeni odgovori, c = indeks tačnog odgovora, e = objašnjenje
// ======================================================================

const QUESTIONS = {
  html: [
    { q: "Šta znači skraćenica HTML?", a: ["HyperText Markup Language", "Hyper Transfer Markup Language", "HighText Machine Language", "Hyperlink and Text Markup Language"], c: 0, e: "HTML je jezik za označavanje (markup) kojim opisujemo strukturu web stranice." },
    { q: "Koji tag predstavlja naslov najvišeg nivoa?", a: ["<code>&lt;h6&gt;</code>", "<code>&lt;h1&gt;</code>", "<code>&lt;head&gt;</code>", "<code>&lt;title&gt;</code>"], c: 1, e: "Naslovi idu od <code>&lt;h1&gt;</code> (najvažniji) do <code>&lt;h6&gt;</code>. <code>&lt;title&gt;</code> je naslov kartice u pretraživaču." },
    { q: "Koji atribut daje alternativni tekst slici?", a: ["<code>title</code>", "<code>src</code>", "<code>alt</code>", "<code>desc</code>"], c: 2, e: "<code>alt</code> se prikazuje kad se slika ne učita, a čitaju ga i čitači ekrana za slijepe osobe." },
    { q: "Kojim elementom se pravi link na drugu stranicu?", a: ["<code>&lt;link&gt;</code>", "<code>&lt;nav&gt;</code>", "<code>&lt;href&gt;</code>", "<code>&lt;a&gt;</code>"], c: 3, e: "Link se pravi elementom <code>&lt;a href=\"...\"&gt;</code>. Element <code>&lt;link&gt;</code> služi za povezivanje CSS fajla." },
    { q: "Koji tag pravi numerisanu (uređenu) listu?", a: ["<code>&lt;ol&gt;</code>", "<code>&lt;ul&gt;</code>", "<code>&lt;li&gt;</code>", "<code>&lt;dl&gt;</code>"], c: 0, e: "<code>&lt;ol&gt;</code> (ordered list) numeriše stavke, a <code>&lt;ul&gt;</code> pravi listu sa tačkicama." },
    { q: "Gdje se obično stavlja <code>&lt;meta charset=\"UTF-8\"&gt;</code>?", a: ["Na kraj <code>&lt;body&gt;</code>", "U <code>&lt;head&gt;</code>", "U <code>&lt;footer&gt;</code>", "Iza <code>&lt;/html&gt;</code>"], c: 1, e: "Meta podaci o stranici, uključujući kodiranje znakova, idu u <code>&lt;head&gt;</code>." },
    { q: "Koji tip polja u formi provjerava da li je unesena email adresa?", a: ["<code>type=\"text\"</code>", "<code>type=\"mail\"</code>", "<code>type=\"email\"</code>", "<code>type=\"address\"</code>"], c: 2, e: "<code>&lt;input type=\"email\"&gt;</code> provjerava format adrese, a na mobitelu otvara tastaturu sa znakom @." },
    { q: "Koji semantički element je namijenjen glavnoj navigaciji?", a: ["<code>&lt;div&gt;</code>", "<code>&lt;aside&gt;</code>", "<code>&lt;span&gt;</code>", "<code>&lt;nav&gt;</code>"], c: 3, e: "<code>&lt;nav&gt;</code> označava blok sa navigacijskim linkovima, kao što je meni ove stranice." }
  ],
  css: [
    { q: "Šta znači skraćenica CSS?", a: ["Computer Style Sheets", "Cascading Style Sheets", "Creative Style System", "Colorful Style Sheets"], c: 1, e: "CSS (Cascading Style Sheets) određuje izgled stranice: boje, fontove, raspored…" },
    { q: "Kojim svojstvom se mijenja boja teksta?", a: ["<code>color</code>", "<code>font-color</code>", "<code>text-color</code>", "<code>background</code>"], c: 0, e: "Boja teksta je <code>color</code>, a boja pozadine <code>background-color</code>." },
    { q: "Koji selektor bira element sa <code>id=\"meni\"</code>?", a: ["<code>.meni</code>", "<code>meni</code>", "<code>#meni</code>", "<code>*meni</code>"], c: 2, e: "<code>#</code> bira po id-u, a <code>.</code> po klasi." },
    { q: "Koja vrijednost svojstva <code>display</code> uključuje Flexbox raspored?", a: ["<code>block</code>", "<code>inline</code>", "<code>float</code>", "<code>flex</code>"], c: 3, e: "<code>display: flex</code> slaže djecu elementa u red ili kolonu i lako ih poravnava." },
    { q: "Kojim svojstvom se prave zaobljeni uglovi?", a: ["<code>border-radius</code>", "<code>corner</code>", "<code>border-round</code>", "<code>radius</code>"], c: 0, e: "Npr. <code>border-radius: 12px</code>, a sa <code>50%</code> se dobije krug." },
    { q: "Jedinica <code>rem</code> je relativna u odnosu na…", a: ["širinu ekrana", "veličinu fonta korijenskog (<code>html</code>) elementa", "veličinu fonta roditelja", "visinu ekrana"], c: 1, e: "<code>rem</code> zavisi od fonta elementa <code>html</code>, <code>em</code> od fonta roditelja, a <code>vw</code>/<code>vh</code> od veličine ekrana." },
    { q: "Kojim pravilom se pišu stilovi samo za određene veličine ekrana?", a: ["<code>@screen</code>", "<code>@import</code>", "<code>@media</code>", "<code>@font-face</code>"], c: 2, e: "Npr. <code>@media (max-width: 700px) { ... }</code>. Na tome se zasniva responzivni dizajn." },
    { q: "Kako se ispravno definiše CSS varijabla?", a: ["<code>$boja: plava;</code>", "<code>@boja: plava;</code>", "<code>var-boja: plava;</code>", "<code>--boja: plava;</code>"], c: 3, e: "CSS varijable počinju sa dvije crtice, a koriste se sa <code>var(--boja)</code>. Ova stranica tako čuva svoje boje." }
  ],
  js: [
    { q: "Kojom ključnom riječi se deklariše vrijednost koja se ne može ponovo dodijeliti?", a: ["<code>const</code>", "<code>let</code>", "<code>var</code>", "<code>static</code>"], c: 0, e: "<code>const</code> se ne može ponovo dodijeliti, a <code>let</code> može." },
    { q: "Šta vraća <code>typeof []</code>?", a: ["<code>\"array\"</code>", "<code>\"object\"</code>", "<code>\"list\"</code>", "<code>\"undefined\"</code>"], c: 1, e: "Nizovi su u JavaScriptu objekti. Za provjeru da li je nešto niz koristi se <code>Array.isArray()</code>." },
    { q: "Koja metoda dodaje element na kraj niza?", a: ["<code>pop()</code>", "<code>shift()</code>", "<code>push()</code>", "<code>unshift()</code>"], c: 2, e: "<code>push()</code> dodaje na kraj, <code>pop()</code> uklanja sa kraja, a <code>unshift()</code> dodaje na početak." },
    { q: "Koji je rezultat izraza <code>\"5\" + 2</code>?", a: ["<code>7</code>", "<code>NaN</code>", "Greška", "<code>\"52\"</code>"], c: 3, e: "Kad je jedan operand tekst, <code>+</code> spaja tekst, pa je rezultat <code>\"52\"</code>." },
    { q: "Kojom metodom se dohvata element po njegovom id-u?", a: ["<code>document.getElementById()</code>", "<code>document.querySelectorAll()</code>", "<code>document.getElementsByClass()</code>", "<code>document.getById()</code>"], c: 0, e: "<code>getElementById(\"meni\")</code> vraća jedan element, a isto radi i <code>querySelector(\"#meni\")</code>." },
    { q: "Koji operator provjerava jednakost bez pretvaranja tipova?", a: ["<code>==</code>", "<code>===</code>", "<code>=</code>", "<code>!=</code>"], c: 1, e: "<code>===</code> poredi i vrijednost i tip: <code>5 === \"5\"</code> je <code>false</code>, a <code>5 == \"5\"</code> je <code>true</code>." },
    { q: "Kojom metodom se elementu dodaje reakcija na klik?", a: ["<code>onEvent()</code>", "<code>attachListener()</code>", "<code>addEventListener()</code>", "<code>listen()</code>"], c: 2, e: "Npr. <code>dugme.addEventListener(\"click\", funkcija)</code>." },
    { q: "Gdje pretraživač trajno čuva podatke stranice i nakon zatvaranja kartice?", a: ["<code>sessionStorage</code>", "<code>window.cache</code>", "<code>document.memory</code>", "<code>localStorage</code>"], c: 3, e: "<code>localStorage</code> ostaje sačuvan, a <code>sessionStorage</code> se briše kad se kartica zatvori. Tako Akvarijum i Bingo pamte stanje i rekorde." }
  ]
};

const CATEGORIES = [
  { key: "html", name: "HTML", desc: "Struktura stranice", color: "#e34f26" },
  { key: "css", name: "CSS", desc: "Izgled i raspored", color: "#2965f1" },
  { key: "js", name: "JavaScript", desc: "Logika i interakcija", color: "#d4a20b" },
  { key: "mix", name: "Mješovito", desc: "10 pitanja iz svih oblasti", color: "#0f2740" }
];

const TIME = 20;
const BEST_KEY = "ipi_kviz_rekordi";

// ====== DOM ======
const screens = {
  start: document.getElementById("startScreen"),
  quiz: document.getElementById("quizScreen"),
  result: document.getElementById("resultScreen")
};
const answersEl = document.getElementById("answers");
const feedbackEl = document.getElementById("feedback");
const nextBtn = document.getElementById("nextBtn");
const timerEl = document.getElementById("qTimer");

// ====== Stanje ======
let category = null;
let questions = [];
let index = 0;
let score = 0;
let log = [];          // { q, chosen, correct }
let timeLeft = TIME;
let timer = null;

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function bestScores() {
  try {
    return JSON.parse(localStorage.getItem(BEST_KEY)) || {};
  } catch (e) {
    return {};
  }
}

function show(name) {
  Object.keys(screens).forEach((k) => (screens[k].hidden = k !== name));
}

// Oznaka oblasti u kružiću: tipični znakovi jezika umjesto prva tri slova
function catBadge(key) {
  const badges = { html: "&lt;/&gt;", css: "{ }", js: "JS" };
  return badges[key] || ikona("dice");
}

// ====== Ekran sa kategorijama ======
function renderCategories() {
  const best = bestScores();
  const box = document.getElementById("categories");
  box.innerHTML = "";
  CATEGORIES.forEach((cat) => {
    const count = cat.key === "mix" ? 10 : QUESTIONS[cat.key].length;
    const div = document.createElement("div");
    div.className = "category";
    div.innerHTML =
      '<div class="icon" style="background:' + cat.color + '">' + catBadge(cat.key) + "</div>" +
      "<div><b>" + cat.name + "</b><small>" + cat.desc + " · " + count + " pitanja" +
      (best[cat.key] != null ? " · rekord " + best[cat.key] + "/" + count : "") + "</small></div>";
    div.addEventListener("click", () => startQuiz(cat.key));
    box.appendChild(div);
  });
}

// ====== Pokretanje kviza ======
function startQuiz(key) {
  category = key;
  if (key === "mix") {
    const all = [].concat(QUESTIONS.html, QUESTIONS.css, QUESTIONS.js);
    questions = shuffle(all).slice(0, 10);
  } else {
    questions = shuffle(QUESTIONS[key]);
  }
  // izmijesaj i ponudjene odgovore (tacan odgovor pratimo preko teksta)
  questions = questions.map((q) => {
    const order = shuffle([0, 1, 2, 3]);
    return { q: q.q, e: q.e, a: order.map((i) => q.a[i]), c: order.indexOf(q.c) };
  });
  index = 0;
  score = 0;
  log = [];
  document.getElementById("qCategory").textContent = CATEGORIES.find((c) => c.key === key).name;
  show("quiz");
  showQuestion();
}

function showQuestion() {
  const q = questions[index];
  document.getElementById("qCounter").textContent = "Pitanje " + (index + 1) + " / " + questions.length;
  document.getElementById("qProgress").style.width = (index / questions.length) * 100 + "%";
  document.getElementById("qText").innerHTML = q.q;
  feedbackEl.hidden = true;
  nextBtn.hidden = true;
  answersEl.innerHTML = "";
  q.a.forEach((text, i) => {
    const btn = document.createElement("button");
    btn.className = "answer";
    btn.innerHTML = '<span class="letter">' + "ABCD"[i] + "</span><span>" + text + "</span>";
    btn.addEventListener("click", () => answer(i));
    answersEl.appendChild(btn);
  });
  startTimer();
}

// ====== Tajmer ======
function startTimer() {
  clearInterval(timer);
  const on = document.getElementById("timerToggle").checked;
  timerEl.classList.toggle("off", !on);
  if (!on) return;
  timeLeft = TIME;
  updateTimer();
  timer = setInterval(() => {
    timeLeft--;
    updateTimer();
    if (timeLeft <= 0) answer(-1);         // isteklo vrijeme
  }, 1000);
}

function updateTimer() {
  timerEl.textContent = timeLeft;
  timerEl.classList.toggle("low", timeLeft <= 5);
}

// ====== Odgovor ======
function answer(chosen) {
  clearInterval(timer);
  const q = questions[index];
  const buttons = answersEl.querySelectorAll(".answer");
  if (buttons[0].disabled) return;          // vec odgovoreno
  buttons.forEach((b, i) => {
    b.disabled = true;
    if (i === q.c) b.classList.add("correct");
    else if (i === chosen) b.classList.add("wrong");
  });
  const ok = chosen === q.c;
  if (ok) score++;
  log.push({ q: q.q, chosen: chosen >= 0 ? q.a[chosen] : null, correct: q.a[q.c], ok: ok });

  feedbackEl.hidden = false;
  feedbackEl.className = "feedback " + (ok ? "good" : "bad");
  feedbackEl.innerHTML = (ok ? ikona("check") + " <b>Tačno!</b> " : chosen < 0 ? ikona("timer") + " <b>Isteklo je vrijeme.</b> " : ikona("x") + " <b>Netačno.</b> ") + q.e;
  nextBtn.hidden = false;
  nextBtn.innerHTML = index === questions.length - 1 ? ikona("trophy") + " Rezultat" : "Dalje " + ikona("arrow-right");
  nextBtn.focus();
}

nextBtn.addEventListener("click", () => {
  index++;
  if (index < questions.length) showQuestion();
  else showResult();
});

// ====== Rezultat ======
function showResult() {
  clearInterval(timer);
  document.getElementById("qProgress").style.width = "100%";
  const total = questions.length;
  const pct = Math.round((score / total) * 100);
  const best = bestScores();
  const isRecord = best[category] == null || score > best[category];
  if (isRecord) {
    best[category] = score;
    localStorage.setItem(BEST_KEY, JSON.stringify(best));
  }

  let icon = "book", title = "Vrijedi ponoviti gradivo";
  if (pct === 100) { icon = "trophy"; title = "Savršeno – sve tačno!"; }
  else if (pct >= 75) { icon = "award"; title = "Odlično!"; }
  else if (pct >= 50) { icon = "check"; title = "Dobro, ali može i bolje"; }

  document.getElementById("resultEmoji").innerHTML = ikona(icon);
  document.getElementById("resultTitle").textContent = title;
  document.querySelector(".score-ring").style.setProperty("--p", pct);
  document.getElementById("resultScore").textContent = score + "/" + total;
  document.getElementById("resultText").textContent =
    "Tačnih odgovora: " + pct + "%." + (isRecord ? " Novi lični rekord za ovu oblast!" : " Rekord: " + best[category] + "/" + total + ".");

  const review = document.getElementById("review");
  review.innerHTML = "";
  log.forEach((l) => {
    const li = document.createElement("li");
    li.innerHTML = l.q + "<br>" +
      (l.ok
        ? '<span class="ok">' + ikona("check") + " " + l.correct + "</span>"
        : '<span class="no">' + ikona("x") + " " + (l.chosen || "bez odgovora") + "</span> · tačno: " + l.correct);
    review.appendChild(li);
  });
  show("result");
}

// ====== Dugmad ======
document.getElementById("quitBtn").addEventListener("click", () => {
  clearInterval(timer);
  renderCategories();
  show("start");
});
document.getElementById("againBtn").addEventListener("click", () => startQuiz(category));
document.getElementById("menuBtn").addEventListener("click", () => {
  renderCategories();
  show("start");
});

// Tasteri 1–4 ili A–D za brzi odgovor (Enter radi sam jer je dugme "Dalje" u fokusu)
document.addEventListener("keydown", (e) => {
  if (screens.quiz.hidden) return;
  const map = { "1": 0, "2": 1, "3": 2, "4": 3, a: 0, b: 1, c: 2, d: 3 };
  const k = e.key.toLowerCase();
  if (k in map && !answersEl.querySelector(".answer").disabled) answer(map[k]);
});

renderCategories();
show("start");
