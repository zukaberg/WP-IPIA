// ======================================================================
//  3D AKVARIJUM – glavna logika
//  Cisti JavaScript (bez frameworka). 3D prikaz je u engine3d.js,
//  grafike i katalog riba/dekora u grafike.js
// ======================================================================

// ====== DOM elementi ======
const stage = document.getElementById("stage");
const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");
const trash = document.getElementById("trash");
const emptyMsg = document.getElementById("emptyMsg");
const netBadge = document.getElementById("netBadge");
const waterColor = document.getElementById("waterColor");
const waterPreset = document.getElementById("waterPreset");
const shapeSel = document.getElementById("shapeSel");
const sizeSel = document.getElementById("sizeSel");
const roomSel = document.getElementById("roomSel");
const lampSel = document.getElementById("lampSel");
const lampBright = document.getElementById("lampBright");

// ====== Konstante ======
const STORAGE_KEY = "akvarijum3d_v1";
const MAX_FISH = 30;
const HUNGER_RATE = 0.5;       // bodova gladi u sekundi
const AGGRO_RANGE = 40;        // cm – na kojoj udaljenosti agresivna riba primijeti protivnika
const ZONE_SPLIT = [0.34, 0.66];
// zone stanista kao dio visine vode (0 = pijesak, 1 = povrsina)
const ZONE_FRAC = { dno: [0.08, 0.28], sredina: [0.4, 0.6], povrsina: [0.72, 0.92] };
const FREE_FRAC = [0.08, 0.92];

// Hrana sa police
const FOODS = {
  pahuljice: { name: "Pahuljice",       color: "#e8742a", size: 0.7, sink: 2.2, float: 5, hunger: 22, decay: 30, pinch: 7 },
  granule:   { name: "Granule",         color: "#7a4a1e", size: 0.6, sink: 4.5, float: 0, hunger: 26, decay: 35, pinch: 6 },
  tablete:   { name: "Tablete za dno",  color: "#2e8b57", size: 1.2, sink: 8,   float: 0, hunger: 40, decay: 70, pinch: 2, bottomOnly: true },
  crvi:      { name: "Smrznuti crvići", color: "#c0182a", size: 0.9, sink: 3.5, float: 0, hunger: 32, decay: 25, pinch: 4, heal: 12 }
};

const SHELF = [
  { key: "pahuljice",   name: "Pahuljice",      img: JAR_FLAKES,         row: "shelfTop",    use: 10 },
  { key: "granule",     name: "Granule",        img: JAR_PELLETS,        row: "shelfTop",    use: 10 },
  { key: "tablete",     name: "Tablete za dno", img: JAR_TABLETS,        row: "shelfTop",    use: 10 },
  { key: "crvi",        name: "Crvići",         img: JAR_WORMS,          row: "shelfTop",    use: 15 },
  { key: "kondicioner", name: "Kondicioner",    img: BOTTLE_CONDITIONER, row: "shelfBottom", use: 20 },
  { key: "lijek",       name: "Lijek",          img: BOTTLE_MEDICINE,    row: "shelfBottom", use: 25 },
  { key: "mreza",       name: "Mreža",          img: NET_TOOL,           row: "shelfBottom", use: 0 }
];

// ====== Stanje aplikacije ======
let state = {
  items: [],
  water: "#1593c9",
  shape: "pravougaoni",
  size: "srednji",
  room: "dnevna",
  lamp: { mode: "bijela", bright: 85 },
  zones: true,
  names: false,
  fights: true,
  cleanliness: 100,
  shelf: {},
  camera: null
};
SHELF.forEach((s) => (state.shelf[s.key] = 100));

let nextId = 1;
let selectedId = null;
let paused = false;
let simTime = 0;
let foods = [];
let bubbles = [];
let effects = [];
let inks = [];            // oblaci tinte hobotnice
let lastHits = [];
let netMode = false;
const rt = new Map();
const fightToasts = {};

// ====== Slike (za crtanje na canvas) ======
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

// ====== Pomocne funkcije ======
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const defOf = (item) => (item.kind === "fish" ? FISH[item.type] : DECOR[item.type]);
const findItem = (id) => state.items.find((i) => i.id === id);
const fishList = () => state.items.filter((i) => i.kind === "fish");
const aliveFish = () => fishList().filter((f) => !f.dead);
const speciesLower = (type) => FISH[type].name.replace(/\s*\(.*\)/, "").toLowerCase();
const dist3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

