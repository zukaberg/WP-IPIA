// ======================================================================
//  IPI AKADEMIJA – glavni JavaScript (okvir stranice)
//  - podaci o programima, novostima i Fun Zone aplikacijama
//  - ruter: adrese oblika #/novosti, #/studij/it, #/fun-zone/kanban
//  - sve Fun Zone stranice se otvaraju UNUTAR ovog okvira (iframe)
// ======================================================================

// ====== PODACI ======
const PROGRAMS = [
  {
    id: "it", years: 3, ects: 180, icon: "monitor", name: "Informacione tehnologije",
    short: "Programiranje, baze podataka, mreže i web razvoj – temelj za posao u IT industriji.",
    topics: ["Programiranje", "Web programiranje", "Baze podataka", "Računarske mreže", "Operativni sistemi", "Sigurnost informacionih sistema"]
  },
  {
    id: "tk", years: 3, ects: 180, icon: "megaphone", name: "Tržišne komunikacije",
    short: "Marketing, odnosi s javnošću i digitalne komunikacije uz podršku savremenih alata.",
    topics: ["Marketing", "Odnosi s javnošću", "Digitalni marketing", "Društvene mreže", "Istraživanje tržišta", "Poslovna komunikacija"]
  },
  {
    id: "spim", years: 3, ects: 180, icon: "chart", name: "Savremeno poslovanje i informatički menadžment",
    short: "Spoj poslovanja, menadžmenta i informatike za vođenje projekata i timova.",
    topics: ["Menadžment", "Poslovna informatika", "Upravljanje projektima", "Elektronsko poslovanje", "Računovodstvo i finansije", "Poslovno odlučivanje"]
  },
  {
    id: "ir", years: 4, ects: 240, icon: "cpu", name: "Informatika i računarstvo",
    short: "Četverogodišnji studij za one koji žele ići dublje u informatiku i razvoj softvera.",
    topics: ["Algoritmi i strukture podataka", "Softversko inženjerstvo", "Razvoj aplikacija", "Računarske mreže", "Baze podataka", "Vještačka inteligencija"]
  }
];

const FEATURES = [
  { icon: "gear", title: "Praktična nastava", text: "Nastava je usmjerena na stvarne zadatke – učiš radeći, a ne samo slušajući." },
  { icon: "briefcase", title: "Obavezna stručna praksa", text: "Iskustvo u stvarnom radnom okruženju stičeš već tokom studija." },
  { icon: "trending", title: "Priprema za karijeru", text: "Programi prate potrebe poslodavaca, kako bi nakon studija bio spreman za posao." },
  { icon: "cap", title: "Bolonjski sistem", text: "Studij od 180 ili 240 ECTS bodova, uporediv sa studijima u Evropi." },
  { icon: "monitor", title: "Informatika u svakom programu", text: "Bilo da biraš IT, komunikacije ili poslovanje – digitalne vještine su uvijek dio studija." },
  { icon: "gamepad", title: "Student Fun Zone", text: "Igre i interaktivne vježbe iz web programiranja, direktno na stranici akademije." }
];

// Novosti (obavještenja o odbranama završnih radova)
const NEWS = [
  { date: "2026-12-11", time: "10:00", name: "Ibrić Nermina", topic: "Sigurnost informacionih sistema u elektronskom poslovanju" },
  { date: "2026-12-07", time: "15:30", name: "Midarić Danijel", topic: "Prioritizacija mrežnog saobraćaja u SDN mrežama" },
  { date: "2026-12-04", time: "10:00", name: "Aličić Fatima", topic: "Etika softverskog inženjerstva u sistemima vještačke inteligencije" },
  { date: "2026-12-02", time: "09:00", name: "Kapetanović Dženita", topic: "Digitalna transformacija javnih usluga" }
];

