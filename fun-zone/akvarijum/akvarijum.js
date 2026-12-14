// ======================================================================
//  INTERAKTIVNI AKVARIJUM (2D) – glavna logika
//  Cisti JavaScript (bez frameworka). Grafike i katalog su u grafike.js,
//  SVG ikone u ../../js/ikone.js
// ======================================================================

// ====== Prikupi DOM elemente ======
const tank = document.getElementById("tank");
const itemsEl = document.getElementById("items");
const fxEl = document.getElementById("fx");
const trash = document.getElementById("trash");
const murk = document.getElementById("murk");
const emptyMsg = document.getElementById("emptyMsg");
const waterColor = document.getElementById("waterColor");
const waterPreset = document.getElementById("waterPreset");
const backWall = document.getElementById("backWall");
const backWallImg = document.getElementById("backWallImg");

// ====== Konstante ======
const STORAGE_KEY = "akvarijum2d_v1";
const MAX_FISH = 30;          // tvrda granica
const COMFORT_FISH = 16;      // preporuceni broj riba
const SAND_TOP = 0.875;       // gdje pocinje povrsina pijeska (udio visine)
const SAND_REST = [0.905, 0.975]; // gdje dekoracije "sjede" (dno elementa)
const HUNGER_RATE = 0.5;      // koliko brzo ribe ogladne (bodova u sekundi)
const AGGRO_RANGE = 300;      // na kojoj udaljenosti agresivna riba primijeti protivnika

// Zone stanista – raspon u kojem se krece SREDISTE ribe (udio visine)
const ZONES = {
  povrsina: [0.05, 0.27],
  sredina:  [0.34, 0.60],
  dno:      [0.70, 0.83]
};
const FREE_ZONE = [0.05, 0.83];

// ====== Stanje aplikacije ======
let state = {
  items: [],              // {id, kind, type, x, y, s, flip, z, name, hunger, health, dead, cause}
  water: "#1593c9",
  wall: "rocks",
  night: false,
  zones: true,
  names: false,
  fights: true,
  cleanliness: 100
};
let nextId = 1;
let selectedId = null;
let paused = false;
let simTime = 0;
let foods = [];
let bubbles = [];
const rt = new Map();       // podaci samo za vrijeme rada (DOM, ciljevi kretanja, borba...)
const fightToasts = {};

// ====== Slike: URL za <img> i ucitane slike za crtanje na canvas (izvoz) ======
function loadImage(url) {
  const img = new Image();
  img.src = url;
  return img;
}

function prepareCatalog(cat, isFish) {
  for (const key in cat) {
    const def = cat[key];
    def.url = svgUrl(def.svg);
    def.imgEl = loadImage(def.url);
    if (isFish) {
      def.deadUrl = svgUrl(deadSvg(def.svg));
      def.deadImgEl = loadImage(def.deadUrl);
    }
    if (def.svgOpen) {
      def.urlOpen = svgUrl(def.svgOpen);
      def.openImgEl = loadImage(def.urlOpen);
    }
    const vb = def.svg.match(/viewBox="([\d.\s]+)"/)[1].split(/\s+/).map(Number);
    def.aspect = vb[3] / vb[2];
  }
}
prepareCatalog(FISH, true);
prepareCatalog(DECOR, false);

const sandUrl = svgUrl(sandSvg());
const sandImgEl = loadImage(sandUrl);
const wallImgEls = { rocks: loadImage(svgUrl(backWallSvg("rocks"))), hills: loadImage(svgUrl(backWallSvg("hills"))) };

// ====== Pomocne funkcije ======
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const defOf = (item) => (item.kind === "fish" ? FISH[item.type] : DECOR[item.type]);
const tankW = () => tank.clientWidth;
const tankH = () => tank.clientHeight;
const findItem = (id) => state.items.find((i) => i.id === id);
const fishList = () => state.items.filter((i) => i.kind === "fish");
const aliveFish = () => fishList().filter((f) => !f.dead);
// naziv vrste malim slovima i bez zagrade, npr. "Borac (beta)" -> "borac"
const speciesLower = (type) => FISH[type].name.replace(/\s*\(.*\)/, "").toLowerCase();

function itemSize(item) {
  const def = defOf(item);
  const w = def.w * item.s;
  return { w: w, h: w * def.aspect };
}

function fishCenter(item) {
  const { w, h } = itemSize(item);
  return { x: item.x * tankW() + w / 2, y: item.y * tankH() + h / 2, w: w, h: h };
}

function isAlive(id) {
  const f = findItem(id);
  return !!(f && !f.dead);
}

function conflicts(a, b) {
  return (AGGRESSION[a] || []).includes(b) || (AGGRESSION[b] || []).includes(a);
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(hex, target, amount) {
  const c = hexToRgb(hex);
  const r = c.map((v) => Math.round(v + (target - v) * amount));
  return "rgb(" + r.join(",") + ")";
}

function toast(msg, ms) {
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = msg;
  document.getElementById("toasts").appendChild(t);
  setTimeout(() => (t.style.opacity = "0"), ms || 2600);
  setTimeout(() => t.remove(), (ms || 2600) + 500);
}

function zoneRange(item) {
  return state.zones ? ZONES[FISH[item.type].zone] : FREE_ZONE;
}

// ======================================================================
//  PALETA (lijevo) – HTML5 drag & drop kao na Kanban ploci
// ======================================================================
function buildPalette() {
  const fishTab = document.getElementById("fishTab");
  const decorTab = document.getElementById("decorTab");

  ["povrsina", "sredina", "dno"].forEach((zone) => {
    const title = document.createElement("div");
    title.className = "zone-title";
    title.innerHTML = ikona(ZONE_ICONS[zone]) + " " + ZONE_NAMES[zone];
    fishTab.appendChild(title);
    for (const key in FISH) {
      if (FISH[key].zone === zone) fishTab.appendChild(paletteItem("fish", key));
    }
  });

  [["biljka", "Biljke", "leaf"], ["dekor", "Dekoracije", "layers"]].forEach(([cat, label, icon]) => {
    const title = document.createElement("div");
    title.className = "zone-title";
    title.innerHTML = ikona(icon) + " " + label;
    decorTab.appendChild(title);
    for (const key in DECOR) {
      if (DECOR[key].cat === cat) decorTab.appendChild(paletteItem("decor", key));
    }
  });

  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      document.querySelectorAll(".tab-panel").forEach((p) => (p.hidden = p.id !== tab.dataset.tab));
    });
  });
}

function paletteItem(kind, type) {
  const def = kind === "fish" ? FISH[type] : DECOR[type];
  const div = document.createElement("div");
  div.className = "pal-item";
  div.draggable = true;
  div.title = "Povuci u akvarijum ili klikni";
  let sub = kind === "fish" ? ZONE_NAMES[def.zone] : def.oxygen ? "+" + def.oxygen + " kiseonika" : "dekoracija";
  if (kind === "fish" && AGGRESSION[type]) sub += " · agresivna";
  div.innerHTML = '<img src="' + def.url + '" alt=""><span>' + def.name + "<small>" + sub + "</small></span>";

  div.addEventListener("dragstart", (e) => {
    e.dataTransfer.setData("text/plain", kind + ":" + type);
    e.dataTransfer.effectAllowed = "copy";
  });
  div.addEventListener("dragend", () => tank.classList.remove("drop-over"));
  div.addEventListener("click", () => addFromPalette(kind, type));
  return div;
}

// Klik na paletu – riba se pojavi u svojoj zoni, dekor padne odozgo na pijesak
function addFromPalette(kind, type) {
  const W = tankW(), H = tankH();
  if (kind === "fish") {
    if (!canAddFish()) return;
    const { w, h } = itemSize({ kind, type, s: 1 });
    const z = state.zones ? ZONES[FISH[type].zone] : FREE_ZONE;
    const cx = rand(w, W - w), cy = rand(z[0], z[1]) * H;
    const item = createItem(kind, type, { x: (cx - w / 2) / W, y: (cy - h / 2) / H });
    selectItem(item.id);
    toast(FISH[type].name + " " + item.name + " je zaplivala u akvarijum", 1800);
  } else {
    const { w, h } = itemSize({ kind, type, s: 1 });
    const x = rand(10, W - w - 10);
    const item = createItem(kind, type, { x: x / W, y: (-h * 0.2) / H });
    startFall(item);
    selectItem(item.id);
  }
}

function canAddFish() {
  if (fishList().length >= MAX_FISH) {
    toast("Akvarijum je pun! Najviše " + MAX_FISH + " riba.");
    return false;
  }
  return true;
}