function fishSize(item) {
  const def = FISH[item.type];
  const w = def.w * 0.18 * item.s;
  return { w: w, h: w * def.aspect };
}
function decorWidth(item) {
  return DECOR[item.type].w * 0.19 * item.s;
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

// raspon visine (y) zone u kojoj riba zivi
function zoneY(zone) {
  const f = zone ? ZONE_FRAC[zone] : FREE_FRAC;
  const span = geo.waterY - geo.sandY;
  return [geo.sandY + f[0] * span, geo.sandY + f[1] * span];
}
function fishZoneY(item) {
  return state.zones ? zoneY(FISH[item.type].zone) : zoneY(null);
}

function toast(msg, ms) {
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = msg;
  document.getElementById("toasts").appendChild(t);
  setTimeout(() => (t.style.opacity = "0"), ms || 2600);
  setTimeout(() => t.remove(), (ms || 2600) + 500);
}

// Kratki efekat iznad ribe (SVG ikona nacrtana na canvas), npr. srce kad jede
function popEffect(x, y, z, icon, color) {
  effects.push({ x, y, z, icon, color: color || "#ffffff", t0: performance.now() });
}

// Granice u kojima se moze nalaziti srediste ribe
function clampFish(item) {
  const sz = fishSize(item);
  item.y = clamp(item.y, geo.sandY + sz.h * 0.5 + 0.5, geo.waterY - sz.h * 0.5 - 0.3);
  const c = clampXZ(geo, item.x, item.z, item.y, sz.w * 0.45);
  item.x = c[0];
  item.z = c[1];
}
function clampDecor(item) {
  const c = clampXZ(geo, item.x, item.z, geo.sandY, Math.min(decorWidth(item) * 0.3, geo.width * 0.2));
  item.x = c[0];
  item.z = c[1];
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
    for (const key in FISH) if (FISH[key].zone === zone) fishTab.appendChild(paletteItem("fish", key));
  });
  [["biljka", "Biljke", "leaf"], ["dekor", "Dekoracije", "layers"]].forEach(([cat, label, icon]) => {
    const title = document.createElement("div");
    title.className = "zone-title";
    title.innerHTML = ikona(icon) + " " + label;
    decorTab.appendChild(title);
    for (const key in DECOR) if (DECOR[key].cat === cat) decorTab.appendChild(paletteItem("decor", key));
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
  div.addEventListener("dragend", () => stage.classList.remove("drop-over"));
  div.addEventListener("click", () => addFromPalette(kind, type));
  return div;
}

function canAddFish() {
  if (fishList().length >= MAX_FISH) {
    toast("Akvarijum je pun! Najviše " + MAX_FISH + " riba.");
    return false;
  }
  return true;
}

function addFromPalette(kind, type) {
  if (kind === "fish") {
    if (!canAddFish()) return;
    const zr = state.zones ? zoneY(FISH[type].zone) : zoneY(null);
    const y = rand(zr[0], zr[1]);
    const p = randomPointInside(geo, y, 8);
    const item = createItem("fish", type, { x: p.x, y: y, z: p.z });
    selectItem(item.id);
    toast(FISH[type].name + " " + item.name + " je zaplivala u akvarijum", 1800);
  } else {
    const p = randomPointInside(geo, geo.sandY, 6);
    const item = createItem("decor", type, { x: p.x, z: p.z });
    rt.get(item.id).fall = geo.waterY - geo.sandY;     // padne sa povrsine na pijesak
    selectItem(item.id);
  }
}

// ======================================================================
//  POLICA SA HRANOM I PRIBOROM
// ======================================================================
function buildShelf() {
  SHELF.forEach((s) => {
    const div = document.createElement("div");
    div.className = "shelf-item";
    div.draggable = true;
    div.dataset.key = s.key;
    div.title = shelfTitle(s.key);
    div.innerHTML = '<img src="' + svgUrl(s.img) + '" alt=""><span>' + s.name + "</span>" + (s.use ? '<div class="lvl"><i></i></div>' : "");
    div.addEventListener("dragstart", (e) => {
      e.dataTransfer.setData("text/plain", "shelf:" + s.key);
      e.dataTransfer.effectAllowed = "copy";
    });
    div.addEventListener("dragend", () => stage.classList.remove("drop-over"));
    div.addEventListener("click", () => useShelf(s.key, null));
    document.getElementById(s.row).appendChild(div);
  });
  updateShelf();
}

function shelfTitle(key) {
  return {
    pahuljice: "Pahuljice plutaju na površini pa polako tonu – za ribe površine i sredine",
    granule: "Granule brzo tonu – za ribe srednjeg dijela",
    tablete: "Tablete padaju na dno – hrana za somove i ancistruse",
    crvi: "Smrznuti crvići – poslastica koja i liječi (+zdravlje)",
    kondicioner: "Kondicioner čisti vodu (+40% čistoće)",
    lijek: "Lijek vraća zdravlje svim ribama (+35)",
    mreza: "Mreža – klikni pa izaberi ribu koju želiš izvaditi"
  }[key];
}

function updateShelf() {
  document.querySelectorAll(".shelf-item").forEach((el) => {
    const amt = state.shelf[el.dataset.key];
    const bar = el.querySelector(".lvl i");
    if (bar) {
      bar.style.width = amt + "%";
      bar.style.background = amt > 40 ? "#27ae60" : amt > 15 ? "#f39c12" : "#e74c3c";
    }
    el.classList.toggle("empty", amt <= 0);
    el.classList.toggle("active", el.dataset.key === "mreza" && netMode);
  });
}

// point = {x, z, sx, sy} kada je stvar prevucena na odredjeno mjesto
function useShelf(key, point) {
  const s = SHELF.find((i) => i.key === key);
  if (s.use && state.shelf[key] <= 0) {
    state.shelf[key] = 100;
    toast("Kupljeno novo pakovanje: " + s.name);
    updateShelf();
    scheduleSave();
    return;
  }
  if (FOODS[key]) {
    const p = point || randomPointInside(geo, geo.waterY, 6);
    dropFoodPinch(key, p.x, p.z);
    if (!point) toast(FOODS[key].name + " u akvarijumu", 1400);
  } else if (key === "kondicioner") {
    state.cleanliness = clamp(state.cleanliness + 40, 0, 100);
    for (let i = 0; i < 25; i++) {
      const p = randomPointInside(geo, geo.sandY, 3);
      spawnBubble(p.x, geo.sandY + 1, p.z, rand(0.3, 0.8));
    }
    toast("Kondicioner je pročistio vodu", 1800);
  } else if (key === "lijek") {
    const sick = aliveFish();
    sick.forEach((f) => {
      f.health = clamp(f.health + 35, 0, 100);
      popEffect(f.x, f.y + 2, f.z, "pill", "#27ae60");
    });
    toast(sick.length ? "Ribe su dobile lijek – zdravlje +35" : "Nema živih riba za liječenje");
  } else if (key === "mreza") {
    if (point && point.sx != null) {
      const id = pickAt(point.sx, point.sy, true);
      if (id) catchWithNet(id);
      else toast("Mreža nije ništa ulovila – ispusti je na ribu");
    } else {
      setNetMode(!netMode);
    }
    return;
  }
  state.shelf[key] = Math.max(0, state.shelf[key] - s.use);
  updateShelf();
  scheduleSave();
}

function setNetMode(on) {
  netMode = on;
  netBadge.hidden = !on;
  canvas.classList.toggle("net", on);
  updateShelf();
}

function catchWithNet(id) {
  const f = findItem(id);
  if (!f || f.kind !== "fish") return;
  popEffect(f.x, f.y + 3, f.z, "net", "#0f2740");
  toast((f.dead ? "Uginula riba " : "Riba ") + f.name + " je izvađena mrežom");
  removeItem(id);
  setNetMode(false);
}

// ======================================================================
//  KREIRANJE I BRISANJE ELEMENATA
// ======================================================================
function createItem(kind, type, opts) {
  opts = opts || {};
  const item = { id: nextId++, kind: kind, type: type, x: opts.x || 0, z: opts.z || 0 };
  item.s = opts.s || (kind === "fish" ? +rand(0.9, 1.1).toFixed(2) : 1);
  if (kind === "fish") {
    item.y = opts.y != null ? opts.y : (geo.sandY + geo.waterY) / 2;
    item.name = opts.name || freeName();
    item.hunger = opts.hunger != null ? opts.hunger : rand(10, 40);
    item.health = opts.health != null ? opts.health : 100;
    item.dead = !!opts.dead;
    item.cause = opts.cause || "";
  } else {
    item.flip = !!opts.flip;
  }
  state.items.push(item);
  const def = defOf(item);
  rt.set(item.id, {
    face: 1, tilt: 0, wait: 0, tx: 0, ty: 0, tz: 0, vx: 0, vy: 0, vz: 0,
    phase: Math.random() * 6.28, speed: def.speed ? def.speed * 0.13 * rand(0.8, 1.2) : 0,
    dragging: false, fall: 0, fallV: 0, flash: 0, icon: "",
    attack: null, attackUntil: 0, fleeFrom: null, fleeUntil: 0, recoil: 0, fightCd: rand(2, 5)
  });
  if (kind === "fish") {
    clampFish(item);
    newTarget(item);
  } else clampDecor(item);
  refreshEmpty();
  scheduleSave();
  return item;
}

function freeName() {
  const used = new Set(fishList().map((f) => f.name));
  const free = FISH_NAMES.filter((n) => !used.has(n));
  return free.length ? pick(free) : pick(FISH_NAMES) + " " + (fishList().length + 1);
}

function removeItem(id, silent) {
  const item = findItem(id);
  if (!item) return;
  state.items = state.items.filter((i) => i.id !== id);
  rt.delete(id);
  if (selectedId === id) selectItem(null);
  if (cam.follow === id) cam.follow = null;
  if (!silent) {
    const y = item.kind === "fish" ? item.y : geo.sandY + 3;
    for (let i = 0; i < 8; i++) spawnBubble(item.x + rand(-2, 2), y, item.z + rand(-2, 2), rand(0.3, 0.8));
  }
  refreshEmpty();
  scheduleSave();
}

function clearAll() {
  state.items.slice().forEach((i) => removeItem(i.id, true));
  foods = [];
  inks = [];
  state.cleanliness = 100;
}

function refreshEmpty() {
  emptyMsg.style.display = state.items.length ? "none" : "block";
}

// ======================================================================
//  ODABIR I PANEL "ODABRANI ELEMENT"
// ======================================================================
const selBody = document.getElementById("selBody");
const selEmpty = document.getElementById("selEmpty");
const selName = document.getElementById("selName");

function selectItem(id) {
  selectedId = id && findItem(id) ? id : null;
  if (!selectedId) {
    selBody.hidden = true;
    selEmpty.hidden = false;
    return;
  }
  const item = findItem(id), def = defOf(item), isFish = item.kind === "fish";
  selBody.hidden = false;
  selEmpty.hidden = true;
  document.getElementById("selType").textContent = def.name;
  document.getElementById("selZone").textContent = isFish ? "Zona: " + ZONE_NAMES[def.zone] : def.cat === "biljka" ? "Biljka" : "Dekoracija";
  ["selNameRow"].forEach((i) => (document.getElementById(i).style.display = isFish ? "flex" : "none"));
  ["selHungerRow", "selHealthRow"].forEach((i) => (document.getElementById(i).style.display = isFish ? "grid" : "none"));
  document.getElementById("followBtn").style.display = isFish ? "" : "none";
  document.getElementById("inkBtn").style.display = INK_CREATURES.includes(item.type) && !item.dead ? "" : "none";
  selName.value = isFish ? item.name : "";
  let fact = def.fact;
  if (isFish && AGGRESSION[item.type]) fact += " Napada: " + AGGRESSION[item.type].map(speciesLower).join(", ") + ".";
  if (INK_CREATURES.includes(item.type)) fact += " Kad se uplaši, pusti oblak tinte i pobjegne.";
  if (!isFish) {
    if (item.type === "aerator") fact = "Upuhuje zrak i stvara mlaz mjehurića (+" + def.oxygen + " kiseonika).";
    else if (item.type === "skrinja") fact = "Povremeno se otvori i pusti oblak mjehurića. Unutra je blago!";
    else if (item.type === "sundjer") fact = "Sunđer je životinja koja filtrira vodu – voda se sporije prlja.";
    else if (item.type === "brod") fact = "Stara olupina na dnu – ribe se rado skrivaju oko nje.";
    else if (def.cat === "biljka") fact = "Biljke proizvode kiseonik (+" + def.oxygen + "). Više kiseonika daju uz jako svjetlo, a najviše uz ljubičastu lampu.";
    else fact = "Ukrasni element na pijesku. Dupli klik ga okreće.";
  }
  document.getElementById("selFact").textContent = fact;
  updateSelLive();
}

function updateSelLive() {
  const item = selectedId && findItem(selectedId);
  if (!item) return;
  const def = defOf(item);
  const img = document.getElementById("selImg");
  const src = item.dead ? def.deadUrl : def.url;
  if (img.getAttribute("src") !== src) img.src = src;
  document.getElementById("followBtn").classList.toggle("on", cam.follow === item.id);
  const status = document.getElementById("selStatus");
  if (item.kind !== "fish") { status.textContent = ""; return; }
  const r = rt.get(item.id);
  let st = "";
  if (item.dead) st = "Uginula – " + item.cause;
  else if (r.attack) st = "Upravo se bori!";
  else if (r.fleeFrom) st = "Bježi od napadača!";
  else if (item.health < 35) st = "Slaba je – pobrini se za nju.";
  else if (item.hunger > 75) st = "Gladna je.";
  status.textContent = st;
  status.style.color = item.dead || item.health < 35 ? "#c0392b" : "#1d3448";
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
  scheduleSave();
});