// Fun Zone aplikacije – sve se otvaraju unutar okvira
const FUN = [
  { id: "bingo", name: "IT Bingo", icon: "grid", src: "fun-zone/bingo/bingo.html", color: "#fdebd0", group: "Igra",
    desc: "Izvlači pojmove iz informatike i prvi popuni red, kolonu ili dijagonalu." },
  { id: "kviz", name: "Web kviz", icon: "bulb", src: "fun-zone/kviz/kviz.html", color: "#e8daef", group: "Igra",
    desc: "Pitanja iz HTML-a, CSS-a i JavaScripta, sa tajmerom i rekordima." },
  { id: "whiteboard", name: "Whiteboard", icon: "pen", src: "fun-zone/whiteboard/whiteboard.html", color: "#d6eaf8", group: "Vježba",
    desc: "Crtaj mišem ili prstom, pa snimi crtež kao PNG ili PDF." },
  { id: "visionboard", name: "Vision Board", icon: "pin", src: "fun-zone/visionboard/visionboard.html", color: "#f6e0c4", group: "Vježba",
    desc: "Plutena ploča za bilješke, slike i citate koje možeš razmjestiti." },
  { id: "kanban", name: "Kanban ploča", icon: "columns", src: "fun-zone/kanban/kanban.html", color: "#d5f5e3", group: "Vježba",
    desc: "Organizuj zadatke kroz kolone To Do, In Progress i Done." },
  { id: "akvarijum", name: "Akvarijum", icon: "fish", src: "fun-zone/akvarijum/akvarijum.html", color: "#d1f2eb", group: "Vježba",
    desc: "Ribe po zonama staništa, biljke, dekor i pijesak – hrani ih i brini o njima." },
  { id: "akvarijum3d", name: "3D Akvarijum", icon: "cube", src: "fun-zone/akvarijum3d/akvarijum3d.html", color: "#dfe6fd", group: "Bonus",
    desc: "Dodatak: isti akvarijum u 3D – šest oblika, LED lampa, polica sa hranom i kamera." }
];

const MONTHS = ["januar", "februar", "mart", "april", "maj", "juni", "juli", "august", "septembar", "oktobar", "novembar", "decembar"];

function formatDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return d + ". " + MONTHS[m - 1] + " " + y + ".";
}

// ====== POMOĆNE FUNKCIJE ======
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove("show"), 3000);
}

function escapeHtml(s) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

// ====== ISCRTAVANJE SADRŽAJA IZ PODATAKA ======
function programCard(p) {
  return '<a class="card program-card ' + (p.years === 4 ? "four" : "") + '" href="#/studij/' + p.id + '">' +
    '<span class="tag ' + (p.years === 4 ? "four" : "") + '">' + p.years + " godine · " + p.ects + " ECTS</span>" +
    '<div class="card-icon">' + ikona(p.icon) + "</div>" +
    "<h3>" + p.name + "</h3><p>" + p.short + '</p><span class="more">Saznaj više ' + ikona("arrow-right") + "</span></a>";
}

function featureCard(f) {
  return '<div class="card hover"><div class="card-icon">' + ikona(f.icon) + "</div><h3>" + f.title + "</h3><p>" + f.text + "</p></div>";
}

function newsCard(n) {
  return '<article class="card news-card hover">' +
    '<div class="date">' + ikona("calendar") + " " + formatDate(n.date) + "</div>" +
    "<h3>Odbrana završnog rada – " + escapeHtml(n.name) + "</h3>" +
    "<p>Tema: „" + escapeHtml(n.topic) + "“</p>" +
    '<span class="when">' + ikona("clock") + " " + formatDate(n.date) + " u " + n.time + " h</span></article>";
}

function appCard(a) {
  // bonus (3D akvarijum) je široka kartica preko cijelog reda, pa je raspored simetričan (3 + 3 + 1 široka)
  return '<a class="card app-card' + (a.group === "Bonus" ? " wide" : "") + '" href="#/fun-zone/' + a.id + '">' +
    '<div class="app-top" style="background:' + a.color + '">' + ikona(a.icon) + "</div>" +
    '<div class="app-body"><span class="tag' + (a.group === "Bonus" ? " bonus" : "") + '">' + a.group + "</span><h3>" + a.name + "</h3><p>" + a.desc +
    '</p><span class="open">Otvori ' + ikona("arrow-right") + "</span></div></a>";
}

function renderContent() {
  $("#homePrograms").innerHTML = PROGRAMS.map(programCard).join("");
  $("#homeFeatures").innerHTML = FEATURES.slice(0, 3).map(featureCard).join("");
  $("#aboutFeatures").innerHTML = FEATURES.map(featureCard).join("");
  $("#homeNews").innerHTML = NEWS.slice(0, 3).map(newsCard).join("");
  $("#funGrid").innerHTML = FUN.map(appCard).join("");
  $("#funIcons").innerHTML = FUN.map((a) => a.group === "Bonus"
    ? '<a class="wide" href="#/fun-zone/' + a.id + '">' + ikona(a.icon) + "<span><b>" + a.name + "</b><small>Dodatak projektu – akvarijum u 3D</small></span><em>bonus</em></a>"
    : '<a href="#/fun-zone/' + a.id + '">' + ikona(a.icon) + a.name + "</a>").join("");
  $("#appSelect").innerHTML = FUN.map((a) => '<option value="' + a.id + '">' + a.name + "</option>").join("");
  renderPrograms("sve");
  renderNews("");
}