// Ispustanje iz palete u akvarijum
tank.addEventListener("dragover", (e) => {
  e.preventDefault();
  e.dataTransfer.dropEffect = "copy";
  tank.classList.add("drop-over");
});
tank.addEventListener("dragleave", (e) => {
  if (e.target === tank) tank.classList.remove("drop-over");
});
tank.addEventListener("drop", (e) => {
  e.preventDefault();
  tank.classList.remove("drop-over");
  const data = e.dataTransfer.getData("text/plain");
  if (!data || data.indexOf(":") < 0) return;
  const [kind, type] = data.split(":");
  if (!(kind === "fish" ? FISH[type] : DECOR[type])) return;
  if (kind === "fish" && !canAddFish()) return;

  const p = tankPoint(e.clientX, e.clientY);
  const { w, h } = itemSize({ kind, type, s: 1 });
  const item = createItem(kind, type, {
    x: clamp(p.x - w / 2, 0, tankW() - w) / tankW(),
    y: clamp(p.y - h / 2, 0, tankH() - h) / tankH()
  });
  if (kind === "fish") checkZoneAfterMove(item);
  else startFall(item);
  selectItem(item.id);
});

// Koordinate misa u odnosu na unutrasnjost akvarijuma
function tankPoint(clientX, clientY) {
  const r = tank.getBoundingClientRect();
  return { x: clientX - r.left - tank.clientLeft, y: clientY - r.top - tank.clientTop };
}

// ======================================================================
//  KREIRANJE, PRIKAZ I BRISANJE ELEMENATA
// ======================================================================
function createItem(kind, type, opts) {
  opts = opts || {};
  const item = {
    id: nextId++,
    kind: kind,
    type: type,
    x: Number.isFinite(opts.x) ? opts.x : 0.4,
    y: Number.isFinite(opts.y) ? opts.y : 0.4,
    s: opts.s || (kind === "fish" ? +rand(0.9, 1.1).toFixed(2) : 1),
    flip: !!opts.flip,
    z: opts.z
  };
  if (kind === "fish") {
    item.name = opts.name || freeName();
    item.hunger = opts.hunger != null ? opts.hunger : rand(10, 40);
    item.health = opts.health != null ? opts.health : 100;
    item.dead = !!opts.dead;
    item.cause = opts.cause || "";
  }
  if (item.z == null) item.z = kind === "fish" ? Math.round(rand(400, 440)) : decorZ(item);
  state.items.push(item);
  buildEl(item);
  if (kind === "fish") newTarget(item);
  if (opts.animateIn !== false) popIn(rt.get(item.id).el);
  refreshEmpty();
  scheduleSave();
  return item;
}

function freeName() {
  const used = new Set(fishList().map((f) => f.name));
  const free = FISH_NAMES.filter((n) => !used.has(n));
  return free.length ? pick(free) : pick(FISH_NAMES) + " " + (fishList().length + 1);
}

// Dubina dekora: sto je nize na pijesku, to je vise "naprijed"
function decorZ(item) {
  const { h } = itemSize(item);
  const bottom = item.y + h / Math.max(tankH(), 1);
  return Math.round(100 + clamp(bottom, 0, 1) * 200 - (DECOR[item.type].back ? 80 : 0));
}

function buildEl(item) {
  const def = defOf(item);
  const el = document.createElement("div");
  el.className = "item " + item.kind + (def.sway ? " sway" : "") + (item.dead ? " dead" : "");
  el.dataset.type = item.type;
  el.dataset.id = item.id;

  const flip = document.createElement("div");
  flip.className = "flip";
  const img = document.createElement("img");
  img.src = item.dead ? def.deadUrl : def.url;
  img.alt = def.name;
  img.draggable = false;
  if (item.kind === "fish") img.style.animationDuration = rand(0.6, 1.1).toFixed(2) + "s";
  if (def.sway) img.style.animationDelay = -rand(0, 4).toFixed(2) + "s";
  flip.appendChild(img);
  el.appendChild(flip);

  let tag = null, icon = null;
  if (item.kind === "fish") {
    tag = document.createElement("span");
    tag.className = "name-tag";
    el.appendChild(tag);
    icon = document.createElement("span");
    icon.className = "status-icon";
    el.appendChild(icon);
  }

  // Dugme X za brisanje (kao na Vision Board)
  const del = document.createElement("button");
  del.className = "del";
  del.innerHTML = ikona("x");
  del.title = "Ukloni";
  del.addEventListener("pointerdown", (e) => e.stopPropagation());
  del.addEventListener("click", (e) => {
    e.stopPropagation();
    removeItem(item.id);
  });
  el.appendChild(del);

  makeDraggable(el, item);
  itemsEl.appendChild(el);

  rt.set(item.id, {
    el: el, img: img, flipEl: flip, tag: tag, icon: icon, iconName: "",
    dir: item.flip ? -1 : 1, tx: 0, ty: 0, wait: 0, tilt: 0,
    phase: Math.random() * 6.28, speed: def.speed ? def.speed * rand(0.8, 1.2) : 0,
    falling: false, vy: 0, dragging: false,
    attack: null, attackUntil: 0, fleeFrom: null, fleeUntil: 0, recoil: 0, fightCd: rand(2, 5)
  });
  if (tag) updateTag(item);
  placeEl(item);
}

function updateTag(item) {
  const r = rt.get(item.id);
  if (r && r.tag) r.tag.innerHTML = (item.dead ? ikona("skull") : "") + "<span></span>";
  if (r && r.tag) r.tag.lastChild.textContent = item.name;
}

function placeEl(item) {
  const r = rt.get(item.id);
  if (!r) return;
  const { w } = itemSize(item);
  r.el.style.width = w + "px";
  r.el.style.left = item.x * tankW() + "px";
  r.el.style.top = item.y * tankH() + "px";
  r.el.style.zIndex = item.z;
  if (item.kind === "fish") {
    // uginula riba pluta naopako (trbuhom gore)
    r.flipEl.style.transform = "scaleX(" + r.dir + ") scaleY(" + (item.dead ? -1 : 1) + ") rotate(" + r.tilt.toFixed(1) + "deg)";
  } else {
    r.flipEl.style.transform = item.flip ? "scaleX(-1)" : "none";
  }
}

function placeAll() {
  state.items.forEach(placeEl);
}

function popIn(el) {
  if (el.animate) el.animate([{ transform: "scale(0.3)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }], { duration: 300, easing: "ease-out" });
}

function removeItem(id, silent) {
  const item = findItem(id);
  if (!item) return;
  const r = rt.get(id);
  state.items = state.items.filter((i) => i.id !== id);
  rt.delete(id);
  if (selectedId === id) selectItem(null);
  if (r) {
    if (r.el.animate && !silent) {
      const a = r.el.animate([{ transform: "scale(1)", opacity: 1 }, { transform: "scale(0.2) rotate(20deg)", opacity: 0 }], { duration: 250 });
      a.onfinish = () => r.el.remove();
    } else r.el.remove();
  }
  if (!silent) {
    for (let i = 0; i < 6; i++) spawnBubble(item.x * tankW() + rand(0, 40), item.y * tankH() + rand(0, 30), rand(3, 7));
  }
  refreshEmpty();
  scheduleSave();
}

function clearAll() {
  state.items.slice().forEach((i) => removeItem(i.id, true));
  foods.forEach((f) => f.el.remove());
  foods = [];
  state.cleanliness = 100;
}

function refreshEmpty() {
  emptyMsg.style.display = state.items.length ? "none" : "flex";
}

// ======================================================================
//  POVLACENJE ELEMENATA UNUTAR AKVARIJUMA (kao na Vision Board, uz pointer evente
//  koji rade i za mis i za ekran na dodir)
// ======================================================================
function makeDraggable(el, item) {
  let offX = 0, offY = 0, startX = 0, startY = 0, moved = false, active = false;

  el.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const p = tankPoint(e.clientX, e.clientY);
    offX = p.x - item.x * tankW();
    offY = p.y - item.y * tankH();
    startX = e.clientX; startY = e.clientY;
    moved = false; active = true;
    el.setPointerCapture(e.pointerId);
    const r = rt.get(item.id);
    r.dragging = true;
    r.falling = false;
  });

  el.addEventListener("pointermove", (e) => {
    if (!active) return;
    if (!moved && Math.hypot(e.clientX - startX, e.clientY - startY) < 4) return;
    if (!moved) {
      moved = true;
      el.classList.add("dragging");
      trash.classList.add("active");
    }
    const p = tankPoint(e.clientX, e.clientY);
    const { w, h } = itemSize(item);
    item.x = clamp(p.x - offX, -w * 0.3, tankW() - w * 0.7) / tankW();
    item.y = clamp(p.y - offY, -h * 0.3, tankH() - h * 0.5) / tankH();
    placeEl(item);
    trash.classList.toggle("hot", overTrash(e.clientX, e.clientY));
  });

  const end = (e) => {
    if (!active) return;
    active = false;
    const r = rt.get(item.id);
    if (r) r.dragging = false;
    el.classList.remove("dragging");
    trash.classList.remove("active", "hot");

    if (!moved) {                       // obican klik = odabir
      selectItem(item.id);
      return;
    }
    if (overTrash(e.clientX, e.clientY)) {
      removeItem(item.id);
      toast("Uklonjeno", 1400);
      return;
    }
    if (item.kind === "fish") {
      if (!item.dead) checkZoneAfterMove(item);
    } else startFall(item);
    selectItem(item.id);
    scheduleSave();
  };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);

  el.addEventListener("dblclick", (e) => {
    e.stopPropagation();
    flipItem(item);
  });
}

