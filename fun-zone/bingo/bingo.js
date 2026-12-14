// ======================================================================
//  IT BINGO – logika igre
// ======================================================================

// Pojmovi iz svijeta informatike (40)
const TERMS = [
  "HTML", "CSS", "JavaScript", "API", "Bug", "Git", "Commit", "Server",
  "Baza podataka", "SQL", "Algoritam", "Petlja", "Varijabla", "Funkcija", "Niz", "Objekat",
  "Klasa", "Debug", "Frontend", "Backend", "Cloud", "Router", "IP adresa", "DNS",
  "HTTP", "Kolačić", "Lozinka", "Firewall", "Piksel", "Responsive", "Framework", "Kompajler",
  "Linux", "Python", "Java", "Excel", "Wi-Fi", "Bajt", "Hosting", "Domena"
];

const RECORD_KEY = "ipi_bingo_rekord";

// Boje kugli po slovima B-I-N-G-O (kao na pravom bingu)
const BALLS = {
  B: { base: "#2e86de", light: "#d6eaff", dark: "#1b4f8a" },
  I: { base: "#e74c3c", light: "#ffd9d4", dark: "#922b21" },
  N: { base: "#8e44ad", light: "#ecd9f5", dark: "#5b2c6f" },
  G: { base: "#27ae60", light: "#d4f5e1", dark: "#1a6e3d" },
  O: { base: "#f39c12", light: "#ffeccc", dark: "#a65f00" }
};
const LETTERS = ["B", "I", "N", "G", "O"];
const termLetter = {};       // pojam -> slovo (kolona na kartici ili nasumicno)

// ====== DOM ======
const cardEl = document.getElementById("card");
const ballEl = document.getElementById("ball");
const historyEl = document.getElementById("history");
const messageEl = document.getElementById("message");
const drawBtn = document.getElementById("drawBtn");
const autoBtn = document.getElementById("autoBtn");
const winModal = document.getElementById("winModal");

// ====== Stanje igre ======
let card = [];        // 25 polja: { term, marked, free }
let pool = [];        // pojmovi koji jos nisu izvuceni
let drawn = [];       // izvuceni pojmovi
let finished = false;
let autoTimer = null;

document.getElementById("totalCount").textContent = TERMS.length;

// Mijesanje niza (Fisher–Yates)
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ====== Nova igra ======
function newGame() {
  stopAuto();
  const terms = shuffle(TERMS).slice(0, 24);
  card = [];
  for (let i = 0; i < 25; i++) {
    if (i === 12) card.push({ term: "IPI", marked: true, free: true });   // sredina je besplatna
    else card.push({ term: terms.shift(), marked: false, free: false });
  }
  pool = shuffle(TERMS);
  drawn = [];
  // slovo pojma = kolona u kojoj je na kartici; ostali pojmovi dobiju nasumicno slovo
  TERMS.forEach((t) => (termLetter[t] = LETTERS[Math.floor(Math.random() * 5)]));
  card.forEach((c, i) => { if (!c.free) termLetter[c.term] = LETTERS[i % 5]; });
  setBall("?", null);
  buildDrum();
  finished = false;
  drawBtn.disabled = false;
  setMessage("Sretno! Treba ti pun red, kolona ili dijagonala.");
  renderCard();
  renderHistory();
  showRecord();
}

function renderCard() {
  cardEl.innerHTML = "";
  card.forEach((c, i) => {
    const cell = document.createElement("div");
    cell.className = "cell" + (c.free ? " free" : "") + (c.marked ? " marked" : "") +
      (!c.marked && drawn.includes(c.term) ? " available" : "");
    if (c.free) cell.innerHTML = ikona("star") + "<span>IPI</span>";
    else cell.textContent = c.term;
    cell.addEventListener("click", () => markCell(i, cell));
    cardEl.appendChild(cell);
  });
}

function renderHistory() {
  document.getElementById("drawnCount").textContent = drawn.length;
  historyEl.innerHTML = "";
  drawn.slice().reverse().forEach((t) => {
    const s = document.createElement("span");
    const L = termLetter[t];
    s.style.setProperty("--c", BALLS[L].base);
    s.innerHTML = "<i>" + L + "</i>";
    s.appendChild(document.createTextNode(t));
    historyEl.appendChild(s);
  });
}

function setMessage(text, isError) {
  messageEl.textContent = text;
  messageEl.classList.toggle("error", !!isError);
}

// ====== Kugla i bubanj ======
function setBall(text, letter) {
  const col = letter ? BALLS[letter] : { base: "#3498db", light: "#d6ecfa", dark: "#217dbb" };
  ballEl.style.setProperty("--ball", col.base);
  ballEl.style.setProperty("--ball-light", col.light);
  ballEl.style.setProperty("--ball-dark", col.dark);
  ballEl.innerHTML = (letter ? '<b class="letter">' + letter + "</b>" : "") + "<span></span>";
  ballEl.querySelector("span").textContent = text;
}

function buildDrum() {
  const drum = document.getElementById("drum");
  drum.innerHTML = "";
  for (let i = 0; i < 16; i++) {
    const m = document.createElement("div");
    m.className = "mini";
    m.style.setProperty("--c", BALLS[LETTERS[i % 5]].base);
    m.style.left = 8 + Math.random() * 160 + "px";
    m.style.top = 40 + Math.random() * 40 + "px";
    m.style.setProperty("--dx", (Math.random() * 60 - 30).toFixed(0) + "px");
    m.style.setProperty("--dy", (10 + Math.random() * 30).toFixed(0) + "px");
    m.style.animationDelay = -Math.random() * 2.4 + "s";
    drum.appendChild(m);
  }
}