// Detaljna lista programa sa filterom
function renderPrograms(filter) {
  const list = PROGRAMS.filter((p) => filter === "sve" || String(p.years) === filter);
  $("#programList").innerHTML = list.map((p) =>
    '<article class="program ' + (p.years === 4 ? "four" : "") + '" id="program-' + p.id + '">' +
      '<div class="program-side"><div class="big-icon">' + ikona(p.icon) + '</div><span class="ects">' + p.ects + " ECTS</span>" +
      "<small>" + (p.years === 4 ? "četverogodišnji" : "trogodišnji") + " studij</small></div>" +
      "<div><h3>" + p.name + "</h3><p>" + p.short + "</p><ul>" + p.topics.map((t) => "<li>" + t + "</li>").join("") + "</ul>" +
      '<p style="margin-top:14px"><a href="#/upis" class="link-more">Kako se upisati ' + ikona("arrow-right") + "</a></p></div>" +
    "</article>"
  ).join("");
}

$("#programFilters").addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  $$("#programFilters .chip").forEach((c) => c.classList.toggle("active", c === chip));
  renderPrograms(chip.dataset.filter);
});

// Novosti sa pretragom
function renderNews(query) {
  const q = query.trim().toLowerCase();
  const list = NEWS.filter((n) => !q || (n.name + " " + n.topic + " " + formatDate(n.date)).toLowerCase().includes(q));
  $("#newsList").innerHTML = list.map(newsCard).join("");
  $("#newsEmpty").hidden = list.length > 0;
}

$("#newsSearch").addEventListener("input", (e) => renderNews(e.target.value));

// ====== RUTER ======
// #/pocetna, #/o-nama/vizija, #/studij/it, #/fun-zone, #/fun-zone/kanban …
const PAGES = ["pocetna", "o-nama", "studij", "upis", "novosti", "kontakt", "fun-zone"];
const frame = $("#funFrame");
const loader = $("#frameLoader");
let currentApp = null;

function parseHash() {
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  return { page: parts[0] || "pocetna", sub: parts[1] || null };
}

function showPage(name) {
  $$(".page").forEach((p) => p.classList.toggle("active", p.dataset.page === name));
}

function route() {
  let { page, sub } = parseHash();
  if (!PAGES.includes(page)) page = "pocetna";

  let navKey = page;
  let title = "";

  if (page === "fun-zone" && sub && FUN.some((a) => a.id === sub)) {
    // Fun Zone aplikacija unutar okvira
    showPage("fun-app");
    openApp(sub);
    title = FUN.find((a) => a.id === sub).name;
    document.body.classList.add("app-mode");
  } else {
    showPage(page);
    document.body.classList.remove("app-mode");
    title = $('.page[data-page="' + page + '"]').dataset.title;
  }

  // oznaci aktivnu stavku menija
  $$(".menu a").forEach((a) => a.classList.remove("active"));
  const top = $('.menu [data-nav="' + navKey + '"]');
  if (top) top.classList.add("active");
  const subLink = $('.menu .sub a[href="#/' + page + (sub ? "/" + sub : "") + '"]');
  if (subLink) {
    subLink.classList.add("active");
    if (page === "upis") $('.menu [data-nav="studij"]').classList.add("active");
  }

  document.title = title + " – IPI Akademija Tuzla";
  closeMenu();

  // skrolaj do odjeljka (npr. #/studij/it) ili na vrh
  if (sub && page !== "fun-zone") {
    const target = document.getElementById(page === "studij" ? "program-" + sub : page + "-" + sub);
    if (target) {
      setTimeout(() => {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        if (page === "studij") {
          target.classList.add("highlight");
          setTimeout(() => target.classList.remove("highlight"), 1800);
        }
      }, 60);
      return;
    }
  }
  window.scrollTo({ top: 0, behavior: "instant" });
}