function overTrash(cx, cy) {
  const r = trash.getBoundingClientRect();
  return cx > r.left - 10 && cx < r.right + 10 && cy > r.top - 10 && cy < r.bottom + 10;
}

// Kada korisnik pusti ribu izvan njene zone – riba se sama vrati (sortiranje u zone)
function checkZoneAfterMove(item) {
  const { h } = itemSize(item);
  const cy = (item.y * tankH() + h / 2) / tankH();
  const z = zoneRange(item);
  if (state.zones && (cy < z[0] - 0.04 || cy > z[1] + 0.04)) {
    toast(item.name + " (" + speciesLower(item.type) + ") živi u zoni " + ZONE_NAMES[FISH[item.type].zone] + " – vraća se tamo!", 2400);
  }
  newTarget(item);
}

// Dekor tone na pijesak (gravitacija u vodi)
function startFall(item, keepZ) {
  const r = rt.get(item.id);
  if (!r) return;
  const { h } = itemSize(item);
  const bottom = item.y + h / tankH();
  if (bottom < SAND_REST[0]) {
    r.falling = true;
    r.vy = 0;
    r.restBottom = rand(SAND_REST[0], SAND_REST[1]);
  } else if (bottom > 1.0) {
    item.y = (tankH() * SAND_REST[1] - h) / tankH();
  }
  if (!keepZ) item.z = decorZ({ ...item, y: r.falling ? r.restBottom - h / tankH() : item.y });
  placeEl(item);
}

// ======================================================================
//  ODABIR ELEMENTA I PANEL "ODABRANI ELEMENT"
// ======================================================================
const selBody = document.getElementById("selBody");
const selEmpty = document.getElementById("selEmpty");
const selName = document.getElementById("selName");

function selectItem(id) {
  if (selectedId && rt.get(selectedId)) rt.get(selectedId).el.classList.remove("selected");
  selectedId = id;
  if (!id || !findItem(id)) {
    selectedId = null;
    selBody.hidden = true;
    selEmpty.hidden = false;
    return;
  }
  rt.get(id).el.classList.add("selected");
  const item = findItem(id);
  const def = defOf(item);
  selBody.hidden = false;
  selEmpty.hidden = true;
  const isFish = item.kind === "fish";
  document.getElementById("selType").textContent = def.name;
  document.getElementById("selZone").textContent = isFish ? "Zona: " + ZONE_NAMES[def.zone] : def.cat === "biljka" ? "Biljka" : "Dekoracija";
  document.getElementById("selNameRow").style.display = isFish ? "flex" : "none";
  document.getElementById("selHungerRow").style.display = isFish ? "grid" : "none";
  document.getElementById("selHealthRow").style.display = isFish ? "grid" : "none";
  selName.value = isFish ? item.name : "";
  let fact = def.fact;
  if (isFish && AGGRESSION[item.type]) {
    fact += " Napada: " + AGGRESSION[item.type].map((t) => speciesLower(t)).join(", ") + ".";
  }
  if (!isFish) {
    if (item.type === "aerator") fact = "Upuhuje zrak i stvara mlaz mjehurića (+" + def.oxygen + " kiseonika).";
    else if (item.type === "skrinja") fact = "Povremeno se otvori i pusti oblak mjehurića. Unutra je blago!";
    else if (item.type === "sundjer") fact = "Sunđer je životinja koja filtrira vodu – voda se sporije prlja.";
    else if (item.type === "brod") fact = "Stara olupina na dnu – ribe se rado skrivaju oko nje.";
    else if (def.cat === "biljka") fact = "Biljke proizvode kiseonik (+" + def.oxygen + ") i usporavaju prljanje vode. Noću daju manje kiseonika.";
    else fact = "Ukrasni element. Dupli klik ga okreće, a dugmad ispod mijenjaju veličinu i dubinu.";
  }
  document.getElementById("selFact").textContent = fact;
  updateSelLive();
}

// Dijelovi panela koji se stalno mijenjaju (slika, zdravlje, glad, status)
function updateSelLive() {
  const item = selectedId && findItem(selectedId);
  if (!item) return;
  const def = defOf(item);
  const img = document.getElementById("selImg");
  const src = item.dead ? def.deadUrl : def.url;
  if (img.getAttribute("src") !== src) img.src = src;
  const status = document.getElementById("selStatus");
  if (item.kind !== "fish") {
    status.textContent = "";
    return;
  }
  const r = rt.get(item.id);
  let st = "";
  if (item.dead) st = "Uginula – " + item.cause;
  else if (r.attack) st = "Upravo se bori!";
  else if (r.fleeFrom) st = "Bježi od napadača!";
  else if (item.health < 35) st = "Slaba je – pobrini se za nju.";
  else if (item.hunger > 75) st = "Gladna je.";
  status.textContent = st;
  status.style.color = item.dead || item.health < 35 ? "#c0392b" : "#1f2d3d";

  const hb = document.getElementById("selHealth");
  hb.style.width = item.health + "%";
  hb.style.background = item.health > 60 ? "#2ecc71" : item.health > 30 ? "#f39c12" : "#e74c3c";
  document.getElementById("selHealthVal").textContent = Math.round(item.health) + "%";
  const gb = document.getElementById("selHunger");
  gb.style.width = item.hunger + "%";
  gb.style.background = item.hunger > 70 ? "#e74c3c" : item.hunger > 40 ? "#f39c12" : "#2ecc71";
  document.getElementById("selHungerVal").textContent = Math.round(item.hunger) + "%";
}

selName.addEventListener("input", () => {
  const item = findItem(selectedId);
  if (!item || item.kind !== "fish") return;
  item.name = selName.value.trim() || FISH[item.type].name;
  updateTag(item);
  scheduleSave();
});

function flipItem(item) {
  const r = rt.get(item.id);
  if (item.kind === "fish") {
    r.dir *= -1;
    if (!item.dead) {
      const { w } = itemSize(item);
      r.tx = r.dir > 0 ? rand(tankW() * 0.6, tankW() - w) : rand(w, tankW() * 0.4);
      r.wait = 0;
    }
  } else {
    item.flip = !item.flip;
  }
  placeEl(item);
  scheduleSave();
}

document.querySelectorAll(".sel-buttons button").forEach((btn) => {
  btn.addEventListener("click", () => {
    const item = findItem(selectedId);
    if (!item) return;
    const act = btn.dataset.act;
    if (act === "delete") return removeItem(item.id);
    if (act === "flip") return flipItem(item);
    if (act === "bigger" || act === "smaller") {
      const before = itemSize(item);
      item.s = clamp(+(item.s + (act === "bigger" ? 0.15 : -0.15)).toFixed(2), 0.5, 2.2);
      const after = itemSize(item);
      item.x += (before.w - after.w) / 2 / tankW();
      // riba ostaje centrirana, a dekor "stoji" na istom mjestu na pijesku
      item.y += (before.h - after.h) / (item.kind === "fish" ? 2 : 1) / tankH();
    }
    if (act === "front") item.z = clamp(item.z + 150, 1, 880);
    if (act === "back") item.z = clamp(item.z - 150, 1, 880);
    placeEl(item);
    scheduleSave();
  });
});

// Klik na prazan dio akvarijuma ponistava odabir; dupli klik baca hranu
tank.addEventListener("pointerdown", (e) => {
  if (!e.target.closest(".item") && e.target !== trash) selectItem(null);
});
tank.addEventListener("dblclick", (e) => {
  if (e.target.closest(".item")) return;
  const p = tankPoint(e.clientX, e.clientY);
  if (p.y > tankH() * SAND_TOP) return;
  for (let i = 0; i < 5; i++) setTimeout(() => dropFood(p.x + rand(-18, 18), p.y + rand(-6, 6)), i * 80);
});

// ======================================================================
//  ZDRAVLJE, UGINUCE I BORBE
// ======================================================================
function damage(item, amount, cause, by) {
  if (item.dead) return;
  item.health = clamp(item.health - amount, 0, 100);
  const r = rt.get(item.id);
  r.lastCause = cause;
  r.lastBy = by || null;
  if (item.health <= 0) die(item);
}

function die(item) {
  const r = rt.get(item.id);
  const by = r.lastBy;
  const causes = {
    hunger: "umrla je od gladi",
    oxygen: "nije bilo dovoljno kiseonika",
    dirty: "voda je bila previše prljava",
    fight: by
      ? (by.type === "skalara" && item.type === "neonka"
          ? "ulovila ju je skalara " + by.name
          : by.type === "hobotnica"
          ? "ulovila ga je hobotnica " + by.name
          : "stradala je u borbi, napala ju je riba " + by.name + " (" + speciesLower(by.type) + ")")
      : "stradala je u borbi"
  };
  item.dead = true;
  item.health = 0;
  item.cause = causes[r.lastCause] || "uginula je";
  r.attack = null;
  r.fleeFrom = null;
  r.img.src = FISH[item.type].deadUrl;
  r.el.classList.add("dead");
  r.el.classList.remove("hit");
  r.icon.innerHTML = "";
  r.iconName = "";
  updateTag(item);
  const c = fishCenter(item);
  popEffect(c.x, c.y - 20, "skull", "#ffffff");
  toast(item.name + " (" + speciesLower(item.type) + ") je uginula – " + item.cause + ".", 4000);
  if (selectedId === item.id) selectItem(item.id);
  scheduleSave();
}