function flipItem(item) {
  if (item.kind === "fish") {
    const r = rt.get(item.id);
    r.tx = -item.x * 0.9;
    r.tz = -item.z * 0.9;
    r.wait = 0;
  } else item.flip = !item.flip;
  scheduleSave();
}

document.querySelectorAll(".sel-buttons button").forEach((btn) => {
  btn.addEventListener("click", () => {
    const item = findItem(selectedId);
    if (!item) return;
    const act = btn.dataset.act;
    if (act === "delete") return removeItem(item.id);
    if (act === "flip") return flipItem(item);
    if (act === "ink") return releaseInk(item, "button");
    if (act === "follow") {
      cam.follow = cam.follow === item.id ? null : item.id;
      toast(cam.follow ? "Kamera prati ribu " + item.name : "Kamera više ne prati ribu", 1600);
      updateSelLive();
      return;
    }
    item.s = clamp(+(item.s + (act === "bigger" ? 0.15 : -0.15)).toFixed(2), 0.5, 2.2);
    if (item.kind === "fish") clampFish(item); else clampDecor(item);
    scheduleSave();
  });
});

// ======================================================================
//  MIS / DODIR NA 3D SCENI
// ======================================================================
function localPoint(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

// Koji element je ispod kursora (najblizi kameri)
// Ribe imaju prednost pred biljkama (visoke biljke inace "zaklanjaju" ribe)
function pickAt(sx, sy, fishOnly) {
  let best = null, bestFish = null;
  lastHits.forEach((h) => {
    const item = findItem(h.id);
    if (!item) return;
    const isFish = item.kind === "fish";
    // dekor se hvata samo u srednjem dijelu slike (ne po praznim uglovima)
    const pad = isFish ? 0 : (h.x1 - h.x0) * 0.2;
    if (sx < h.x0 + pad || sx > h.x1 - pad || sy < h.y0 || sy > h.y1) return;
    if (isFish && (!bestFish || h.d < bestFish.d)) bestFish = h;
    if (!isFish && !fishOnly && (!best || h.d < best.d)) best = h;
  });
  const res = bestFish || best;
  return res ? res.id : null;
}

function overTrash(cx, cy) {
  const r = trash.getBoundingClientRect();
  return cx > r.left - 10 && cx < r.right + 10 && cy > r.top - 10 && cy < r.bottom + 10;
}

let drag = null;

canvas.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  const p = localPoint(e);
  canvas.setPointerCapture(e.pointerId);

  if (netMode) {
    const id = pickAt(p.x, p.y, true);
    if (id) catchWithNet(id);
    else toast("Promašaj! Klikni tačno na ribu", 1200);
    return;
  }
  const del = lastHits.deleteBtn;
  if (del && Math.hypot(p.x - del.x, p.y - del.y) < 12) {
    removeItem(del.id);
    return;
  }
  const id = pickAt(p.x, p.y);
  drag = { id: id, sx: p.x, sy: p.y, lx: p.x, ly: p.y, moved: false };
  if (id) {
    const item = findItem(id);
    const q = item.kind === "fish" ? project(item.x, item.y, item.z) : project(item.x, geo.sandY, item.z);
    drag.offX = q.x - p.x;
    drag.offY = q.y - p.y;
    drag.depth = q.depth;
  }
});

canvas.addEventListener("pointermove", (e) => {
  const p = localPoint(e);
  if (!drag) {
    canvas.classList.toggle("over-item", !netMode && !!pickAt(p.x, p.y));
    return;
  }
  if (!drag.moved && Math.hypot(p.x - drag.sx, p.y - drag.sy) < 4) return;
  if (!drag.moved) {
    drag.moved = true;
    canvas.classList.add("dragging");
    if (drag.id) {
      trash.classList.add("active");
      rt.get(drag.id).dragging = true;
      const grabbed = findItem(drag.id);
      if (grabbed && INK_CREATURES.includes(grabbed.type)) releaseInk(grabbed, "grab");
    }
  }
  if (drag.id) {
    const item = findItem(drag.id);
    if (!item) return;
    if (item.kind === "fish") {
      const w = unproject(p.x + drag.offX, p.y + drag.offY, drag.depth);
      item.x = w.x; item.y = w.y; item.z = w.z;
      clampFish(item);
    } else {
      const w = rayToPlaneY(p.x + drag.offX, p.y + drag.offY, geo.sandY);
      if (w) { item.x = w.x; item.z = w.z; clampDecor(item); }
    }
    trash.classList.toggle("hot", overTrash(e.clientX, e.clientY));
  } else {
    // okretanje kamere
    cam.yaw += (p.x - drag.lx) * 0.008;
    cam.pitch = clamp(cam.pitch + (p.y - drag.ly) * 0.005, 0.02, 0.95);
  }
  drag.lx = p.x;
  drag.ly = p.y;
});

function endDrag(e) {
  if (!drag) return;
  const d = drag;
  drag = null;
  canvas.classList.remove("dragging");
  trash.classList.remove("active", "hot");
  if (d.id) {
    const item = findItem(d.id);
    const r = rt.get(d.id);
    if (r) r.dragging = false;
    if (!item) return;
    if (!d.moved) { selectItem(d.id); return; }
    if (overTrash(e.clientX, e.clientY)) {
      removeItem(d.id);
      toast("Uklonjeno", 1400);
      return;
    }
    if (item.kind === "fish" && !item.dead) checkZoneAfterMove(item);
    selectItem(d.id);
    scheduleSave();
  } else if (!d.moved) {
    selectItem(null);
  } else saveCamera();
}
canvas.addEventListener("pointerup", endDrag);
canvas.addEventListener("pointercancel", endDrag);

canvas.addEventListener("dblclick", (e) => {
  const p = localPoint(e);
  const id = pickAt(p.x, p.y);
  if (id) { flipItem(findItem(id)); return; }
  const w = rayToPlaneY(p.x, p.y, geo.waterY);
  if (w && insideXZ(geo, w.x, w.z, geo.waterY, 1)) useShelf("pahuljice", { x: w.x, z: w.z });
});

canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  cam.zoom = clamp(cam.zoom * Math.exp(-e.deltaY * 0.0012), 0.6, 2.4);
  saveCamera();
}, { passive: false });

function checkZoneAfterMove(item) {
  const zr = fishZoneY(item);
  const span = geo.waterY - geo.sandY;
  if (state.zones && (item.y < zr[0] - span * 0.06 || item.y > zr[1] + span * 0.06)) {
    toast(item.name + " (" + speciesLower(item.type) + ") živi u zoni " + ZONE_NAMES[FISH[item.type].zone] + " – vraća se tamo!", 2400);
  }
  newTarget(item);
}