// ====== FUN ZONE UNUTAR OKVIRA ======
function openApp(id) {
  const app = FUN.find((a) => a.id === id);
  const i = FUN.indexOf(app);
  $("#appCrumb").innerHTML = ikona(app.icon) + " " + app.name;
  $("#appSelect").value = id;
  $("#appPrev").href = "#/fun-zone/" + FUN[(i - 1 + FUN.length) % FUN.length].id;
  $("#appNext").href = "#/fun-zone/" + FUN[(i + 1) % FUN.length].id;
  if (currentApp !== id) {
    currentApp = id;
    loader.classList.remove("hidden");
    resetFit();
    frame.src = app.src;
    frame.title = app.name;
  } else {
    // vraćamo se na već otvorenu aplikaciju – okvir je možda promijenio veličinu
    requestAnimationFrame(() => { resetFit(true); askMeasure(); });
  }
}

frame.addEventListener("load", () => {
  loader.classList.add("hidden");
  sendTheme();
});

// ====== UMANJIVANJE APLIKACIJE DA STANE U OKVIR (bez skrolanja) ======
// Aplikacija javi visinu svog sadržaja (embed.js). Ako je viša od okvira,
// iframe dobije veću "virtuelnu" veličinu i umanji se sa transform: scale(),
// pa se sve vidi odjednom. Klikovi i povlačenje i dalje rade normalno.
const FIT_MIN = 0.55;
const fit = { s: 1, lo: FIT_MIN, hi: 1, tries: 0 };

function wrapSize() {
  const w = $("#frameWrap");
  return { W: w.clientWidth, H: w.clientHeight };
}

function applyScale(s) {
  const { W, H } = wrapSize();
  fit.s = s;
  frame.style.width = W / s + "px";
  frame.style.height = H / s + "px";
  frame.style.transform = s < 0.999 ? "scale(" + s + ")" : "none";
}

function resetFit(keepScale) {
  fit.tries = 0;
  fit.lo = FIT_MIN;
  fit.hi = 1;
  applyScale(keepScale ? fit.s : 1);
}

function askMeasure() {
  if (frame.contentWindow) frame.contentWindow.postMessage({ type: "ipi-measure" }, "*");
}

// Traži najveće umanjenje pri kojem sve stane (polovljenje intervala, kao binarna pretraga):
// kad se iframe umanji, stranica dobije širi prostor, pa joj se i visina malo promijeni.
function onAppSize(h) {
  const { W, H } = wrapSize();
  if (!W || !H || !h) return;
  if (W < 720) { applyScale(1); return; }          // na mobitelu je skrolanje prirodnije
  const fits = h * fit.s <= H + 4;
  if (fits) fit.lo = Math.max(fit.lo, fit.s); else fit.hi = Math.min(fit.hi, fit.s);
  if (fits && (fit.s >= 0.999 || h * fit.s >= H * 0.94)) return;   // stane i dobro popunjava okvir
  if (fit.tries++ > 14 || fit.hi - fit.lo < 0.01) {
    if (!fits) applyScale(fit.lo);
    return;
  }
  let s = Math.min(fit.hi, Math.max(fit.lo, H / h - 0.004));
  if (Math.abs(s - fit.s) < 0.004) s = (fit.lo + fit.hi) / 2;
  applyScale(s);
}

let fitResizeTimer = null;
window.addEventListener("resize", () => {
  if (!currentApp) return;
  clearTimeout(fitResizeTimer);
  fitResizeTimer = setTimeout(() => { resetFit(); askMeasure(); }, 120);
});
document.addEventListener("fullscreenchange", () => setTimeout(() => { resetFit(); askMeasure(); }, 150));

// Poruke od Fun Zone stranica (embed.js)
window.addEventListener("message", (e) => {
  const d = e.data || {};
  if (d.type === "ipi-loaded") { loader.classList.add("hidden"); sendTheme(); }
  if (d.type === "ipi-size" && e.source === frame.contentWindow) onAppSize(d.h);
});

$("#appSelect").addEventListener("change", (e) => {
  location.hash = "#/fun-zone/" + e.target.value;
});

$("#appReload").addEventListener("click", () => {
  const app = FUN.find((a) => a.id === currentApp);
  if (!app) return;
  loader.classList.remove("hidden");
  frame.src = "about:blank";
  setTimeout(() => (frame.src = app.src), 30);
});

$("#appFull").addEventListener("click", () => {
  const wrap = $("#frameWrap");
  if (document.fullscreenElement) document.exitFullscreen();
  else if (wrap.requestFullscreen) wrap.requestFullscreen();
  else toast("Tvoj pretraživač ne podržava prikaz preko cijelog ekrana.");
});