function startFight(att, tgt) {
  const ra = rt.get(att.id), rtg = rt.get(tgt.id);
  ra.attack = tgt.id;
  ra.attackUntil = simTime + rand(4, 6.5);
  ra.recoil = 0;
  const mutual = (AGGRESSION[tgt.type] || []).includes(att.type);
  if (mutual) {
    if (!rtg.attack) {
      rtg.attack = att.id;
      rtg.attackUntil = ra.attackUntil;
      rtg.recoil = 0;
    }
  } else {
    rtg.fleeFrom = att.id;
    rtg.fleeUntil = ra.attackUntil;
  }

  // poruka o borbi (najvise jednom u 25 s za isti par)
  const key = [att.id, tgt.id].sort().join("-");
  if (fightToasts[key] && simTime - fightToasts[key] < 25) return;
  fightToasts[key] = simTime;
  let msg;
  if (att.type === tgt.type) msg = att.name + " i " + tgt.name + " (" + speciesLower(att.type) + ") se tuku!";
  else if (att.type === "skalara") msg = "Skalara " + att.name + " lovi neonku " + tgt.name + "!";
  else if (att.type === "borac") msg = "Borac " + att.name + " grize peraje gupiju " + tgt.name + "!";
  else if (att.type === "hobotnica") msg = "Hobotnica " + att.name + " lovi raka " + tgt.name + "!";
  else msg = att.name + " napada " + tgt.name + "!";
  toast(msg, 2600);
}

function hit(att, tgt) {
  const predator = (att.type === "skalara" && tgt.type === "neonka") || att.type === "hobotnica";
  damage(tgt, predator ? rand(18, 28) : rand(10, 17), "fight", att);
  const a = fishCenter(att), b = fishCenter(tgt);
  popEffect((a.x + b.x) / 2, (a.y + b.y) / 2 - 14, "zap", predator ? "#ff6b6b" : "#ffb142");
  for (let i = 0; i < 3; i++) spawnBubble(b.x + rand(-10, 10), b.y, rand(2, 4));
  const r = rt.get(tgt.id);
  if (r && !tgt.dead) {
    r.el.classList.add("hit");
    setTimeout(() => r.el.classList.remove("hit"), 250);
  }
}

function stopAllFights() {
  rt.forEach((r) => {
    r.attack = null;
    r.fleeFrom = null;
  });
}

// ======================================================================
//  KRETANJE RIBA
// ======================================================================
function newTarget(item) {
  const r = rt.get(item.id);
  if (!r) return;
  const { w } = itemSize(item);
  const W = tankW(), H = tankH();
  const z = zoneRange(item);
  const cx = item.x * W + w / 2;
  // vise horizontalnog plivanja – cilj je cesto na drugoj strani
  let tx = rand(w / 2 + 6, W - w / 2 - 6);
  if (Math.abs(tx - cx) < W * 0.15) tx = cx < W / 2 ? rand(W * 0.55, W - w) : rand(w, W * 0.45);
  r.tx = tx;
  r.ty = rand(z[0], z[1]) * H;
}

const STATUS_COLORS = { zap: "#e74c3c", alert: "#e67e22", heart: "#c0392b", food: "#d35400" };

function updateFish(dt, time) {
  const W = tankW(), H = tankH();
  if (W < 20 || H < 20) return;              // stranica je skrivena – ne pomjeraj ribe
  const oxygen = lastStats.oxygen;
  const speedMul = (state.night ? 0.55 : 1) * (oxygen < 30 ? 0.6 : 1);

  fishList().forEach((item) => {
    const r = rt.get(item.id);
    if (!r) return;
    const { w, h } = itemSize(item);
    let cx = item.x * W + w / 2;
    let cy = item.y * H + h / 2;

    // ---- Uginula riba polako izroni na povrsinu i pluta ----
    if (item.dead) {
      if (r.dragging) return;
      cy = Math.max(h / 2 + 22, cy - 16 * dt);
      r.tilt = Math.sin(time / 900 + r.phase) * 6;
      item.x = (cx - w / 2) / W;
      item.y = (cy - h / 2) / H;
      placeEl(item);
      return;
    }

    // ---- Glad i zdravlje ----
    item.hunger = clamp(item.hunger + dt * HUNGER_RATE, 0, 100);
    let dmg = 0, cause = null;
    if (item.hunger >= 100) { dmg += 1.6; cause = "hunger"; }
    if (oxygen < 15) { dmg += 2.2; cause = "oxygen"; }
    else if (oxygen < 30) { dmg += 0.6; cause = cause || "oxygen"; }
    if (state.cleanliness < 15) { dmg += 0.8; cause = cause || "dirty"; }
    if (dmg > 0) damage(item, dmg * dt, cause);
    else if (item.hunger < 70 && !r.attack && !r.fleeFrom) item.health = clamp(item.health + 0.6 * dt, 0, 100);
    if (item.dead) return;
    if (r.dragging) return;

    // ---- Borbe: agresivne ribe traze protivnika ----
    if (r.attack && (simTime > r.attackUntil || !isAlive(r.attack) || !state.fights)) {
      r.attack = null;
      r.fightCd = rand(8, 14);
      newTarget(item);
    }
    if (r.fleeFrom && (simTime > r.fleeUntil || !isAlive(r.fleeFrom) || !state.fights)) {
      r.fleeFrom = null;
      newTarget(item);
    }
    r.fightCd -= dt;
    if (state.fights && AGGRESSION[item.type] && !r.attack && !r.fleeFrom && r.fightCd <= 0) {
      r.fightCd = rand(1, 2);
      let best = null, bestD = AGGRO_RANGE;
      aliveFish().forEach((o) => {
        if (o === item || !AGGRESSION[item.type].includes(o.type) || rt.get(o.id).dragging) return;
        const oc = fishCenter(o);
        const d = Math.hypot(oc.x - cx, oc.y - cy);
        if (d < bestD) { bestD = d; best = o; }
      });
      if (best) startFight(item, best);
    }

    // ---- Odluci kuda plivati ----
    let tx = r.tx, ty = r.ty, mul = 1, food = null;
    if (r.attack) {
      const o = findItem(r.attack), oc = fishCenter(o);
      if (r.recoil > 0) {                      // poslije udarca malo se odmakne
        r.recoil -= dt;
        tx = cx + (cx - oc.x) * 2;
        ty = cy + (cy - oc.y) * 2;
        mul = 1.4;
      } else {
        tx = oc.x; ty = oc.y; mul = 1.9;
        if (Math.hypot(oc.x - cx, oc.y - cy) < (w + oc.w) * 0.3) {
          hit(item, o);
          r.recoil = rand(0.5, 0.9);
        }
      }
      r.wait = 0;
    } else if (r.fleeFrom) {
      const oc = fishCenter(findItem(r.fleeFrom));
      const dx = cx - oc.x, dy = cy - oc.y, d = Math.hypot(dx, dy) || 1;
      tx = cx + (dx / d) * 160 + rand(-20, 20);
      ty = cy + (dy / d) * 90;
      mul = 1.6;
      r.wait = 0;
    } else {
      // trazi hranu koja je u njenoj zoni (ili bilo gdje ako su zone iskljucene)
      if (item.hunger > 15 && foods.length) {
        const z = zoneRange(item);
        const isBottom = FISH[item.type].zone === "dno" || !state.zones;
        let best = Infinity;
        foods.forEach((f) => {
          const fy = f.y / H;
          if (f.landed && !isBottom) return;
          if (!f.landed && (fy < z[0] - 0.08 || fy > z[1] + 0.08)) return;
          const d = Math.hypot(f.x - cx, f.y - cy);
          if (d < best) { best = d; food = f; }
        });
      }
      if (food) {
        tx = food.x; ty = food.y; mul = 1.9;
        r.wait = 0;
      } else if (oxygen < 25) {
        ty = Math.min(ty, H * 0.12);          // gusi se – trazi zrak na povrsini
      }
    }

    if (r.wait > 0) {
      r.wait -= dt;
      r.tilt *= 0.95;
    } else {
      const dx = tx - cx, dy = ty - cy;
      const dist = Math.hypot(dx, dy);
      const step = r.speed * mul * speedMul * dt;
      if (food && dist < w * 0.4) {
        eatFood(item, food);
      } else if (dist <= step || dist < 2) {
        if (!food && !r.attack && !r.fleeFrom) {
          r.wait = Math.random() < 0.35 ? rand(0.4, 2.2) : 0;
          newTarget(item);
        }
      } else {
        cx += (dx / dist) * step;
        cy += (dy / dist) * step * 0.85;
        if (Math.abs(dx) > 4) r.dir = dx > 0 ? 1 : -1;
        r.tilt += (clamp((dy / dist) * 25, -20, 20) - r.tilt) * Math.min(1, dt * 4);
      }
    }

    // granice akvarijuma
    cx = clamp(cx, w / 2, W - w / 2);
    cy = clamp(cy, h / 2 + 18, H * SAND_TOP - h * 0.25);

    // lagano talasanje gore-dolje
    const bob = Math.sin(time / 500 + r.phase) * 0.25;
    item.x = (cx - w / 2) / W;
    item.y = (cy - h / 2 + bob) / H;
    placeEl(item);

    // ikonica stanja iznad ribe
    let icon = "";
    if (r.attack) icon = "zap";
    else if (r.fleeFrom) icon = "alert";
    else if (item.health < 35) icon = "heart";
    else if (item.hunger > 75) icon = "food";
    if (r.iconName !== icon) {
      r.iconName = icon;
      r.icon.innerHTML = icon ? ikona(icon) : "";
      r.icon.style.color = STATUS_COLORS[icon] || "";
    }

    // ponekad pusti mjehuric iz usta
    if (Math.random() < dt * 0.12) spawnBubble(cx + (w / 2) * r.dir, cy - 4, rand(2, 4));
  });
}