// ====== Izvlacenje ======
let shuffling = false;

function draw() {
  if (finished || shuffling) return;
  if (!pool.length) {
    setMessage("Svi pojmovi su izvučeni. Klikni 'Nova kartica' za novu igru.");
    stopAuto();
    drawBtn.disabled = true;
    return;
  }
  const term = pool.pop();
  const drum = document.getElementById("drum");

  // kratko "mijesanje": kugla mijenja boje i pojmove, bubanj se vrti brze
  shuffling = true;
  drum.classList.add("spinning");
  ballEl.classList.remove("roll");
  ballEl.classList.add("shuffling");
  let steps = 0;
  const timer = setInterval(() => {
    const L = LETTERS[steps % 5];
    setBall(TERMS[Math.floor(Math.random() * TERMS.length)], L);
    steps++;
    if (steps < 9) return;
    clearInterval(timer);

    // konacna kugla
    shuffling = false;
    drum.classList.remove("spinning");
    ballEl.classList.remove("shuffling");
    drawn.push(term);
    setBall(term, termLetter[term]);
    void ballEl.offsetWidth;            // ponovo pokreni animaciju
    ballEl.classList.add("roll");
    const onCard = card.some((c) => c.term === term);
    setMessage(onCard ? "Imaš „" + term + "“ na kartici – označi ga!" : "„" + term + "“ nije na tvojoj kartici.");
    renderCard();
    renderHistory();
  }, 70);
}

// ====== Oznacavanje polja ======
function markCell(i, cell) {
  const c = card[i];
  if (finished || c.free || c.marked) return;
  if (!drawn.includes(c.term)) {
    cell.classList.remove("shake");
    void cell.offsetWidth;
    cell.classList.add("shake");
    setMessage("Pojam „" + c.term + "“ još nije izvučen!", true);
    return;
  }
  c.marked = true;
  renderCard();
  checkBingo();
}

// Sve moguce pobjednicke linije: 5 redova, 5 kolona, 2 dijagonale
function lines() {
  const L = [];
  for (let r = 0; r < 5; r++) L.push([0, 1, 2, 3, 4].map((c) => r * 5 + c));
  for (let c = 0; c < 5; c++) L.push([0, 1, 2, 3, 4].map((r) => r * 5 + c));
  L.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20]);
  return L;
}

function checkBingo() {
  const win = lines().find((line) => line.every((i) => card[i].marked));
  if (!win) return;
  finished = true;
  stopAuto();
  drawBtn.disabled = true;
  const cells = cardEl.querySelectorAll(".cell");
  win.forEach((i) => cells[i].classList.add("win"));

  // rekord = najmanje izvlacenja do bingo-a
  let record = Number(localStorage.getItem(RECORD_KEY)) || 0;
  const isRecord = !record || drawn.length < record;
  if (isRecord) localStorage.setItem(RECORD_KEY, drawn.length);
  showRecord();

  document.getElementById("winText").textContent =
    "Bingo nakon " + drawn.length + " izvučenih pojmova." + (isRecord ? " Novi rekord!" : "");
  winModal.style.display = "block";
  setMessage("BINGO!");
  confetti();
}

function showRecord() {
  const r = localStorage.getItem(RECORD_KEY);
  document.getElementById("record").textContent = r ? r + " izvlačenja" : "—";
}

// ====== Automatsko izvlacenje ======
function stopAuto() {
  clearInterval(autoTimer);
  autoTimer = null;
  autoBtn.classList.remove("on");
  autoBtn.innerHTML = ikona("play") + " Automatski";
}

autoBtn.addEventListener("click", () => {
  if (autoTimer) return stopAuto();
  if (finished) return;
  draw();
  autoTimer = setInterval(draw, 2500);
  autoBtn.classList.add("on");
  autoBtn.innerHTML = ikona("pause") + " Zaustavi";
});

// ====== Konfete ======
function confetti() {
  const box = document.getElementById("confetti");
  const colors = ["#3498db", "#27ae60", "#f39c12", "#e74c3c", "#9b59b6", "#0f2740"];
  for (let i = 0; i < 90; i++) {
    const c = document.createElement("div");
    c.className = "confetti";
    c.style.left = Math.random() * 100 + "%";
    c.style.background = colors[i % colors.length];
    c.style.animationDuration = 1.8 + Math.random() * 1.6 + "s";
    c.style.animationDelay = Math.random() * 0.5 + "s";
    box.appendChild(c);
    setTimeout(() => c.remove(), 4000);
  }
}

// ====== Dugmad ======
drawBtn.addEventListener("click", draw);
document.getElementById("newBtn").addEventListener("click", newGame);
document.getElementById("playAgain").addEventListener("click", () => {
  winModal.style.display = "none";
  newGame();
});
document.getElementById("closeWin").addEventListener("click", () => (winModal.style.display = "none"));
window.addEventListener("click", (e) => {
  if (e.target === winModal) winModal.style.display = "none";
});
document.addEventListener("keydown", (e) => {
  if (e.key === " " && document.activeElement === document.body) {
    e.preventDefault();
    draw();
  }
});

newGame();