// ====== Ispustanje iz palete i sa police na scenu ======
stage.addEventListener("dragover", (e) => {
  e.preventDefault();
  e.dataTransfer.dropEffect = "copy";
  stage.classList.add("drop-over");
});
stage.addEventListener("dragleave", (e) => {
  if (e.target === stage || e.target === canvas) stage.classList.remove("drop-over");
});
stage.addEventListener("drop", (e) => {
  e.preventDefault();
  stage.classList.remove("drop-over");
  const data = e.dataTransfer.getData("text/plain");
  if (!data || data.indexOf(":") < 0) return;
  const [kind, type] = data.split(":");
  const p = localPoint(e);

  if (kind === "shelf") {
    const w = rayToPlaneY(p.x, p.y, geo.waterY) || { x: 0, z: 0 };
    const c = clampXZ(geo, w.x, w.z, geo.waterY, 3);
    useShelf(type, { x: c[0], z: c[1], sx: p.x, sy: p.y });
    return;
  }
  if (kind === "fish" && FISH[type]) {
    if (!canAddFish()) return;
    const w = unproject(p.x, p.y, view.dist);
    const item = createItem("fish", type, { x: w.x, y: w.y, z: w.z });
    checkZoneAfterMove(item);
    selectItem(item.id);
  } else if (kind === "decor" && DECOR[type]) {
    const w = rayToPlaneY(p.x, p.y, geo.sandY) || { x: 0, z: 0 };
    const item = createItem("decor", type, { x: w.x, z: w.z });
    rt.get(item.id).fall = geo.waterY - geo.sandY;
    selectItem(item.id);
  }
});

// ====== Dugmad za kameru ======
const autoBtn = document.getElementById("autoBtn");
document.querySelectorAll(".cam-controls button").forEach((b) => {
  b.addEventListener("click", () => {
    const a = b.dataset.cam;
    if (a === "left") cam.yaw -= 0.4;
    if (a === "right") cam.yaw += 0.4;
    if (a === "up") cam.pitch = clamp(cam.pitch + 0.15, 0.02, 0.95);
    if (a === "down") cam.pitch = clamp(cam.pitch - 0.15, 0.02, 0.95);
    if (a === "in") cam.zoom = clamp(cam.zoom * 1.2, 0.6, 2.4);
    if (a === "out") cam.zoom = clamp(cam.zoom / 1.2, 0.6, 2.4);
    if (a === "reset") { cam.yaw = -0.5; cam.pitch = 0.26; cam.zoom = 1; cam.follow = null; }
    if (a === "auto") {
      cam.auto = !cam.auto;
      autoBtn.classList.toggle("on", cam.auto);
    }
    saveCamera();
  });
});

function saveCamera() {
  state.camera = { yaw: cam.yaw, pitch: cam.pitch, zoom: cam.zoom };
  scheduleSave();
}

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
  r.icon = "";
  popEffect(item.x, item.y + 3, item.z, "skull", "#4a4a4a");
  toast("" + item.name + " (" + speciesLower(item.type) + ") je uginula – " + item.cause + ".", 4000);
  if (selectedId === item.id) selectItem(item.id);
  scheduleSave();
}

function startFight(att, tgt) {
  const ra = rt.get(att.id), rtg = rt.get(tgt.id);
  ra.attack = tgt.id;
  ra.attackUntil = simTime + rand(4, 6.5);
  ra.recoil = 0;
  if ((AGGRESSION[tgt.type] || []).includes(att.type)) {
    if (!rtg.attack) {
      rtg.attack = att.id;
      rtg.attackUntil = ra.attackUntil;
      rtg.recoil = 0;
    }
  } else {
    rtg.fleeFrom = att.id;
    rtg.fleeUntil = ra.attackUntil;
  }
  const key = [att.id, tgt.id].sort().join("-");
  if (fightToasts[key] && simTime - fightToasts[key] < 25) return;
  fightToasts[key] = simTime;
  let msg;
  if (att.type === tgt.type) msg = "" + att.name + " i " + tgt.name + " (" + speciesLower(att.type) + ") se tuku!";
  else if (att.type === "skalara") msg = "Skalara " + att.name + " lovi neonku " + tgt.name + "!";
  else if (att.type === "borac") msg = "Borac " + att.name + " grize peraje gupiju " + tgt.name + "!";
  else if (att.type === "hobotnica") msg = "Hobotnica " + att.name + " lovi raka " + tgt.name + "!";
  else msg = "" + att.name + " napada " + tgt.name + "!";
  toast(msg, 2600);
}

function hit(att, tgt) {
  const predator = (att.type === "skalara" && tgt.type === "neonka") || att.type === "hobotnica";
  damage(tgt, predator ? rand(18, 28) : rand(10, 17), "fight", att);
  popEffect((att.x + tgt.x) / 2, (att.y + tgt.y) / 2 + 2, (att.z + tgt.z) / 2, "zap", predator ? "#c0392b" : "#e67e22");
  for (let i = 0; i < 3; i++) spawnBubble(tgt.x, tgt.y, tgt.z, rand(0.3, 0.6));
  const r = rt.get(tgt.id);
  if (r && !tgt.dead) r.flash = 0.25;
}

function stopAllFights() {
  rt.forEach((r) => { r.attack = null; r.fleeFrom = null; });
}

// ======================================================================
//  KRETANJE RIBA U 3D
// ======================================================================
function newTarget(item) {
  const r = rt.get(item.id);
  if (!r) return;
  const sz = fishSize(item);
  const zr = fishZoneY(item);
  const y = rand(zr[0], zr[1]);
  let p = randomPointInside(geo, y, sz.w * 0.6);
  // vise plivanja s kraja na kraj
  if (Math.hypot(p.x - item.x, p.z - item.z) < geo.width * 0.2) p = randomPointInside(geo, y, sz.w * 0.6);
  r.tx = p.x; r.ty = y; r.tz = p.z;
}

function updateFish(dt) {
  const oxygen = lastStats.oxygen;
  const light = lightInfo();
  const speedMul = (light.level < 0.35 ? 0.55 : 1) * (oxygen < 30 ? 0.6 : 1);
  const span = geo.waterY - geo.sandY;

  fishList().forEach((item) => {
    const r = rt.get(item.id);
    if (!r) return;
    const sz = fishSize(item);
    r.flash = Math.max(0, r.flash - dt);

    // ---- uginula riba izroni i pluta na povrsini ----
    if (item.dead) {
      if (r.dragging) return;
      item.y = Math.min(geo.waterY - sz.h * 0.35, item.y + 3 * dt);
      r.tilt = Math.sin(simTime * 0.7 + r.phase) * 0.12;
      return;
    }

    // ---- glad i zdravlje ----
    item.hunger = clamp(item.hunger + dt * HUNGER_RATE, 0, 100);
    let dmg = 0, cause = null;
    if (item.hunger >= 100) { dmg += 1.6; cause = "hunger"; }
    if (oxygen < 15) { dmg += 2.2; cause = "oxygen"; }
    else if (oxygen < 30) { dmg += 0.6; cause = cause || "oxygen"; }
    if (state.cleanliness < 15) { dmg += 0.8; cause = cause || "dirty"; }
    if (dmg > 0) damage(item, dmg * dt, cause);
    else if (item.hunger < 70 && !r.attack && !r.fleeFrom) item.health = clamp(item.health + 0.6 * dt, 0, 100);
    if (item.dead || r.dragging) return;

    // ---- borbe ----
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
        const d = dist3(o, item);
        if (d < bestD) { bestD = d; best = o; }
      });
      if (best) startFight(item, best);
    }

    // ---- hobotnica: tinta kad se uplaši ----
    r.inkCd = Math.max(0, (r.inkCd || 0) - dt);
    if (INK_CREATURES.includes(item.type) && r.inkCd <= 0) {
      const scary = aliveFish().some((o) => o !== item && AGGRESSION[o.type] && !(AGGRESSION[item.type] || []).includes(o.type) && dist3(o, item) < 14);
      if ((scary && Math.random() < dt * 0.8) || Math.random() < dt * 0.012) releaseInk(item, scary ? "scared" : "random");
    }

    // ---- kuda plivati ----
    let tx = r.tx, ty = r.ty, tz = r.tz, mul = 1, food = null;
    if (r.attack) {
      const o = findItem(r.attack);
      if (r.recoil > 0) {
        r.recoil -= dt;
        tx = item.x + (item.x - o.x) * 2; ty = item.y + (item.y - o.y); tz = item.z + (item.z - o.z) * 2;
        mul = 1.4;
      } else {
        tx = o.x; ty = o.y; tz = o.z; mul = 1.9;
        if (dist3(o, item) < (sz.w + fishSize(o).w) * 0.3) {
          hit(item, o);
          r.recoil = rand(0.5, 0.9);
        }
      }
      r.wait = 0;
    } else if (r.fleeFrom) {
      const o = findItem(r.fleeFrom);
      const dx = item.x - o.x, dy = item.y - o.y, dz = item.z - o.z, d = Math.hypot(dx, dy, dz) || 1;
      tx = item.x + (dx / d) * 30 + rand(-4, 4); ty = item.y + (dy / d) * 10; tz = item.z + (dz / d) * 30;
      mul = 1.6;
      r.wait = 0;
    } else {
      if (item.hunger > 15 && foods.length) {
        const zr = fishZoneY(item);
        const isBottom = FISH[item.type].zone === "dno" || !state.zones;
        let best = Infinity;
        foods.forEach((f) => {
          if (FOODS[f.type].bottomOnly && !isBottom) return;
          if (f.landed && !isBottom) return;
          if (!f.landed && (f.y < zr[0] - span * 0.12 || f.y > zr[1] + span * 0.12)) return;
          const d = dist3(f, item);
          if (d < best) { best = d; food = f; }
        });
      }
      if (food) {
        tx = food.x; ty = food.y; tz = food.z; mul = 1.9;
        r.wait = 0;
      } else if (oxygen < 25) {
        ty = Math.max(ty, geo.waterY - span * 0.1);   // gusi se – trazi zrak na povrsini
      }
    }

    if (r.dash > 0) {                     // bijeg poslije tinte
      r.dash -= dt;
      tx = r.tx; ty = r.ty; tz = r.tz;
      mul = 2.8;
      r.wait = 0;
    }

    const ox = item.x, oy = item.y, oz = item.z;
    if (r.wait > 0) {
      r.wait -= dt;
    } else {
      const dx = tx - item.x, dy = ty - item.y, dz = tz - item.z;
      const d = Math.hypot(dx, dy, dz);
      const step = r.speed * mul * speedMul * dt;
      if (food && dist3(food, item) < sz.w * 0.45) {
        eatFood(item, food);
      } else if (d <= step || d < 0.3) {
        if (!food && !r.attack && !r.fleeFrom) {
          r.wait = Math.random() < 0.35 ? rand(0.4, 2.2) : 0;
          newTarget(item);
        }
      } else {
        item.x += (dx / d) * step;
        item.y += (dy / d) * step * 0.8;
        item.z += (dz / d) * step;
      }
    }
    clampFish(item);

    // ---- smjer gledanja u odnosu na kameru (okretanje u 3D) ----
    if (dt > 0) {
      const k = Math.min(1, dt * 4);
      r.vx += ((item.x - ox) / dt - r.vx) * k;
      r.vy += ((item.y - oy) / dt - r.vy) * k;
      r.vz += ((item.z - oz) / dt - r.vz) * k;
    }
    const v = rot(r.vx, r.vy, r.vz);
    const horiz = Math.hypot(v[0], v[2]);
    if (horiz > 0.3) {
      const target = Math.sign(v[0] || 1) * clamp(Math.abs(v[0]) / horiz, 0.3, 1);
      r.face += (target - r.face) * Math.min(1, dt * 5);
    }
    const tiltT = -clamp(Math.atan2(v[1], Math.max(Math.abs(v[0]), 0.5 * Math.abs(v[2]), 0.5)), -0.4, 0.4);
    r.tilt += (tiltT - r.tilt) * Math.min(1, dt * 4);

    let icon = "";
    if (r.attack) icon = "zap";
    else if (r.fleeFrom) icon = "alert";
    else if (item.health < 35) icon = "heart";
    else if (item.hunger > 75) icon = "food";
    r.icon = icon;

    if (Math.random() < dt * 0.12) spawnBubble(item.x, item.y + sz.h * 0.2, item.z, rand(0.25, 0.5));
  });
}