// ======================================================================
//  HRANJENJE
// ======================================================================
function dropFood(x, y) {
  if (foods.length > 90) return;
  const el = document.createElement("div");
  el.className = "food";
  el.style.transform = "rotate(" + rand(0, 180) + "deg)";
  fxEl.appendChild(el);
  const f = { x: x, y: y, el: el, landed: false, age: 0, phase: Math.random() * 6 };
  foods.push(f);
  placeFood(f);
}

function placeFood(f) {
  f.el.style.left = f.x - 3 + "px";
  f.el.style.top = f.y - 2 + "px";
}

function feedAll() {
  const W = tankW(), H = tankH();
  const n = Math.round(rand(12, 16));
  for (let i = 0; i < n; i++) {
    setTimeout(() => dropFood(rand(W * 0.08, W * 0.92), H * rand(0.02, 0.05)), i * 50);
  }
  if (!aliveFish().length) toast("Nema živih riba za hranjenje");
  else toast("Mljac! Ribe jedu hranu u svojoj zoni, a somovi čiste dno.", 2200);
}

function updateFood(dt, time) {
  const H = tankH();
  for (let i = foods.length - 1; i >= 0; i--) {
    const f = foods[i];
    if (!f.landed) {
      f.y += 24 * dt;
      f.x += Math.sin(time / 400 + f.phase) * 0.3;
      if (f.y >= H * rand(0.885, 0.905)) f.landed = true;
    } else {
      f.age += dt;
      if (f.age > 30) {                       // ostatak hrane trune -> prljavija voda
        state.cleanliness = clamp(state.cleanliness - 3, 0, 100);
        f.el.remove();
        foods.splice(i, 1);
        continue;
      }
      f.el.style.opacity = 1 - f.age / 40;
    }
    placeFood(f);
  }
}

function eatFood(item, food) {
  const i = foods.indexOf(food);
  if (i < 0) return;
  foods.splice(i, 1);
  food.el.remove();
  item.hunger = clamp(item.hunger - 28, 0, 100);
  if (Math.random() < 0.5) popEffect(food.x, food.y - 10, pick(["heart", "sparkle"]), pick(["#ff7eb6", "#ffd84d"]));
}

// Kratki efekat (SVG ikona) koji odleti gore i nestane
function popEffect(x, y, icon, color) {
  const p = document.createElement("div");
  p.className = "pop";
  p.innerHTML = ikona(icon);
  p.style.color = color || "#ffffff";
  p.style.left = x - 10 + "px";
  p.style.top = y - 10 + "px";
  fxEl.appendChild(p);
  setTimeout(() => p.remove(), 900);
}

// ======================================================================
//  MJEHURICI
// ======================================================================
function spawnBubble(x, y, r) {
  if (bubbles.length > 160) return;
  const el = document.createElement("div");
  el.className = "bubble";
  el.style.width = el.style.height = r * 2 + "px";
  fxEl.appendChild(el);
  bubbles.push({ x: x, y: y, r: r, vy: 30 + r * 9 + rand(0, 20), phase: Math.random() * 6, el: el });
}

function updateBubbles(dt, time) {
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    b.y -= b.vy * dt;
    b.x += Math.sin(time / 300 + b.phase) * 0.35;
    if (b.y < 4) {
      b.el.remove();
      bubbles.splice(i, 1);
      continue;
    }
    b.el.style.transform = "translate(" + (b.x - b.r).toFixed(1) + "px," + (b.y - b.r).toFixed(1) + "px)";
  }
}

let ambientTimer = 0;
function spawners(dt) {
  const W = tankW(), H = tankH();
  if (W < 20) return;

  state.items.forEach((item) => {
    if (item.kind !== "decor") return;
    const r = rt.get(item.id);
    const { w } = itemSize(item);
    // aerator – stalni mlaz mjehurica
    if (item.type === "aerator" && !r.falling && Math.random() < dt * 9) {
      spawnBubble(item.x * W + w / 2 + rand(-6, 6), item.y * H + 6, rand(2, 6));
    }
    // sanduk s blagom – povremeno se otvori i pusti oblak mjehurica
    if (item.type === "skrinja" && !r.falling) {
      r.chestTimer = (r.chestTimer == null ? rand(2, 6) : r.chestTimer) - dt;
      if (r.chestTimer <= 0 && !r.open) {
        r.open = true;
        r.img.src = DECOR.skrinja.urlOpen;
        for (let k = 0; k < 16; k++) {
          setTimeout(() => spawnBubble(item.x * W + w * rand(0.3, 0.7), item.y * H + w * 0.3, rand(2, 7)), k * 60);
        }
        setTimeout(() => {
          r.open = false;
          r.img.src = DECOR.skrinja.url;
        }, 2200);
        r.chestTimer = rand(7, 12);
      }
    }
  });

  // ambijentalni mjehurici iz pijeska
  ambientTimer -= dt;
  if (ambientTimer <= 0) {
    ambientTimer = rand(0.8, 1.8);
    spawnBubble(rand(W * 0.05, W * 0.95), H * SAND_TOP, rand(2, 4));
  }
}

function updateDecorFall(dt) {
  const H = tankH();
  if (H < 20) return;
  state.items.forEach((item) => {
    if (item.kind !== "decor") return;
    const r = rt.get(item.id);
    if (!r || !r.falling || r.dragging) return;
    const { w, h } = itemSize(item);
    r.vy = Math.min(r.vy + 380 * dt, 260);   // voda usporava pad
    let top = item.y * H + r.vy * dt;
    const rest = r.restBottom * H - h;
    if (top >= rest) {
      top = rest;
      r.falling = false;
      for (let i = 0; i < 5; i++) spawnBubble(item.x * tankW() + rand(0, w), r.restBottom * H - 4, rand(2, 4));
      scheduleSave();
    }
    item.y = top / H;
    placeEl(item);
  });
}

// ======================================================================
//  SIMULACIJA: KISEONIK, CISTOCA, SITOST
// ======================================================================
let lastStats = { oxygen: 100, clean: 100, food: 100, health: 100 };

function findConflict() {
  const alive = aliveFish();
  for (let i = 0; i < alive.length; i++) {
    for (let j = i + 1; j < alive.length; j++) {
      if (conflicts(alive[i].type, alive[j].type)) return [alive[i].type, alive[j].type];
    }
  }
  return null;
}

function computeStats() {
  const fish = fishList();
  const alive = fish.filter((f) => !f.dead);
  const decor = state.items.filter((i) => i.kind === "decor");
  let oxy = 50;
  decor.forEach((d) => {
    const def = DECOR[d.type];
    oxy += def.cat === "biljka" && state.night ? def.oxygen * 0.4 : def.oxygen;
  });
  oxy -= alive.length * 3.5;
  oxy = clamp(Math.round(oxy), 0, 100);
  const sat = alive.length ? Math.round(100 - alive.reduce((s, f) => s + f.hunger, 0) / alive.length) : 100;
  const clean = Math.round(state.cleanliness);
  const health = Math.round((oxy + sat + clean) / 3);
  return {
    oxygen: oxy, clean: clean, food: sat, health: health,
    fish: alive.length,
    dead: fish.length - alive.length,
    plants: decor.filter((d) => DECOR[d.type].cat === "biljka").length,
    decor: decor.filter((d) => DECOR[d.type].cat !== "biljka").length,
    top: alive.filter((f) => FISH[f.type].zone === "povrsina").length,
    mid: alive.filter((f) => FISH[f.type].zone === "sredina").length,
    bot: alive.filter((f) => FISH[f.type].zone === "dno").length
  };
}

function simulate(dt) {
  const fish = fishList();
  const alive = fish.filter((f) => !f.dead).length;
  const dead = fish.length - alive;
  const plants = state.items.filter((i) => i.kind === "decor" && DECOR[i.type].cat === "biljka").length;
  const sponges = state.items.filter((i) => i.kind === "decor" && DECOR[i.type].filter).length;
  const plantFactor = Math.max(0.3, 1 - plants * 0.08 - sponges * 0.15);
  // ribe prljaju vodu, a uginule ribe jos i vise
  state.cleanliness = clamp(state.cleanliness - dt * (alive * 0.012 * plantFactor + dead * 0.15), 0, 100);
  murk.style.opacity = ((100 - state.cleanliness) / 100 * 0.55).toFixed(3);
}

