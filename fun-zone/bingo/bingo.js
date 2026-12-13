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
  finished = false;
  drawBtn.disabled = false;
  ballEl.querySelector("span").textContent = "?";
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
    s.textContent = t;
    historyEl.appendChild(s);
  });
}

function setMessage(text, isError) {
  messageEl.textContent = text;
  messageEl.classList.toggle("error", !!isError);
}

// ====== Izvlacenje ======
function draw() {
  if (finished) return;
  if (!pool.length) {
    setMessage("Svi pojmovi su izvučeni. Klikni 'Nova kartica' za novu igru.");
    stopAuto();
    drawBtn.disabled = true;
    return;
  }
  const term = pool.pop();
  drawn.push(term);
  const span = ballEl.querySelector("span");
  span.textContent = term;
  ballEl.classList.remove("roll");
  void ballEl.offsetWidth;            // ponovo pokreni animaciju
  ballEl.classList.add("roll");
  const onCard = card.some((c) => c.term === term);
  setMessage(onCard ? "Imaš „" + term + "“ na kartici – označi ga!" : "„" + term + "“ nije na tvojoj kartici.");
  renderCard();
  renderHistory();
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