// ====== MENI (mobitel i tastatura) ======
const burger = $("#burger");
const menu = $("#menu");

function closeMenu() {
  menu.classList.remove("open");
  burger.classList.remove("open");
  burger.setAttribute("aria-expanded", "false");
  $$(".has-sub").forEach((li) => {
    li.classList.remove("open");
    // nakon klika podmeni se odmah zatvori, iako je mis jos iznad njega
    if (li.matches(":hover")) li.classList.add("suppress");
  });
  if (document.activeElement && menu.contains(document.activeElement)) document.activeElement.blur();
}

$$(".has-sub").forEach((li) => li.addEventListener("mouseleave", () => li.classList.remove("suppress")));

burger.addEventListener("click", () => {
  const open = !menu.classList.contains("open");
  // meni pocinje tacno ispod zaglavlja (gornja traka moze biti vidljiva ili odskrolana)
  menu.style.top = $("#header").getBoundingClientRect().bottom + "px";
  menu.classList.toggle("open", open);
  burger.classList.toggle("open", open);
  burger.setAttribute("aria-expanded", String(open));
});

// Na mobitelu prvi dodir na stavku sa podmenijem otvara podmeni
$$(".has-sub > a").forEach((a) => {
  a.addEventListener("click", (e) => {
    if (window.innerWidth > 960) return;
    const li = a.parentElement;
    if (!li.classList.contains("open")) {
      e.preventDefault();
      $$(".has-sub").forEach((x) => x !== li && x.classList.remove("open"));
      li.classList.add("open");
    }
  });
});

// Esc zatvara meni
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeMenu();
    if (document.activeElement) document.activeElement.blur();
  }
});

// ====== SKROLANJE: senka zaglavlja i dugme "na vrh" ======
window.addEventListener("scroll", () => {
  $("#header").classList.toggle("scrolled", window.scrollY > 10);
  $("#toTop").classList.toggle("show", window.scrollY > 500);
});
$("#toTop").addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

// ====== BROJAČI NA POČETNOJ (animirani) ======
function animateCounters() {
  $$("[data-count]").forEach((el) => {
    const target = Number(el.dataset.count);
    const start = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - start) / 1200);
      el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      animateCounters();
      io.disconnect();
    }
  });
  io.observe($(".stats"));
} else {
  animateCounters();
}

// ====== KONTAKT FORMA (mailto) ======
$("#contactForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("#cName").value.trim();
  const email = $("#cEmail").value.trim();
  const msg = $("#cMsg").value.trim();
  const err = $("#cError");
  if (name.length < 3) return (err.textContent = "Unesi ime i prezime.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return (err.textContent = "Unesi ispravnu email adresu.");
  if (msg.length < 10) return (err.textContent = "Poruka je prekratka (najmanje 10 znakova).");
  err.textContent = "";
  const subject = "Upit sa web stranice – " + $("#cTopic").value;
  const body = msg + "\r\n\r\n" + name + "\r\n" + email;
  const link = document.createElement("a");
  link.href = "mailto:info@ipi-akademija.ba?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  document.body.appendChild(link);
  link.click();
  link.remove();
  toast("Otvaram email program sa tvojom porukom…");
  e.target.reset();
});

// ====== POKRETANJE ======
renderContent();
window.addEventListener("hashchange", route);
if (!location.hash) history.replaceState(null, "", "#/pocetna");
route();

// ====== SVIJETLA / TAMNA TEMA ======
// Tema se pamti u localStorage i šalje se otvorenoj Fun Zone aplikaciji.
function currentTheme() {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function sendTheme() {
  if (frame.contentWindow) frame.contentWindow.postMessage({ type: "ipi-theme", theme: currentTheme() }, "*");
}

function setTheme(t) {
  document.documentElement.setAttribute("data-theme", t);
  try { localStorage.setItem("ipi_tema", t); } catch (e) { /* bez localStorage */ }
  $("#themeBtn").title = t === "dark" ? "Svijetla tema" : "Tamna tema";
  sendTheme();
}

$("#themeBtn").addEventListener("click", () => {
  document.documentElement.classList.add("theme-anim");
  setTheme(currentTheme() === "dark" ? "light" : "dark");
  setTimeout(() => document.documentElement.classList.remove("theme-anim"), 450);
});
$("#themeBtn").title = currentTheme() === "dark" ? "Svijetla tema" : "Tamna tema";