function setBar(id, val) {
  const bar = document.getElementById(id + "Bar");
  bar.style.width = val + "%";
  bar.style.background = val >= 60 ? "#2ecc71" : val >= 35 ? "#f39c12" : "#e74c3c";
  document.getElementById(id + "Val").textContent = val + "%";
}

function updateStatsPanel() {
  const s = computeStats();
  lastStats = s;
  setBar("oxy", s.oxygen);
  setBar("clean", s.clean);
  setBar("food", s.food);
  document.getElementById("cntFish").textContent = s.fish;
  document.getElementById("cntMax").textContent = COMFORT_FISH + " preporučeno";
  document.getElementById("cntTop").textContent = s.top;
  document.getElementById("cntMid").textContent = s.mid;
  document.getElementById("cntBot").textContent = s.bot;
  document.getElementById("cntPlants").textContent = s.plants;
  document.getElementById("cntDecor").textContent = s.decor;
  document.getElementById("cntDead").textContent = s.dead;

  let face = "smile", color = "#27ae60", text = "Ribe su sretne";
  if (s.health < 30) { face = "alert"; color = "#e74c3c"; text = "Hitno intervenišite!"; }
  else if (s.health < 50) { face = "frown"; color = "#e67e22"; text = "Ribe su pod stresom"; }
  else if (s.health < 75) { face = "meh"; color = "#f39c12"; text = "Moglo bi bolje"; }
  if (s.dead) { face = "frown"; color = "#e74c3c"; text = "Ima uginulih riba"; }
  if (!state.items.length) { face = "fish"; color = "#6b7c93"; text = "Akvarijum čeka stanare"; }
  const faceEl = document.getElementById("healthFace");
  if (faceEl.dataset.face !== face) {
    faceEl.innerHTML = ikona(face);
    faceEl.dataset.face = face;
  }
  faceEl.style.color = color;
  document.getElementById("healthText").textContent = text + " (" + s.health + "%)";

  const conflict = state.fights ? findConflict() : null;
  let warn = "";
  if (s.dead) warn = "Ukloni uginule ribe – zagađuju vodu!";
  else if (s.oxygen < 35) warn = "Premalo kiseonika – dodaj biljke ili aerator.";
  else if (s.fish && s.food < 35) warn = "Ribe su gladne – nahrani ih!";
  else if (s.clean < 40) warn = "Voda je prljava – klikni Očisti vodu.";
  else if (s.fish > COMFORT_FISH) warn = "Akvarijum je prenaseljen!";
  else if (conflict) {
    warn = conflict[0] === conflict[1]
      ? "Imaš više jedinki vrste " + speciesLower(conflict[0]) + " – tući će se!"
      : FISH[conflict[0]].name + " i " + speciesLower(conflict[1]) + " se ne slažu – razdvoji ih.";
  }
  document.getElementById("warning").textContent = warn;
  document.getElementById("removeDeadBtn").hidden = !s.dead;
  updateSelLive();
}

document.getElementById("removeDeadBtn").addEventListener("click", () => {
  const dead = fishList().filter((f) => f.dead);
  dead.forEach((f) => removeItem(f.id));
  toast("Uklonjeno uginulih riba: " + dead.length);
  updateStatsPanel();
});

// ======================================================================
//  GLAVNA PETLJA ANIMACIJE
// ======================================================================
let lastTime = performance.now();
let statsTimer = 0;
let saveTimer = 0;

function loop(time) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (time - lastTime) / 1000);
  lastTime = time;
  if (!paused) {
    simTime += dt;
    updateFish(dt, time);
    updateFood(dt, time);
    updateBubbles(dt, time);
    updateDecorFall(dt);
    spawners(dt);
    simulate(dt);
    saveTimer += dt;
    if (saveTimer > 15) { saveTimer = 0; saveState(true); }
  }
  statsTimer += dt;
  if (statsTimer > 0.5) { statsTimer = 0; updateStatsPanel(); }
}

// ======================================================================
//  VODA, POZADINA, DAN/NOC, ZONE, IMENA, BORBE, PAUZA
// ======================================================================
function waterStops(hex) {
  return [mix(hex, 255, 0.35), hex, mix(hex, 0, 0.5)];
}

function applyWater(hex) {
  state.water = hex;
  waterColor.value = hex;
  const s = waterStops(hex);
  tank.style.background = "linear-gradient(180deg, " + s[0] + " 0%, " + s[1] + " 45%, " + s[2] + " 100%)";
}

function applyWall(kind) {
  state.wall = kind;
  backWall.value = kind;
  if (kind === "none") backWallImg.style.display = "none";
  else {
    backWallImg.style.display = "block";
    backWallImg.src = wallImgEls[kind].src;
  }
}

waterColor.addEventListener("input", () => {
  applyWater(waterColor.value);
  waterPreset.value = "";
  scheduleSave();
});
waterPreset.addEventListener("change", () => {
  if (!waterPreset.value) return;
  applyWater(waterPreset.value);
  scheduleSave();
});
backWall.addEventListener("change", () => {
  applyWall(backWall.value);
  scheduleSave();
});

const nightBtn = document.getElementById("nightBtn");
const zonesBtn = document.getElementById("zonesBtn");
const namesBtn = document.getElementById("namesBtn");
const fightBtn = document.getElementById("fightBtn");
const pauseBtn = document.getElementById("pauseBtn");

function applyToggles() {
  tank.classList.toggle("night", state.night);
  nightBtn.classList.toggle("on", state.night);
  nightBtn.innerHTML = ikona("moon") + " Noć";
  tank.classList.toggle("show-zones", state.zones);
  zonesBtn.classList.toggle("on", state.zones);
  zonesBtn.innerHTML = ikona("compass") + " Zone";
  tank.classList.toggle("show-names", state.names);
  namesBtn.classList.toggle("on", state.names);
  fightBtn.classList.toggle("on", state.fights);
  fightBtn.innerHTML = ikona("swords") + " Borbe";
}

nightBtn.addEventListener("click", () => {
  state.night = !state.night;
  applyToggles();
  toast(state.night ? "Laku noć – ribe usporavaju, a neonke svijetle." : "Dobro jutro!", 2000);
  scheduleSave();
});

zonesBtn.addEventListener("click", () => {
  state.zones = !state.zones;
  applyToggles();
  aliveFish().forEach(newTarget);
  toast(state.zones ? "Ribe se sortiraju u svoje zone staništa" : "Ribe slobodno plivaju po cijelom akvarijumu", 2200);
  scheduleSave();
});

namesBtn.addEventListener("click", () => {
  state.names = !state.names;
  applyToggles();
  scheduleSave();
});

fightBtn.addEventListener("click", () => {
  state.fights = !state.fights;
  if (!state.fights) stopAllFights();
  applyToggles();
  toast(state.fights ? "Agresivne ribe će se tući kao u pravom akvarijumu" : "Mir u akvarijumu – nema borbi", 2200);
  scheduleSave();
});

pauseBtn.addEventListener("click", () => {
  paused = !paused;
  tank.classList.toggle("paused", paused);
  pauseBtn.classList.toggle("on", paused);
  pauseBtn.innerHTML = paused ? ikona("play") + "Nastavi" : ikona("pause") + "Pauza";
});

document.getElementById("feedBtn").addEventListener("click", feedAll);

document.getElementById("cleanBtn").addEventListener("click", () => {
  state.cleanliness = 100;
  foods.filter((f) => f.landed).forEach((f) => f.el.remove());
  foods = foods.filter((f) => !f.landed);
  for (let i = 0; i < 30; i++) {
    setTimeout(() => spawnBubble(rand(0, tankW()), tankH() * SAND_TOP, rand(2, 6)), i * 25);
  }
  toast("Voda je čista kao suza");
  scheduleSave();
});