// ======================================================================
//  HRANA
// ======================================================================
function dropFoodPinch(type, x, z) {
  const def = FOODS[type];
  for (let i = 0; i < def.pinch; i++) {
    if (foods.length > 120) return;
    const c = clampXZ(geo, x + rand(-3, 3), z + rand(-3, 3), geo.waterY, 1.5);
    foods.push({ type, x: c[0], z: c[1], y: geo.waterY - 0.3, floatT: def.float * rand(0.6, 1.4), landed: false, age: 0, ph: Math.random() * 6.28 });
  }
}

function feedAll() {
  if (!aliveFish().length) { toast("Nema živih riba za hranjenje"); return; }
  for (let i = 0; i < 3; i++) {
    const p = randomPointInside(geo, geo.waterY, 5);
    dropFoodPinch("pahuljice", p.x, p.z);
  }
  if (fishList().some((f) => FISH[f.type].zone === "dno" && !f.dead)) {
    const p = randomPointInside(geo, geo.waterY, 8);
    dropFoodPinch("tablete", p.x, p.z);
  }
  toast("Mljac! Pahuljice za gornje ribe i tableta za somove.", 2200);
}

function updateFood(dt) {
  for (let i = foods.length - 1; i >= 0; i--) {
    const f = foods[i], def = FOODS[f.type];
    if (f.floatT > 0) {
      f.floatT -= dt;
      f.y = geo.waterY - 0.3 + Math.sin(simTime * 2 + f.ph) * 0.15;
      f.x += Math.sin(simTime * 0.5 + f.ph) * 0.02;
    } else if (!f.landed) {
      f.y -= def.sink * dt;
      f.x += Math.sin(simTime * 1.5 + f.ph) * 0.03;
      if (f.y <= geo.sandY + 0.4) { f.y = geo.sandY + 0.4; f.landed = true; }
    } else {
      f.age += dt;
      if (f.age > def.decay) {
        state.cleanliness = clamp(state.cleanliness - 3, 0, 100);
        foods.splice(i, 1);
      }
    }
  }
}

function eatFood(item, food) {
  const i = foods.indexOf(food);
  if (i < 0) return;
  foods.splice(i, 1);
  const def = FOODS[food.type];
  item.hunger = clamp(item.hunger - def.hunger, 0, 100);
  if (def.heal) item.health = clamp(item.health + def.heal, 0, 100);
  if (Math.random() < 0.5) popEffect(item.x, item.y + 2, item.z, pick(["heart", "sparkle"]), pick(["#e84393", "#f1c40f"]));
}

// ======================================================================
//  MJEHURICI
// ======================================================================
function spawnBubble(x, y, z, r) {
  if (bubbles.length > 180) return;
  bubbles.push({ x, y, z, r, vy: 5 + r * 8 + rand(0, 3), ph: Math.random() * 6.28 });
}

// ======================================================================
//  TINTA HOBOTNICE (samo u 3D)
// ======================================================================
function releaseInk(item, reason) {
  if (!item || item.dead || !INK_CREATURES.includes(item.type)) return;
  const r = rt.get(item.id);
  if (!r || (r.inkCd > 0 && reason !== "button")) return;
  r.inkCd = 8;
  const sz = fishSize(item);
  for (let i = 0; i < 16; i++) {
    inks.push({
      x: item.x + rand(-2, 2), y: item.y + rand(-1, sz.h * 0.2), z: item.z + rand(-2, 2),
      r: rand(2.5, 4), grow: rand(5, 9),
      vx: rand(-2.5, 2.5), vy: rand(-0.5, 1.8), vz: rand(-2.5, 2.5),
      t: 0, life: rand(4, 6.5)
    });
  }
  // pobjegne na suprotnu stranu akvarijuma
  const zr = fishZoneY(item);
  let best = null, bestD = -1;
  for (let k = 0; k < 6; k++) {
    const y = rand(zr[0], zr[1]);
    const p = randomPointInside(geo, y, sz.w * 0.6);
    const d = Math.hypot(p.x - item.x, p.z - item.z);
    if (d > bestD) { bestD = d; best = { x: p.x, y: y, z: p.z }; }
  }
  r.tx = best.x; r.ty = best.y; r.tz = best.z;
  r.dash = 1.6;
  r.fleeFrom = null;
  state.cleanliness = clamp(state.cleanliness - 1.5, 0, 100);
  popEffect(item.x, item.y + sz.h * 0.5, item.z, "droplet", "#2c1f3a");
  const msgs = {
    button: item.name + " je pustila oblak tinte!",
    scared: item.name + " se uplašila – pustila je tintu i pobjegla!",
    grab: "Uhvatio si hobotnicu " + item.name + " – poprskala te tintom!",
    random: item.name + " se igra i pušta tintu."
  };
  toast(msgs[reason] || msgs.button, 2400);
}

function updateInks(dt) {
  for (let i = inks.length - 1; i >= 0; i--) {
    const k = inks[i];
    k.t += dt;
    k.r += k.grow * dt * Math.max(0.15, 1 - k.t / k.life);
    k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt;
    k.vx *= 0.97; k.vz *= 0.97;
    k.y = Math.min(k.y, geo.waterY - 1);
    if (k.t > k.life) inks.splice(i, 1);
  }
}