// ======================================================================
//  "IZNENADI ME" – nasumican, ali uravnotezen akvarijum (bez vrsta koje se tuku)
// ======================================================================
function randomAquarium() {
  clearAll();
  const W = tankW(), H = tankH();
  const presets = ["#1593c9", "#2e8b6e", "#19b3b1", "#0b3d78", "#5b3f9e"];
  applyWater(pick(presets));
  waterPreset.value = state.water;

  // dekor rasporedimo u "slotove" duz dna da se ne preklapaju previse
  const decorTypes = ["kelp", "kelp", "trava", "trava", "anubias", pick(["dvorac", "skrinja"]), pick(["koral", "kamenje"]), pick(["skoljka", "zvijezda"]), "aerator"];
  const slots = decorTypes.length;
  const order = decorTypes.map((t, i) => i).sort(() => Math.random() - 0.5);
  decorTypes.forEach((type, i) => {
    const s = +rand(0.85, 1.2).toFixed(2);
    const { w, h } = itemSize({ kind: "decor", type: type, s: s });
    const slotX = ((order[i] + 0.5) / slots) * W;
    const x = clamp(slotX - w / 2 + rand(-20, 20), 0, W - w);
    const bottom = rand(SAND_REST[0], SAND_REST[1]) * H;
    createItem("decor", type, { x: x / W, y: (bottom - h) / H, s: s, flip: Math.random() < 0.5, animateIn: false });
  });

  // ribe po zonama – biramo samo vrste koje se slazu sa vec izabranim
  const byZone = { povrsina: [], sredina: [], dno: [] };
  for (const k in FISH) byZone[FISH[k].zone].push(k);
  const chosen = [];
  [["povrsina", 3], ["sredina", 6], ["dno", 2]].forEach(([zone, n]) => {
    for (let i = 0; i < n; i++) {
      const ok = byZone[zone].filter((t) => !chosen.some((c) => conflicts(c, t)));
      const type = ok.length ? pick(ok) : byZone[zone].find((t) => !AGGRESSION[t]);
      chosen.push(type);
      const { w, h } = itemSize({ kind: "fish", type: type, s: 1 });
      const cy = rand(ZONES[zone][0], ZONES[zone][1]) * H;
      createItem("fish", type, { x: rand(0, W - w) / W, y: (cy - h / 2) / H, animateIn: false });
    }
  });
  state.cleanliness = 100;
  selectItem(null);
  scheduleSave();
}

document.getElementById("randomBtn").addEventListener("click", () => {
  randomAquarium();
  toast("Novi akvarijum je spreman");
});

// ======================================================================
//  CUVANJE U LOCALSTORAGE
// ======================================================================
let saveDebounce = null;
function scheduleSave() {
  clearTimeout(saveDebounce);
  saveDebounce = setTimeout(() => saveState(true), 700);
}

function saveState(silent) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (!silent) toast("Akvarijum je snimljen u pretraživač");
  } catch (e) {
    if (!silent) toast("Snimanje nije uspjelo (localStorage nije dostupan).");
  }
}

function loadState() {
  let data = null;
  try {
    data = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch (e) {
    data = null;
  }
  if (!data || !Array.isArray(data.items)) return false;

  state.water = data.water || state.water;
  state.wall = data.wall || "rocks";
  state.night = !!data.night;
  state.zones = data.zones !== false;
  state.names = !!data.names;
  state.fights = data.fights !== false;
  state.cleanliness = typeof data.cleanliness === "number" ? data.cleanliness : 100;

  data.items.forEach((it) => {
    const def = it.kind === "fish" ? FISH[it.type] : DECOR[it.type];
    if (!def) return;
    const item = createItem(it.kind, it.type, {
      x: it.x, y: it.y, s: it.s, flip: it.flip, z: it.z, name: it.name,
      hunger: it.hunger, health: it.health, dead: it.dead, cause: it.cause, animateIn: false
    });
    if (item.kind === "decor") startFall(item, true);
  });
  return true;
}

document.getElementById("saveBtn").addEventListener("click", () => saveState(false));

// ======================================================================
//  IZVOZ: PNG i PDF
//  Akvarijum crtamo sami na <canvas> (voda, pozadina, pijesak, ribe, biljke,
//  mjehurici, hrana, noc...). Tako su na slici SVE ribe i biljke.
// ======================================================================
function imagesReady() {
  const imgs = [sandImgEl, wallImgEls.rocks, wallImgEls.hills];
  for (const k in FISH) imgs.push(FISH[k].imgEl, FISH[k].deadImgEl);
  for (const k in DECOR) {
    imgs.push(DECOR[k].imgEl);
    if (DECOR[k].openImgEl) imgs.push(DECOR[k].openImgEl);
  }
  return Promise.all(imgs.map((img) => (img.complete && img.naturalWidth ? Promise.resolve() : img.decode().catch(() => {}))));
}

function drawItem(ctx, item, W, H) {
  const def = defOf(item);
  const r = rt.get(item.id);
  const { w, h } = itemSize(item);
  let img = def.imgEl;
  if (item.dead) img = def.deadImgEl;
  else if (r && r.open && def.openImgEl) img = def.openImgEl;
  ctx.save();
  ctx.translate(item.x * W + w / 2, item.y * H + h / 2);
  if (item.kind === "fish") {
    ctx.scale(r ? r.dir : 1, item.dead ? -1 : 1);
    ctx.rotate(((r ? r.tilt : 0) * Math.PI) / 180);
  } else if (item.flip) {
    ctx.scale(-1, 1);
  }
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}

function drawNameTag(ctx, item, W, H) {
  const { w } = itemSize(item);
  ctx.font = "bold 11px Segoe UI, Arial, sans-serif";
  const tw = ctx.measureText(item.name).width + 14 + (item.dead ? 14 : 0);
  const x = item.x * W + w / 2, y = item.y * H - 20;
  ctx.fillStyle = item.dead ? "rgba(80,0,0,0.6)" : "rgba(0,0,0,0.45)";
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x - tw / 2, y, tw, 16, 8);
  else ctx.rect(x - tw / 2, y, tw, 16);
  ctx.fill();
  if (item.dead) crtajIkonu(ctx, "skull", x - tw / 2 + 12, y + 8, 11, "#ffffff", 2.4);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(item.name, x + (item.dead ? 7 : 0), y + 8.5);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

async function renderTank(scale) {
  await imagesReady();
  const W = tankW(), H = tankH();
  const c = document.createElement("canvas");
  c.width = Math.round(W * scale);
  c.height = Math.round(H * scale);
  const ctx = c.getContext("2d");
  ctx.scale(scale, scale);

  // 1) voda
  const st = waterStops(state.water);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, st[0]);
  g.addColorStop(0.45, st[1]);
  g.addColorStop(1, st[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // 2) pozadina (stijene / brezuljci)
  if (state.wall !== "none") ctx.drawImage(wallImgEls[state.wall], 0, H * 0.25, W, H * 0.75);

  // 3) povrsina vode
  const sg = ctx.createLinearGradient(0, 0, 0, 14);
  sg.addColorStop(0, "rgba(255,255,255,0.55)");
  sg.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, W, 14);
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.fillRect(0, 0, W, 2);

  // 4) pijesak, biljke, dekor i ribe – po dubini (z-index), kao na ekranu
  const sorted = state.items.slice().sort((a, b) => a.z - b.z);
  let sandDrawn = false;
  const drawSand = () => ctx.drawImage(sandImgEl, 0, H * 0.84, W, H * 0.16);
  const glowing = [];
  sorted.forEach((item) => {
    if (!sandDrawn && item.z >= 50) { drawSand(); sandDrawn = true; }
    if (state.night && item.type === "neonka" && !item.dead) glowing.push(item);
    else drawItem(ctx, item, W, H);
  });
  if (!sandDrawn) drawSand();

  // 5) hrana i mjehurici
  foods.forEach((f) => {
    ctx.globalAlpha = f.landed ? Math.max(0, 1 - f.age / 40) : 1;
    ctx.fillStyle = "#c8641e";
    ctx.fillRect(f.x - 3, f.y - 2, 7, 5);
  });
  ctx.globalAlpha = 1;
  bubbles.forEach((b) => {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });

  // 6) mutna voda i noc
  const murkOpacity = (100 - state.cleanliness) / 100 * 0.55;
  if (murkOpacity > 0.005) {
    ctx.fillStyle = "rgba(96,112,40," + murkOpacity.toFixed(3) + ")";
    ctx.fillRect(0, 0, W, H);
  }
  if (state.night) {
    const ng = ctx.createLinearGradient(0, 0, 0, H);
    ng.addColorStop(0, "rgba(10,16,60,0.55)");
    ng.addColorStop(1, "rgba(2,4,20,0.78)");
    ctx.fillStyle = ng;
    ctx.fillRect(0, 0, W, H);
    ctx.shadowColor = "#20e4ff";
    ctx.shadowBlur = 12;
    glowing.forEach((item) => drawItem(ctx, item, W, H));
    ctx.shadowBlur = 0;
  }

  // 7) imena riba
  if (state.names) fishList().forEach((f) => drawNameTag(ctx, f, W, H));
  return c;
}

function downloadDataUrl(url, filename) {
  const link = document.createElement("a");
  link.download = filename;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

async function savePNG() {
  const canvas = await renderTank(2);
  downloadDataUrl(canvas.toDataURL("image/png"), "akvarijum.png");
  toast("Slika akvarijuma je preuzeta", 1800);
}

// Tekstualni sazetak akvarijuma (za PDF i email)
function summary() {
  const s = computeStats();
  const counts = {};
  aliveFish().forEach((f) => (counts[f.type] = (counts[f.type] || 0) + 1));
  const fishLines = Object.keys(counts).map((t) => FISH[t].name + " × " + counts[t] + "  (" + ZONE_NAMES[FISH[t].zone] + ")");
  const named = aliveFish().map((f) => f.name + " – " + speciesLower(f.type));
  const deadLines = fishList().filter((f) => f.dead).map((f) => f.name + " – " + speciesLower(f.type) + " (" + f.cause + ")");
  const dcounts = {};
  state.items.filter((i) => i.kind === "decor").forEach((d) => (dcounts[d.type] = (dcounts[d.type] || 0) + 1));
  const decorLines = Object.keys(dcounts).map((t) => DECOR[t].name + " × " + dcounts[t]);
  return { s: s, fishLines: fishLines, named: named, deadLines: deadLines, decorLines: decorLines };
}

// Izvjestaj kao slika: naslov + slika akvarijuma + statistika.
// Tekst crtamo na canvas (ne preko jsPDF fontova) da bi slova č, ć, đ, š, ž bila ispravna.
// Logo akademije za izvještaje (učita se jednom iz data URL-a)
const reportLogo = new Image();
if (typeof IPI_LOGO !== "undefined") reportLogo.src = IPI_LOGO;

function buildReport(shot) {
  const sum = summary();
  const pad = 60;
  const W = shot.width + pad * 2;
  const headerH = 170;
  const colLines = Math.max(sum.fishLines.length + (sum.s.dead ? 1 : 0), sum.decorLines.length, 6);
  const infoH = 120 + colLines * 40 + 80;
  const H = headerH + shot.height + infoH;

  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);

  const grad = ctx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, "#0f2740");
  grad.addColorStop(1, "#1e88c7");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, headerH - 30);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 56px Segoe UI, Arial, sans-serif";
  ctx.fillText("Moj akvarijum", pad, 80);
  if (reportLogo.complete && reportLogo.naturalWidth) {
    // bijeli krug iza logoa, u desnom uglu zaglavlja
    const L = 110, lx = W - pad - L, ly = 15;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(lx + L / 2, ly + L / 2, L / 2 + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(reportLogo, lx, ly, L, L);
  }
  ctx.font = "28px Segoe UI, Arial, sans-serif";
  ctx.fillText("Snimljeno: " + new Date().toLocaleString("bs-BA"), pad, 120);

  ctx.drawImage(shot, pad, headerH);

  let y = headerH + shot.height + 70;
  const col2 = pad + (W - pad * 2) / 2;
  ctx.fillStyle = "#0f2740";
  ctx.font = "bold 34px Segoe UI, Arial, sans-serif";
  ctx.fillText("Stanovnici (" + sum.s.fish + ")", pad, y);
  ctx.fillText("Biljke i dekor", col2, y);
  ctx.font = "28px Segoe UI, Arial, sans-serif";
  ctx.fillStyle = "#33495c";
  const left = sum.fishLines.length ? sum.fishLines.map((l) => "• " + l) : ["—"];
  if (sum.s.dead) left.push("• Uginule ribe: " + sum.s.dead);
  left.forEach((l, i) => ctx.fillText(l, pad, y + 48 + i * 40));
  (sum.decorLines.length ? sum.decorLines : ["—"]).forEach((l, i) => ctx.fillText("• " + l, col2, y + 48 + i * 40));

  y += 48 + colLines * 40 + 10;
  ctx.fillStyle = "#0f2740";
  ctx.font = "bold 30px Segoe UI, Arial, sans-serif";
  ctx.fillText("Kiseonik: " + sum.s.oxygen + "%    Čistoća: " + sum.s.clean + "%    Sitost: " + sum.s.food + "%    Zdravlje: " + sum.s.health + "%", pad, y);
  ctx.font = "22px Segoe UI, Arial, sans-serif";
  ctx.fillStyle = "#8aa0b2";
  ctx.fillText("Web programiranje 2025 © Internacionalna poslovno-informaciona akademija Tuzla", pad, H - 30);
  return c;
}

async function savePDF() {
  if (!(window.jspdf && window.jspdf.jsPDF)) {
    toast("Biblioteka jsPDF nije učitana – provjeri internet konekciju.", 3500);
    return;
  }
  const shot = await renderTank(2);
  const report = buildReport(shot);
  const { jsPDF } = window.jspdf;
  const landscape = report.width > report.height;
  const pdf = new jsPDF({ orientation: landscape ? "landscape" : "portrait", unit: "mm", format: "a4" });
  const pw = pdf.internal.pageSize.getWidth(), ph = pdf.internal.pageSize.getHeight();
  const m = 8;
  const ratio = Math.min((pw - 2 * m) / report.width, (ph - 2 * m) / report.height);
  const w = report.width * ratio, h = report.height * ratio;
  pdf.addImage(report.toDataURL("image/jpeg", 0.92), "JPEG", (pw - w) / 2, m, w, h);
  pdf.save("akvarijum.pdf");
  toast("PDF je preuzet", 1800);
}

document.getElementById("pngBtn").addEventListener("click", savePNG);
document.getElementById("pdfBtn").addEventListener("click", savePDF);

// ======================================================================
//  MODALI (preuzeto i prosireno sa Kanban stranice)
// ======================================================================
const mailModal = document.getElementById("mailModal");
const mailInput = document.getElementById("mailInput");
const mailError = document.getElementById("mailError");
const clearModal = document.getElementById("clearModal");
const helpModal = document.getElementById("helpModal");

document.getElementById("mailBtn").addEventListener("click", () => {
  mailModal.style.display = "block";
  mailError.textContent = "";
  mailInput.focus();
});

document.getElementById("mailSend").addEventListener("click", sendMail);
mailInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") sendMail();
});

function sendMail() {
  const email = mailInput.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    mailError.textContent = "Unesite ispravnu email adresu.";
    mailInput.focus();
    return;
  }
  const attach = document.getElementById("mailAttach").checked;
  const sum = summary();
  const lines = [
    "Pozdrav!",
    "",
    "Šaljem ti svoj interaktivni akvarijum.",
    "",
    "Stanovnici (" + sum.s.fish + "):",
    ...(sum.named.length ? sum.named.map((l) => " - " + l) : [" - nema živih riba"]),
    ""
  ];
  if (sum.deadLines.length) lines.push("Uginule ribe:", ...sum.deadLines.map((l) => " - " + l), "");
  lines.push(
    "Biljke i dekor:",
    ...(sum.decorLines.length ? sum.decorLines.map((l) => " - " + l) : [" - ništa"]),
    "",
    "Stanje: kiseonik " + sum.s.oxygen + "%, čistoća " + sum.s.clean + "%, sitost " + sum.s.food + "%, zdravlje " + sum.s.health + "%.",
    "",
    attach ? "U prilogu je akvarijum.pdf." : "",
    "Pozdrav"
  );
  const href = "mailto:" + encodeURIComponent(email) +
    "?subject=" + encodeURIComponent("Moj akvarijum") +
    "&body=" + encodeURIComponent(lines.join("\r\n"));

  if (attach) savePDF();                  // PDF se preuzme da ga korisnik prilozi
  const a = document.createElement("a");
  a.href = href;
  document.body.appendChild(a);
  a.click();
  a.remove();
  mailModal.style.display = "none";
  toast(attach ? "Otvaram email… PDF je preuzet – priloži ga u poruku." : "Otvaram email program.", 3500);
}

document.getElementById("mailCancel").addEventListener("click", () => {
  mailModal.style.display = "none";
});

document.getElementById("clearBtn").addEventListener("click", () => {
  clearModal.style.display = "block";
});
document.getElementById("clearYes").addEventListener("click", () => {
  clearAll();
  saveState(true);
  clearModal.style.display = "none";
  toast("Akvarijum je ispražnjen");
});
document.getElementById("clearNo").addEventListener("click", () => {
  clearModal.style.display = "none";
});

document.getElementById("helpBtn").addEventListener("click", () => (helpModal.style.display = "block"));
document.getElementById("helpClose").addEventListener("click", () => (helpModal.style.display = "none"));

window.addEventListener("click", (e) => {
  [mailModal, clearModal, helpModal].forEach((m) => {
    if (e.target === m) m.style.display = "none";
  });
});

// ======================================================================
//  TASTATURA
// ======================================================================
document.addEventListener("keydown", (e) => {
  const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName);
  if (e.key === "Escape") {
    [mailModal, clearModal, helpModal].forEach((m) => (m.style.display = "none"));
    selectItem(null);
    return;
  }
  if (typing) return;
  const item = selectedId && findItem(selectedId);
  if (!item) return;
  if (e.key === "Delete" || e.key === "Backspace") {
    e.preventDefault();
    removeItem(item.id);
  }
  if (e.key === "f" || e.key === "F") flipItem(item);
});

// Prilagodi pozicije kad se promijeni velicina prozora (i kad se stranica ponovo prikaze)
window.addEventListener("resize", placeAll);
if (window.ResizeObserver) new ResizeObserver(placeAll).observe(tank);   // akvarijum mijenja veličinu sa okvirom
window.addEventListener("beforeunload", () => saveState(true));

// ======================================================================
//  POKRETANJE
// ======================================================================
buildPalette();
document.getElementById("sand").src = sandUrl;
if (!loadState()) randomAquarium();
applyWater(state.water);
applyWall(state.wall);
applyToggles();
refreshEmpty();
updateStatsPanel();
requestAnimationFrame(loop);