function updateBubbles(dt) {
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    b.y += b.vy * dt;
    b.x += Math.sin(simTime * 3 + b.ph) * 0.03;
    b.z += Math.cos(simTime * 2.5 + b.ph) * 0.03;
    if (b.y > geo.waterY) bubbles.splice(i, 1);
  }
  for (let i = effects.length - 1; i >= 0; i--) if (performance.now() - effects[i].t0 > 900) effects.splice(i, 1);
}

let ambientTimer = 0;
function spawners(dt) {
  state.items.forEach((item) => {
    if (item.kind !== "decor") return;
    const r = rt.get(item.id);
    if (r.fall > 0) return;
    if (item.type === "aerator" && Math.random() < dt * 9) {
      spawnBubble(item.x + rand(-0.8, 0.8), geo.sandY + 2.5, item.z + rand(-0.8, 0.8), rand(0.3, 0.9));
    }
    if (item.type === "skrinja") {
      r.chestTimer = (r.chestTimer == null ? rand(2, 6) : r.chestTimer) - dt;
      if (r.chestTimer <= 0 && !r.open) {
        r.open = true;
        const h = decorWidth(item) * DECOR.skrinja.aspect;
        for (let k = 0; k < 16; k++) setTimeout(() => spawnBubble(item.x + rand(-3, 3), geo.sandY + h * 0.4, item.z + rand(-2, 2), rand(0.3, 1)), k * 60);
        setTimeout(() => (r.open = false), 2200);
        r.chestTimer = rand(7, 12);
      }
    }
  });
  ambientTimer -= dt;
  if (ambientTimer <= 0) {
    ambientTimer = rand(0.6, 1.5);
    const p = randomPointInside(geo, geo.sandY, 2);
    spawnBubble(p.x, geo.sandY + 0.5, p.z, rand(0.25, 0.5));
  }
}

function updateDecorFall(dt) {
  state.items.forEach((item) => {
    if (item.kind !== "decor") return;
    const r = rt.get(item.id);
    if (!r || r.fall <= 0) return;
    r.fallV = Math.min(r.fallV + 60 * dt, 35);
    r.fall -= r.fallV * dt;
    if (r.fall <= 0) {
      r.fall = 0;
      r.fallV = 0;
      for (let i = 0; i < 6; i++) spawnBubble(item.x + rand(-3, 3), geo.sandY + 0.5, item.z + rand(-2, 2), rand(0.3, 0.6));
    }
  });
}

// ======================================================================
//  SIMULACIJA: KISEONIK, CISTOCA, SITOST
// ======================================================================
let lastStats = { oxygen: 100, clean: 100, food: 100, health: 100 };

function comfortFish() {
  return Math.max(3, Math.round(geo.liters / 12));
}

function findConflict() {
  const alive = aliveFish();
  for (let i = 0; i < alive.length; i++)
    for (let j = i + 1; j < alive.length; j++)
      if (conflicts(alive[i].type, alive[j].type)) return [alive[i].type, alive[j].type];
  return null;
}

function computeStats() {
  const fish = fishList(), alive = fish.filter((f) => !f.dead);
  const decor = state.items.filter((i) => i.kind === "decor");
  const light = lightInfo();
  const plantFactor = (0.35 + 0.65 * light.level) * (light.purple ? 1.3 : 1);
  let oxy = 50;
  decor.forEach((d) => {
    const def = DECOR[d.type];
    oxy += def.cat === "biljka" ? def.oxygen * plantFactor : def.oxygen;
  });
  oxy -= alive.length * 3.5 * (170 / Math.max(40, geo.liters));
  oxy = clamp(Math.round(oxy), 0, 100);
  const sat = alive.length ? Math.round(100 - alive.reduce((s, f) => s + f.hunger, 0) / alive.length) : 100;
  const clean = Math.round(state.cleanliness);
  return {
    oxygen: oxy, clean: clean, food: sat, health: Math.round((oxy + sat + clean) / 3),
    fish: alive.length, dead: fish.length - alive.length,
    plants: decor.filter((d) => DECOR[d.type].cat === "biljka").length,
    decor: decor.filter((d) => DECOR[d.type].cat !== "biljka").length,
    top: alive.filter((f) => FISH[f.type].zone === "povrsina").length,
    mid: alive.filter((f) => FISH[f.type].zone === "sredina").length,
    bot: alive.filter((f) => FISH[f.type].zone === "dno").length
  };
}

function simulate(dt) {
  const fish = fishList();
  const alive = fish.filter((f) => !f.dead).length, dead = fish.length - alive;
  const plants = state.items.filter((i) => i.kind === "decor" && DECOR[i.type].cat === "biljka").length;
  const sponges = state.items.filter((i) => i.kind === "decor" && DECOR[i.type].filter).length;
  const plantFactor = Math.max(0.3, 1 - plants * 0.08 - sponges * 0.15);
  const volFactor = 170 / Math.max(40, geo.liters);
  state.cleanliness = clamp(state.cleanliness - dt * (alive * 0.012 * plantFactor * volFactor + dead * 0.15), 0, 100);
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
  document.getElementById("tankInfo").textContent = geo.name + " · " + geo.liters + " L";
  document.getElementById("cntFish").textContent = s.fish;
  document.getElementById("cntMax").textContent = comfortFish() + " preporučeno";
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
  if (!state.items.length) { face = "cube"; color = "#6b7c93"; text = "Akvarijum čeka stanare"; }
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
  else if (s.oxygen < 35) warn = "Premalo kiseonika – dodaj biljke, aerator ili veći akvarijum.";
  else if (s.fish && s.food < 35) warn = "Ribe su gladne – uzmi hranu sa police!";
  else if (s.clean < 40) warn = "Voda je prljava – kondicioner ili Očisti vodu.";
  else if (s.fish > comfortFish()) warn = "Previše riba za " + geo.liters + " L vode!";
  else if (conflict) {
    warn = conflict[0] === conflict[1]
      ? "Imaš više jedinki vrste " + speciesLower(conflict[0]) + " – tući će se!"
      : "" + FISH[conflict[0]].name + " i " + speciesLower(conflict[1]) + " se ne slažu – razdvoji ih.";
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
//  GLAVNA PETLJA: simulacija + crtanje 3D scene
// ======================================================================
let lastTime = performance.now();
let statsTimer = 0, saveTimer = 0;
let cssW = 0, cssH = 0, dpr = 1;

function resizeCanvas() {
  const w = stage.clientWidth, h = stage.clientHeight, d = window.devicePixelRatio || 1;
  if (w === cssW && h === cssH && d === dpr) return;
  cssW = w; cssH = h; dpr = d;
  canvas.width = Math.round(w * d);
  canvas.height = Math.round(h * d);
}

function loop(time) {
  requestAnimationFrame(loop);          // sljedeci okvir je zakazan odmah – greska ne moze zaustaviti animaciju
  const dt = Math.min(0.05, (time - lastTime) / 1000);
  lastTime = time;
  if (!paused) {
    simTime += dt;
    updateFish(dt);
    updateFood(dt);
    updateBubbles(dt);
    updateInks(dt);
    updateDecorFall(dt);
    spawners(dt);
    simulate(dt);
    saveTimer += dt;
    if (saveTimer > 15) { saveTimer = 0; saveState(true); }
  }
  if (cam.auto && !drag) cam.yaw += dt * 0.25;
  resizeCanvas();
  // Kad je stranica skrivena (npr. korisnik je otisao na drugu stranicu IPI Akademije),
  // scena ima sirinu 0 – tada ne crtamo nista, inace bi kamera dobila neispravnu udaljenost.
  if (cssW > 20 && cssH > 20) {
    try {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lastHits = renderScene(ctx, cssW, cssH, { ui: true });
    } catch (err) {
      console.error("Greška pri crtanju scene:", err);
      snapCamera();
    }
  }
  statsTimer += dt;
  if (statsTimer > 0.5) { statsTimer = 0; updateStatsPanel(); }
}

// ======================================================================
//  OBLIK, VELICINA, SOBA, VODA, LAMPA, PREKIDACI
// ======================================================================
function fillSelect(sel, obj) {
  for (const k in obj) {
    const o = document.createElement("option");
    o.value = k;
    o.textContent = obj[k].name;
    sel.appendChild(o);
  }
}

function applyShape(silent) {
  geo = buildGeometry(state.shape, state.size);
  shapeSel.value = state.shape;
  sizeSel.value = state.size;
  // sve stanovnike smjesti u novi oblik
  state.items.forEach((item) => {
    if (item.kind === "fish") { clampFish(item); newTarget(item); }
    else clampDecor(item);
  });
  foods = [];
  bubbles = [];
  snapCamera();
  if (!silent) toast("" + geo.name + " – " + geo.liters + " litara vode", 2000);
}

shapeSel.addEventListener("change", () => { state.shape = shapeSel.value; applyShape(); scheduleSave(); });
sizeSel.addEventListener("change", () => { state.size = sizeSel.value; applyShape(); scheduleSave(); });
roomSel.addEventListener("change", () => { state.room = roomSel.value; scheduleSave(); });

function applyWater(hex) {
  state.water = hex;
  waterColor.value = hex;
}
waterColor.addEventListener("input", () => { applyWater(waterColor.value); waterPreset.value = ""; scheduleSave(); });
waterPreset.addEventListener("change", () => { if (waterPreset.value) { applyWater(waterPreset.value); scheduleSave(); } });

function applyLamp() {
  lampSel.value = state.lamp.mode;
  lampBright.value = state.lamp.bright;
  document.getElementById("lampVal").textContent = state.lamp.bright + "%";
}
lampSel.addEventListener("change", () => {
  state.lamp.mode = lampSel.value;
  const msg = {
    bijela: "Bijelo dnevno svjetlo", topla: "Toplo svjetlo zalaska", plava: "Mjesečina – ribe usporavaju, neonke svijetle",
    ljubicasta: "Ljubičasto svjetlo – biljke daju više kiseonika", rgb: "RGB disko!", ciklus: "Automatski ciklus: jedan dan traje 2 minute",
    ugasena: "Lampa je ugašena – noć u akvarijumu"
  }[state.lamp.mode];
  toast(msg, 2200);
  scheduleSave();
});
lampBright.addEventListener("input", () => {
  state.lamp.bright = +lampBright.value;
  document.getElementById("lampVal").textContent = state.lamp.bright + "%";
  scheduleSave();
});

const zonesBtn = document.getElementById("zonesBtn");
const namesBtn = document.getElementById("namesBtn");
const fightBtn = document.getElementById("fightBtn");
const pauseBtn = document.getElementById("pauseBtn");

function applyToggles() {
  zonesBtn.classList.toggle("on", state.zones);
  zonesBtn.innerHTML = ikona("compass") + " Zone";
  namesBtn.classList.toggle("on", state.names);
  fightBtn.classList.toggle("on", state.fights);
  fightBtn.innerHTML = ikona("swords") + " Borbe";
}
zonesBtn.addEventListener("click", () => {
  state.zones = !state.zones;
  applyToggles();
  aliveFish().forEach(newTarget);
  toast(state.zones ? "Ribe se sortiraju u svoje zone staništa" : "Ribe slobodno plivaju po cijelom akvarijumu", 2200);
  scheduleSave();
});
namesBtn.addEventListener("click", () => { state.names = !state.names; applyToggles(); scheduleSave(); });
fightBtn.addEventListener("click", () => {
  state.fights = !state.fights;
  if (!state.fights) stopAllFights();
  applyToggles();
  toast(state.fights ? "Agresivne ribe će se tući kao u pravom akvarijumu" : "Mir u akvarijumu – nema borbi", 2200);
  scheduleSave();
});
pauseBtn.addEventListener("click", () => {
  paused = !paused;
  pauseBtn.classList.toggle("on", paused);
  pauseBtn.innerHTML = paused ? ikona("play") + "Nastavi" : ikona("pause") + "Pauza";
});

document.getElementById("feedBtn").addEventListener("click", feedAll);
document.getElementById("cleanBtn").addEventListener("click", () => {
  state.cleanliness = 100;
  foods = foods.filter((f) => !f.landed);
  for (let i = 0; i < 30; i++) {
    const p = randomPointInside(geo, geo.sandY, 2);
    spawnBubble(p.x, geo.sandY + 0.5, p.z, rand(0.3, 0.9));
  }
  toast("Voda je zamijenjena – čista kao suza");
  scheduleSave();
});

// ======================================================================
//  "IZNENADI ME" – nasumican, ali uravnotezen akvarijum (bez vrsta koje se tuku)
// ======================================================================
function randomAquarium() {
  clearAll();
  applyWater(pick(["#1593c9", "#2e8b6e", "#19b3b1", "#0b3d78", "#5b3f9e"]));
  waterPreset.value = state.water;

  const decorTypes = ["kelp", "kelp", "trava", "trava", "anubias", pick(["dvorac", "skrinja"]), pick(["koral", "kamenje"]), pick(["skoljka", "zvijezda"]), "aerator"];
  const placed = [];
  decorTypes.forEach((type) => {
    let p = null;
    for (let t = 0; t < 25; t++) {
      const c = randomPointInside(geo, geo.sandY, 5);
      if (placed.every((q) => Math.hypot(q.x - c.x, q.z - c.z) > geo.width * 0.12)) { p = c; break; }
      p = c;
    }
    placed.push(p);
    createItem("decor", type, { x: p.x, z: p.z, s: +rand(0.85, 1.15).toFixed(2), flip: Math.random() < 0.5 });
  });

  const byZone = { povrsina: [], sredina: [], dno: [] };
  for (const k in FISH) byZone[FISH[k].zone].push(k);
  const total = clamp(Math.round(comfortFish() * 0.65), 5, 11);
  const plan = [["povrsina", Math.round(total * 0.27)], ["sredina", Math.round(total * 0.53)], ["dno", 0]];
  plan[2][1] = Math.max(1, total - plan[0][1] - plan[1][1]);
  const chosen = [];
  plan.forEach(([zone, n]) => {
    for (let i = 0; i < n; i++) {
      const ok = byZone[zone].filter((t) => !chosen.some((c) => conflicts(c, t)));
      const type = ok.length ? pick(ok) : byZone[zone].find((t) => !AGGRESSION[t]);
      chosen.push(type);
      const zr = zoneY(zone), y = rand(zr[0], zr[1]);
      const p = randomPointInside(geo, y, 8);
      createItem("fish", type, { x: p.x, y: y, z: p.z });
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
  try { data = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch (e) { data = null; }
  if (!data || !Array.isArray(data.items)) return false;
  ["water", "room"].forEach((k) => data[k] && (state[k] = data[k]));
  if (SHAPES[data.shape]) state.shape = data.shape;
  if (SIZES[data.size]) state.size = data.size;
  if (data.lamp && LAMP_MODES[data.lamp.mode]) state.lamp = { mode: data.lamp.mode, bright: data.lamp.bright || 85 };
  state.zones = data.zones !== false;
  state.names = !!data.names;
  state.fights = data.fights !== false;
  state.cleanliness = typeof data.cleanliness === "number" ? data.cleanliness : 100;
  if (data.shelf) SHELF.forEach((s) => typeof data.shelf[s.key] === "number" && (state.shelf[s.key] = data.shelf[s.key]));
  if (data.camera && [data.camera.yaw, data.camera.pitch, data.camera.zoom].every(Number.isFinite)) {
    cam.yaw = data.camera.yaw;
    cam.pitch = clamp(data.camera.pitch, 0.02, 0.95);
    cam.zoom = clamp(data.camera.zoom, 0.6, 2.4);
    state.camera = data.camera;
  }
  geo = buildGeometry(state.shape, state.size);
  data.items.forEach((it) => {
    if (!(it.kind === "fish" ? FISH[it.type] : DECOR[it.type])) return;
    if (![it.x, it.z].every(Number.isFinite)) { it.x = 0; it.z = 0; }
    if (it.kind === "fish" && !Number.isFinite(it.y)) it.y = null;
    createItem(it.kind, it.type, it);
  });
  return true;
}
document.getElementById("saveBtn").addEventListener("click", () => saveState(false));

// ======================================================================
//  IZVOZ: PNG i PDF – scena se iscrta u duplo vecoj rezoluciji, bez oznaka
// ======================================================================
function imagesReady() {
  const imgs = [];
  for (const k in FISH) imgs.push(FISH[k].imgEl, FISH[k].deadImgEl);
  for (const k in DECOR) { imgs.push(DECOR[k].imgEl); if (DECOR[k].openImgEl) imgs.push(DECOR[k].openImgEl); }
  return Promise.all(imgs.map((img) => (img.complete && img.naturalWidth ? Promise.resolve() : img.decode().catch(() => {}))));
}

async function renderImage(scale) {
  await imagesReady();
  const c = document.createElement("canvas");
  c.width = Math.round(cssW * scale);
  c.height = Math.round(cssH * scale);
  const g = c.getContext("2d");
  g.scale(scale, scale);
  renderScene(g, cssW, cssH, { ui: false });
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
  const c = await renderImage(2);
  downloadDataUrl(c.toDataURL("image/png"), "akvarijum_3d.png");
  toast("Slika akvarijuma je preuzeta", 1800);
}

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
  const tank = geo.name + ", " + geo.liters + " L, lampa: " + LAMP_MODES[state.lamp.mode].name.toLowerCase();
  return { s, fishLines, named, deadLines, decorLines, tank };
}

// Izvjestaj kao slika (tekst crtamo sami da bi č, ć, đ, š, ž bila ispravna)
// Logo akademije za izvještaje (učita se jednom iz data URL-a)
const reportLogo = new Image();
if (typeof IPI_LOGO !== "undefined") reportLogo.src = IPI_LOGO;

function buildReport(shot) {
  const sum = summary();
  const pad = 60, W = shot.width + pad * 2, headerH = 190;
  const colLines = Math.max(sum.fishLines.length + (sum.s.dead ? 1 : 0), sum.decorLines.length, 6);
  const H = headerH + shot.height + 120 + colLines * 40 + 80;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, W, H);
  const grad = g.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, "#0f2740");
  grad.addColorStop(1, "#1e88c7");
  g.fillStyle = grad;
  g.fillRect(0, 0, W, headerH - 30);
  g.fillStyle = "#ffffff";
  g.font = "bold 56px Segoe UI, Arial, sans-serif";
  g.fillText("Moj 3D akvarijum", pad, 78);
  if (reportLogo.complete && reportLogo.naturalWidth) {
    // bijeli krug iza logoa, u desnom uglu zaglavlja
    const L = 110, lx = W - pad - L, ly = 15;
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(lx + L / 2, ly + L / 2, L / 2 + 4, 0, Math.PI * 2);
    g.fill();
    g.drawImage(reportLogo, lx, ly, L, L);
  }
  g.font = "28px Segoe UI, Arial, sans-serif";
  g.fillText(sum.tank, pad, 118);
  g.fillText("Snimljeno: " + new Date().toLocaleString("bs-BA"), pad, 152);
  g.drawImage(shot, pad, headerH);
  let y = headerH + shot.height + 70;
  const col2 = pad + (W - pad * 2) / 2;
  g.fillStyle = "#0f2740";
  g.font = "bold 34px Segoe UI, Arial, sans-serif";
  g.fillText("Stanovnici (" + sum.s.fish + ")", pad, y);
  g.fillText("Biljke i dekor", col2, y);
  g.font = "28px Segoe UI, Arial, sans-serif";
  g.fillStyle = "#33495c";
  const left = sum.fishLines.length ? sum.fishLines.map((l) => "• " + l) : ["—"];
  if (sum.s.dead) left.push("• Uginule ribe: " + sum.s.dead);
  left.forEach((l, i) => g.fillText(l, pad, y + 48 + i * 40));
  (sum.decorLines.length ? sum.decorLines : ["—"]).forEach((l, i) => g.fillText("• " + l, col2, y + 48 + i * 40));
  y += 48 + colLines * 40 + 10;
  g.fillStyle = "#0f2740";
  g.font = "bold 30px Segoe UI, Arial, sans-serif";
  g.fillText("Kiseonik: " + sum.s.oxygen + "%    Čistoća: " + sum.s.clean + "%    Sitost: " + sum.s.food + "%    Zdravlje: " + sum.s.health + "%", pad, y);
  g.font = "22px Segoe UI, Arial, sans-serif";
  g.fillStyle = "#8aa0b2";
  g.fillText("Web programiranje 2025 © Internacionalna poslovno-informaciona akademija Tuzla", pad, H - 30);
  return c;
}

async function savePDF() {
  if (!(window.jspdf && window.jspdf.jsPDF)) {
    toast("Biblioteka jsPDF nije učitana – provjeri internet konekciju.", 3500);
    return;
  }
  const report = buildReport(await renderImage(2));
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ orientation: report.width > report.height ? "landscape" : "portrait", unit: "mm", format: "a4" });
  const pw = pdf.internal.pageSize.getWidth(), ph = pdf.internal.pageSize.getHeight(), m = 8;
  const ratio = Math.min((pw - 2 * m) / report.width, (ph - 2 * m) / report.height);
  const w = report.width * ratio, h = report.height * ratio;
  pdf.addImage(report.toDataURL("image/jpeg", 0.92), "JPEG", (pw - w) / 2, m, w, h);
  pdf.save("akvarijum_3d.pdf");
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
mailInput.addEventListener("keydown", (e) => { if (e.key === "Enter") sendMail(); });

function sendMail() {
  const email = mailInput.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    mailError.textContent = "Unesite ispravnu email adresu.";
    mailInput.focus();
    return;
  }
  const attach = document.getElementById("mailAttach").checked;
  const sum = summary();
  const lines = ["Pozdrav!", "", "Šaljem ti svoj 3D akvarijum", "Akvarijum: " + sum.tank + ".", "",
    "Stanovnici (" + sum.s.fish + "):", ...(sum.named.length ? sum.named.map((l) => " - " + l) : [" - nema živih riba"]), ""];
  if (sum.deadLines.length) lines.push("Uginule ribe:", ...sum.deadLines.map((l) => " - " + l), "");
  lines.push("Biljke i dekor:", ...(sum.decorLines.length ? sum.decorLines.map((l) => " - " + l) : [" - ništa"]), "",
    "Stanje: kiseonik " + sum.s.oxygen + "%, čistoća " + sum.s.clean + "%, sitost " + sum.s.food + "%, zdravlje " + sum.s.health + "%.", "",
    attach ? "U prilogu je akvarijum_3d.pdf." : "", "Pozdrav");
  const href = "mailto:" + encodeURIComponent(email) + "?subject=" + encodeURIComponent("Moj 3D akvarijum") + "&body=" + encodeURIComponent(lines.join("\r\n"));
  if (attach) savePDF();
  const a = document.createElement("a");
  a.href = href;
  document.body.appendChild(a);
  a.click();
  a.remove();
  mailModal.style.display = "none";
  toast(attach ? "Otvaram email… PDF je preuzet – priloži ga u poruku" : "Otvaram email program", 3500);
}
document.getElementById("mailCancel").addEventListener("click", () => (mailModal.style.display = "none"));

document.getElementById("clearBtn").addEventListener("click", () => (clearModal.style.display = "block"));
document.getElementById("clearYes").addEventListener("click", () => {
  clearAll();
  saveState(true);
  clearModal.style.display = "none";
  toast("Akvarijum je ispražnjen");
});
document.getElementById("clearNo").addEventListener("click", () => (clearModal.style.display = "none"));
document.getElementById("helpBtn").addEventListener("click", () => (helpModal.style.display = "block"));
document.getElementById("helpClose").addEventListener("click", () => (helpModal.style.display = "none"));
window.addEventListener("click", (e) => {
  [mailModal, clearModal, helpModal].forEach((m) => { if (e.target === m) m.style.display = "none"; });
});

// ======================================================================
//  TASTATURA
// ======================================================================
document.addEventListener("keydown", (e) => {
  const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName);
  if (e.key === "Escape") {
    [mailModal, clearModal, helpModal].forEach((m) => (m.style.display = "none"));
    setNetMode(false);
    selectItem(null);
    return;
  }
  if (typing) return;
  if (e.key === "ArrowLeft") { cam.yaw -= 0.12; e.preventDefault(); }
  if (e.key === "ArrowRight") { cam.yaw += 0.12; e.preventDefault(); }
  if (e.key === "ArrowUp") { cam.pitch = clamp(cam.pitch + 0.06, 0.02, 0.95); e.preventDefault(); }
  if (e.key === "ArrowDown") { cam.pitch = clamp(cam.pitch - 0.06, 0.02, 0.95); e.preventDefault(); }
  const item = selectedId && findItem(selectedId);
  if (!item) return;
  if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); removeItem(item.id); }
  if (e.key === "f" || e.key === "F") flipItem(item);
});
window.addEventListener("beforeunload", () => saveState(true));

// ======================================================================
//  POKRETANJE
// ======================================================================
fillSelect(shapeSel, SHAPES);
fillSelect(roomSel, ROOMS);
fillSelect(lampSel, LAMP_MODES);
buildPalette();
buildShelf();
if (!loadState()) {
  geo = buildGeometry(state.shape, state.size);
  randomAquarium();
}
applyShape(true);
roomSel.value = state.room;
applyWater(state.water);
applyLamp();
applyToggles();
updateShelf();
refreshEmpty();
resizeCanvas();
updateStatsPanel();
requestAnimationFrame(loop);
