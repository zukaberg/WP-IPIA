// ======================================================================
//  INTERAKTIVNI AKVARIJUM – glavna logika
//  Cisti JavaScript (bez frameworka). Grafike i katalog su u grafike.js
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
const STORAGE_KEY = "akvarijum_v1";
const MAX_FISH = 30;          // tvrda granica
const COMFORT_FISH = 16;      // preporuceni broj riba
const SAND_TOP = 0.875;       // gdje pocinje povrsina pijeska (udio visine)
const SAND_REST = [0.905, 0.975]; // gdje dekoracije "sjede" (dno elementa)

// Zone stanista – raspon u kojem se krece SREDISTE ribe (udio visine)
const ZONES = {
  povrsina: [0.05, 0.27],
  sredina:  [0.34, 0.60],
  dno:      [0.70, 0.83]
};
const FREE_ZONE = [0.05, 0.83];

// ====== Stanje aplikacije ======
let state = {
  items: [],              // {id, kind, type, x, y, s, flip, z, name, hunger}
  water: "#1593c9",
  wall: "rocks",
  night: false,
  zones: true,
  names: false,
  cleanliness: 100
};
let nextId = 1;
let selectedId = null;
let paused = false;
let foods = [];
let bubbles = [];
const rt = new Map();       // podaci samo za vrijeme rada (DOM, ciljevi kretanja...)

// Pripremi URL-ove slika i omjer visina/sirina za svaki tip
function prepareCatalog(cat) {
  for (const key in cat) {
    const def = cat[key];
    def.url = svgUrl(def.svg);
    if (def.svgOpen) def.urlOpen = svgUrl(def.svgOpen);
    const vb = def.svg.match(/viewBox="([\d.\s]+)"/)[1].split(/\s+/).map(Number);
    def.aspect = vb[3] / vb[2];
  }
}
prepareCatalog(FISH);
prepareCatalog(DECOR);

// ====== Pomocne funkcije ======
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const defOf = (item) => (item.kind === "fish" ? FISH[item.type] : DECOR[item.type]);
const tankW = () => tank.clientWidth;
const tankH = () => tank.clientHeight;
const findItem = (id) => state.items.find((i) => i.id === id);
const fishList = () => state.items.filter((i) => i.kind === "fish");

function itemSize(item) {
  const def = defOf(item);
  const w = def.w * item.s;
  return { w: w, h: w * def.aspect };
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
    title.textContent = ZONE_NAMES[zone];
    fishTab.appendChild(title);
    for (const key in FISH) {
      if (FISH[key].zone === zone) fishTab.appendChild(paletteItem("fish", key));
    }
  });

  [["biljka", "🌿 Biljke"], ["dekor", "🪨 Dekoracije"]].forEach(([cat, label]) => {
    const title = document.createElement("div");
    title.className = "zone-title";
    title.textContent = label;
    decorTab.appendChild(title);
    for (const key in DECOR) {
      if (DECOR[key].cat === cat) decorTab.appendChild(paletteItem("decor", key));
    }
  });

  // Tabovi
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
  const sub = kind === "fish" ? ZONE_NAMES[def.zone] : def.oxygen ? "+" + def.oxygen + " kisika" : "dekoracija";
  div.innerHTML = '<img src="' + def.url + '" alt=""><span>' + def.name + "<small>" + sub + "</small></span>";

  div.addEventListener("dragstart", (e) => {
    e.dataTransfer.setData("text/plain", kind + ":" + type);
    e.dataTransfer.effectAllowed = "copy";
    div.classList.add("dragging");
  });
  div.addEventListener("dragend", () => {
    div.classList.remove("dragging");
    tank.classList.remove("drop-over");
  });
  div.addEventListener("click", () => addFromPalette(kind, type));
  return div;
}

// Klik na paletu – riba se pojavi u svojoj zoni, dekor padne odozgo na pijesak
function addFromPalette(kind, type) {
  const W = tankW(), H = tankH();
  if (kind === "fish") {
    if (!canAddFish()) return;
    const tmp = { kind, type, s: 1 };
    const { w, h } = itemSize(tmp);
    const z = state.zones ? ZONES[FISH[type].zone] : FREE_ZONE;
    const cx = rand(w, W - w), cy = rand(z[0], z[1]) * H;
    const item = createItem(kind, type, { x: (cx - w / 2) / W, y: (cy - h / 2) / H });
    selectItem(item.id);
    toast(FISH[type].name + " je zaplivala u akvarijum 🐟", 1600);
  } else {
    const tmp = { kind, type, s: 1 };
    const { w, h } = itemSize(tmp);
    const x = rand(10, W - w - 10);
    const item = createItem(kind, type, { x: x / W, y: (-h * 0.2) / H });
    startFall(item);
    selectItem(item.id);
  }
}

function canAddFish() {
  if (fishList().length >= MAX_FISH) {
    toast("Akvarijum je pun! Najviše " + MAX_FISH + " riba. 🚫");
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
    x: opts.x != null ? opts.x : 0.4,
    y: opts.y != null ? opts.y : 0.4,
    s: opts.s || (kind === "fish" ? +rand(0.9, 1.1).toFixed(2) : 1),
    flip: !!opts.flip,
    z: opts.z,
    name: opts.name,
    hunger: opts.hunger != null ? opts.hunger : rand(10, 40)
  };
  if (kind === "fish" && !item.name) item.name = freeName();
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
  el.className = "item " + item.kind + (def.sway ? " sway" : "");
  el.dataset.type = item.type;
  el.dataset.id = item.id;

  const flip = document.createElement("div");
  flip.className = "flip";
  const img = document.createElement("img");
  img.src = def.url;
  img.alt = def.name;
  img.draggable = false;
  if (item.kind === "fish") img.style.animationDuration = rand(0.6, 1.1).toFixed(2) + "s";
  if (def.sway) img.style.animationDelay = -rand(0, 4).toFixed(2) + "s";
  flip.appendChild(img);
  el.appendChild(flip);

  if (item.kind === "fish") {
    const tag = document.createElement("span");
    tag.className = "name-tag";
    tag.textContent = item.name;
    el.appendChild(tag);
    const hungry = document.createElement("span");
    hungry.className = "hungry-icon";
    hungry.textContent = "❗";
    el.appendChild(hungry);
  }

  // Dugme X za brisanje (kao na Vision Board)
  const del = document.createElement("button");
  del.className = "del";
  del.textContent = "✕";
  del.title = "Ukloni";
  del.setAttribute("data-html2canvas-ignore", "");
  del.addEventListener("pointerdown", (e) => e.stopPropagation());
  del.addEventListener("click", (e) => {
    e.stopPropagation();
    removeItem(item.id);
  });
  el.appendChild(del);

  makeDraggable(el, item);
  itemsEl.appendChild(el);

  rt.set(item.id, {
    el: el, img: img, flipEl: flip, tag: el.querySelector(".name-tag"),
    dir: item.flip ? -1 : 1, tx: 0, ty: 0, wait: 0, tilt: 0,
    phase: Math.random() * 6.28, speed: def.speed ? def.speed * rand(0.8, 1.2) : 0,
    falling: false, vy: 0, dragging: false
  });
  placeEl(item);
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
    r.flipEl.style.transform = "scaleX(" + r.dir + ") rotate(" + r.tilt.toFixed(1) + "deg)";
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
      toast("Uklonjeno 🗑️", 1400);
      return;
    }
    if (item.kind === "fish") checkZoneAfterMove(item);
    else startFall(item);
    selectItem(item.id);
    scheduleSave();
  };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);

  // Dupli klik na dekor ga okrene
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
    toast(item.name + " (" + FISH[item.type].name + ") živi u zoni " + ZONE_NAMES[FISH[item.type].zone] + " – vraća se tamo!", 2400);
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
  document.getElementById("selImg").src = def.url;
  document.getElementById("selType").textContent = def.name;
  const isFish = item.kind === "fish";
  document.getElementById("selZone").textContent = isFish ? "Zona: " + ZONE_NAMES[def.zone] : def.cat === "biljka" ? "🌿 Biljka" : "🪨 Dekoracija";
  document.getElementById("selNameRow").style.display = isFish ? "flex" : "none";
  document.getElementById("selHungerRow").style.display = isFish ? "grid" : "none";
  selName.value = isFish ? item.name : "";
  let fact = def.fact;
  if (!isFish) {
    if (item.type === "aerator") fact = "Upuhuje zrak i stvara mlaz mjehurića (+" + def.oxygen + " kisika).";
    else if (item.type === "skrinja") fact = "Povremeno se otvori i pusti oblak mjehurića. Unutra je blago! 💰";
    else if (def.cat === "biljka") fact = "Biljke proizvode kisik (+" + def.oxygen + ") i usporavaju prljanje vode. Noću daju manje kisika.";
    else fact = "Ukrasni element. Dupli klik ga okreće, a dugmad ispod mijenjaju veličinu i dubinu.";
  }
  document.getElementById("selFact").textContent = fact;
  updateSelHunger();
}

function updateSelHunger() {
  const item = selectedId && findItem(selectedId);
  if (!item || item.kind !== "fish") return;
  const bar = document.getElementById("selHunger");
  bar.style.width = item.hunger + "%";
  bar.style.background = item.hunger > 70 ? "#e74c3c" : item.hunger > 40 ? "#f39c12" : "#2ecc71";
}

selName.addEventListener("input", () => {
  const item = findItem(selectedId);
  if (!item || item.kind !== "fish") return;
  item.name = selName.value.trim() || FISH[item.type].name;
  rt.get(item.id).tag.textContent = item.name;
  scheduleSave();
});

function flipItem(item) {
  const r = rt.get(item.id);
  if (item.kind === "fish") {
    // okreni ribu i posalji je na drugu stranu
    r.dir *= -1;
    const { w } = itemSize(item);
    r.tx = r.dir > 0 ? rand(tankW() * 0.6, tankW() - w) : rand(w, tankW() * 0.4);
    r.wait = 0;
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
      if (item.kind === "fish") {
        item.x += (before.w - after.w) / 2 / tankW();
        item.y += (before.h - after.h) / 2 / tankH();
      } else {
        // dekor ostaje "stajati" na istom mjestu na pijesku
        item.x += (before.w - after.w) / 2 / tankW();
        item.y += (before.h - after.h) / tankH();
      }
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

function updateFish(dt, time) {
  const W = tankW(), H = tankH();
  const lowOxygen = lastStats.oxygen < 30;
  const speedMul = (state.night ? 0.55 : 1) * (lowOxygen ? 0.6 : 1);

  fishList().forEach((item) => {
    const r = rt.get(item.id);
    if (!r) return;
    item.hunger = clamp(item.hunger + dt * 0.7, 0, 100);
    if (r.dragging) return;

    const { w, h } = itemSize(item);
    let cx = item.x * W + w / 2;
    let cy = item.y * H + h / 2;

    // 1) Trazi hranu koja je u njenoj zoni (ili bilo gdje ako su zone iskljucene)
    let food = null;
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

    let tx, ty, mul = 1;
    if (food) {
      tx = food.x; ty = food.y; mul = 1.9;
      r.wait = 0;
    } else {
      tx = r.tx; ty = r.ty;
    }

    if (r.wait > 0 && !food) {
      r.wait -= dt;
    } else {
      const dx = tx - cx, dy = ty - cy;
      const dist = Math.hypot(dx, dy);
      const step = r.speed * mul * speedMul * dt;
      if (food && dist < w * 0.4) {
        eatFood(item, food);
      } else if (dist <= step || dist < 2) {
        if (!food) {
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
    if (r.wait > 0) r.tilt *= 0.95;

    // granice akvarijuma
    cx = clamp(cx, w / 2, W - w / 2);
    cy = clamp(cy, h / 2 + 4, H * SAND_TOP - h * 0.25);

    // lagano talasanje gore-dolje
    const bob = Math.sin(time / 500 + r.phase) * 0.25;
    item.x = (cx - w / 2) / W;
    item.y = (cy - h / 2 + bob) / H;
    placeEl(item);

    r.el.classList.toggle("hungry", item.hunger > 75);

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
  if (!fishList().length) toast("Nema riba za hranjenje 🙂");
  else toast("Mljac! 🍤 Ribe jedu hranu u svojoj zoni, a somovi čiste dno.", 2200);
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
  if (Math.random() < 0.5) popEffect(food.x, food.y - 10, pick(["💛", "😋", "✨"]));
}

function popEffect(x, y, symbol) {
  const p = document.createElement("div");
  p.className = "pop";
  p.textContent = symbol;
  p.style.left = x + "px";
  p.style.top = y + "px";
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

  // aerator – stalni mlaz mjehurica
  state.items.forEach((item) => {
    if (item.kind !== "decor") return;
    const r = rt.get(item.id);
    const { w } = itemSize(item);
    if (item.type === "aerator" && !r.falling && Math.random() < dt * 9) {
      spawnBubble(item.x * W + w / 2 + rand(-6, 6), item.y * H + 6, rand(2, 6));
    }
    // skrinja – povremeno se otvori i pusti oblak mjehurica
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
      // oblak pijeska / mjehurica pri slijetanju
      for (let i = 0; i < 5; i++) spawnBubble(item.x * tankW() + rand(0, w), r.restBottom * H - 4, rand(2, 4));
      scheduleSave();
    }
    item.y = top / H;
    placeEl(item);
  });
}

// ======================================================================
//  SIMULACIJA: KISIK, CISTOCA, SITOST
// ======================================================================
let lastStats = { oxygen: 100, clean: 100, food: 100, health: 100 };

function computeStats() {
  const fish = fishList();
  const decor = state.items.filter((i) => i.kind === "decor");
  let oxy = 50;
  decor.forEach((d) => {
    const def = DECOR[d.type];
    oxy += def.cat === "biljka" && state.night ? def.oxygen * 0.4 : def.oxygen;
  });
  oxy -= fish.length * 3.5;
  oxy = clamp(Math.round(oxy), 0, 100);
  const sat = fish.length ? Math.round(100 - fish.reduce((s, f) => s + f.hunger, 0) / fish.length) : 100;
  const clean = Math.round(state.cleanliness);
  const health = Math.round((oxy + sat + clean) / 3);
  return {
    oxygen: oxy, clean: clean, food: sat, health: health,
    fish: fish.length,
    plants: decor.filter((d) => DECOR[d.type].cat === "biljka").length,
    decor: decor.filter((d) => DECOR[d.type].cat !== "biljka").length,
    top: fish.filter((f) => FISH[f.type].zone === "povrsina").length,
    mid: fish.filter((f) => FISH[f.type].zone === "sredina").length,
    bot: fish.filter((f) => FISH[f.type].zone === "dno").length
  };
}

function simulate(dt) {
  const fishCount = fishList().length;
  const plants = state.items.filter((i) => i.kind === "decor" && DECOR[i.type].cat === "biljka").length;
  const plantFactor = Math.max(0.35, 1 - plants * 0.08);
  state.cleanliness = clamp(state.cleanliness - dt * fishCount * 0.012 * plantFactor, 0, 100);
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

  let face = "😊", text = "Ribe su sretne";
  if (s.health < 30) { face = "😵"; text = "Hitno intervenišite!"; }
  else if (s.health < 50) { face = "😟"; text = "Ribe su pod stresom"; }
  else if (s.health < 75) { face = "🙂"; text = "Moglo bi bolje"; }
  if (!s.fish && !state.items.length) { face = "🫧"; text = "Akvarijum čeka stanare"; }
  document.getElementById("healthFace").textContent = face;
  document.getElementById("healthText").textContent = text + " (" + s.health + "%)";

  let warn = "";
  if (s.fish > COMFORT_FISH) warn = "⚠️ Akvarijum je prenaseljen!";
  else if (s.oxygen < 35) warn = "⚠️ Premalo kisika – dodaj biljke ili aerator.";
  else if (s.clean < 40) warn = "⚠️ Voda je prljava – klikni 🧽 Očisti vodu.";
  else if (s.fish && s.food < 35) warn = "⚠️ Ribe su gladne – nahrani ih! 🍤";
  document.getElementById("warning").textContent = warn;
  updateSelHunger();
}

// ======================================================================
//  GLAVNA PETLJA ANIMACIJE
// ======================================================================
let lastTime = performance.now();
let statsTimer = 0;
let saveTimer = 0;

function loop(time) {
  const dt = Math.min(0.05, (time - lastTime) / 1000);
  lastTime = time;
  if (!paused) {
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
  requestAnimationFrame(loop);
}

// ======================================================================
//  VODA, POZADINA, DAN/NOC, ZONE, IMENA, PAUZA
// ======================================================================
function applyWater(hex) {
  state.water = hex;
  waterColor.value = hex;
  tank.style.background = "linear-gradient(180deg, " + mix(hex, 255, 0.35) + " 0%, " + hex + " 45%, " + mix(hex, 0, 0.5) + " 100%)";
}

function applyWall(kind) {
  state.wall = kind;
  backWall.value = kind;
  if (kind === "none") backWallImg.style.display = "none";
  else {
    backWallImg.style.display = "block";
    backWallImg.src = svgUrl(backWallSvg(kind));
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
const pauseBtn = document.getElementById("pauseBtn");

function applyToggles() {
  tank.classList.toggle("night", state.night);
  nightBtn.classList.toggle("on", state.night);
  nightBtn.textContent = state.night ? "☀️ Dan" : "🌙 Noć";
  tank.classList.toggle("show-zones", state.zones);
  zonesBtn.classList.toggle("on", state.zones);
  zonesBtn.textContent = state.zones ? "🧭 Zone: uklj." : "🧭 Zone: isklj.";
  tank.classList.toggle("show-names", state.names);
  namesBtn.classList.toggle("on", state.names);
}

nightBtn.addEventListener("click", () => {
  state.night = !state.night;
  applyToggles();
  toast(state.night ? "Laku noć 🌙 – ribe usporavaju, a neonke svijetle." : "Dobro jutro ☀️", 2000);
  scheduleSave();
});

zonesBtn.addEventListener("click", () => {
  state.zones = !state.zones;
  applyToggles();
  fishList().forEach(newTarget);           // svaka riba odmah dobije novi cilj
  toast(state.zones ? "Ribe se sortiraju u svoje zone staništa 🧭" : "Ribe slobodno plivaju po cijelom akvarijumu", 2200);
  scheduleSave();
});

namesBtn.addEventListener("click", () => {
  state.names = !state.names;
  applyToggles();
  scheduleSave();
});

pauseBtn.addEventListener("click", () => {
  paused = !paused;
  tank.classList.toggle("paused", paused);
  pauseBtn.classList.toggle("on", paused);
  pauseBtn.textContent = paused ? "▶️ Nastavi" : "⏸️ Pauza";
});

document.getElementById("feedBtn").addEventListener("click", feedAll);

document.getElementById("cleanBtn").addEventListener("click", () => {
  state.cleanliness = 100;
  foods.filter((f) => f.landed).forEach((f) => f.el.remove());
  foods = foods.filter((f) => !f.landed);
  for (let i = 0; i < 30; i++) {
    setTimeout(() => spawnBubble(rand(0, tankW()), tankH() * SAND_TOP, rand(2, 6)), i * 25);
  }
  toast("Voda je čista kao suza 💧");
  scheduleSave();
});

// ======================================================================
//  "IZNENADI ME" – nasumican, ali uravnotezen akvarijum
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
    const tmp = { kind: "decor", type: type, s: s };
    const { w, h } = itemSize(tmp);
    const slotX = ((order[i] + 0.5) / slots) * W;
    const x = clamp(slotX - w / 2 + rand(-20, 20), 0, W - w);
    const bottom = rand(SAND_REST[0], SAND_REST[1]) * H;
    createItem("decor", type, { x: x / W, y: (bottom - h) / H, s: s, flip: Math.random() < 0.5, animateIn: false });
  });

  // ribe po zonama
  const byZone = { povrsina: [], sredina: [], dno: [] };
  for (const k in FISH) byZone[FISH[k].zone].push(k);
  const plan = [["povrsina", 3], ["sredina", 6], ["dno", 2]];
  plan.forEach(([zone, n]) => {
    for (let i = 0; i < n; i++) {
      const type = pick(byZone[zone]);
      const tmp = { kind: "fish", type: type, s: 1 };
      const { w, h } = itemSize(tmp);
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
  toast("Novi akvarijum je spreman 🎲");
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
    if (!silent) toast("Akvarijum je snimljen u preglednik 💾");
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
  state.cleanliness = typeof data.cleanliness === "number" ? data.cleanliness : 100;

  data.items.forEach((it) => {
    const def = it.kind === "fish" ? FISH[it.type] : DECOR[it.type];
    if (!def) return;
    const item = createItem(it.kind, it.type, {
      x: it.x, y: it.y, s: it.s, flip: it.flip, z: it.z, name: it.name, hunger: it.hunger, animateIn: false
    });
    if (item.kind === "decor") startFall(item, true);
  });
  return true;
}

document.getElementById("saveBtn").addEventListener("click", () => saveState(false));

// ======================================================================
//  IZVOZ: PNG i PDF (html2canvas + jsPDF)
// ======================================================================
function libsReady(needPdf) {
  if (typeof html2canvas === "undefined" || (needPdf && !(window.jspdf && window.jspdf.jsPDF))) {
    toast("Biblioteke za izvoz nisu učitane – provjeri internet konekciju.", 3500);
    return false;
  }
  return true;
}

async function captureTank() {
  const prevSel = selectedId;
  selectItem(null);
  tank.classList.add("exporting");
  try {
    return await html2canvas(tank, { backgroundColor: null, scale: 2, logging: false, useCORS: true });
  } finally {
    tank.classList.remove("exporting");
    if (prevSel && findItem(prevSel)) selectItem(prevSel);
  }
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
  if (!libsReady(false)) return;
  toast("Pravim sliku akvarijuma… 📸", 1500);
  const canvas = await captureTank();
  downloadDataUrl(canvas.toDataURL("image/png"), "akvarijum.png");
}

// Tekstualni sazetak akvarijuma (za PDF i email)
function summary() {
  const s = computeStats();
  const counts = {};
  fishList().forEach((f) => (counts[f.type] = (counts[f.type] || 0) + 1));
  const fishLines = Object.keys(counts).map((t) => FISH[t].name + " × " + counts[t] + "  (" + ZONE_NAMES[FISH[t].zone].slice(2) + ")");
  const named = fishList().map((f) => f.name + " – " + FISH[f.type].name);
  const dcounts = {};
  state.items.filter((i) => i.kind === "decor").forEach((d) => (dcounts[d.type] = (dcounts[d.type] || 0) + 1));
  const decorLines = Object.keys(dcounts).map((t) => DECOR[t].name + " × " + dcounts[t]);
  return { s: s, fishLines: fishLines, named: named, decorLines: decorLines };
}

// Izvjestaj kao slika: naslov + snimak akvarijuma + statistika.
// Tekst crtamo na canvas (ne preko jsPDF fontova) da bi slova č, ć, đ, š, ž bila ispravna.
function buildReport(shot) {
  const sum = summary();
  const pad = 60;
  const W = shot.width + pad * 2;
  const headerH = 170;
  const colLines = Math.max(sum.fishLines.length, sum.decorLines.length, 6);
  const infoH = 120 + colLines * 40 + 80;
  const H = headerH + shot.height + infoH;

  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);

  // zaglavlje
  const grad = ctx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, "#0f2740");
  grad.addColorStop(1, "#1e88c7");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, headerH - 30);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 56px Segoe UI, Arial, sans-serif";
  ctx.fillText("Moj akvarijum", pad, 80);
  ctx.font = "28px Segoe UI, Arial, sans-serif";
  ctx.fillText("Snimljeno: " + new Date().toLocaleString("bs-BA"), pad, 120);

  // snimak
  ctx.drawImage(shot, pad, headerH);

  // statistika
  let y = headerH + shot.height + 70;
  const col2 = pad + (W - pad * 2) / 2;
  ctx.fillStyle = "#0f2740";
  ctx.font = "bold 34px Segoe UI, Arial, sans-serif";
  ctx.fillText("Stanovnici (" + sum.s.fish + ")", pad, y);
  ctx.fillText("Biljke i dekor", col2, y);
  ctx.font = "28px Segoe UI, Arial, sans-serif";
  ctx.fillStyle = "#33495c";
  (sum.fishLines.length ? sum.fishLines : ["—"]).forEach((l, i) => ctx.fillText("• " + l, pad, y + 48 + i * 40));
  (sum.decorLines.length ? sum.decorLines : ["—"]).forEach((l, i) => ctx.fillText("• " + l, col2, y + 48 + i * 40));

  y += 48 + colLines * 40 + 10;
  ctx.fillStyle = "#0f2740";
  ctx.font = "bold 30px Segoe UI, Arial, sans-serif";
  ctx.fillText("Kisik: " + sum.s.oxygen + "%    Čistoća: " + sum.s.clean + "%    Sitost: " + sum.s.food + "%    Zdravlje: " + sum.s.health + "%", pad, y);
  ctx.font = "22px Segoe UI, Arial, sans-serif";
  ctx.fillStyle = "#8aa0b2";
  ctx.fillText("Web programiranje 2025 © Internacionalna poslovno-informaciona akademija Tuzla", pad, H - 30);
  return c;
}

async function savePDF() {
  if (!libsReady(true)) return;
  toast("Pravim PDF… 📄", 1500);
  const shot = await captureTank();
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
    "Šaljem ti svoj interaktivni akvarijum 🐠",
    "",
    "Stanovnici (" + sum.s.fish + "):",
    ...(sum.named.length ? sum.named.map((l) => " - " + l) : [" - nema riba"]),
    "",
    "Biljke i dekor:",
    ...(sum.decorLines.length ? sum.decorLines.map((l) => " - " + l) : [" - ništa"]),
    "",
    "Stanje: kisik " + sum.s.oxygen + "%, čistoća " + sum.s.clean + "%, sitost " + sum.s.food + "%, zdravlje " + sum.s.health + "%.",
    "",
    attach ? "U prilogu je akvarijum.pdf." : "",
    "Pozdrav"
  ];
  const href = "mailto:" + encodeURIComponent(email) +
    "?subject=" + encodeURIComponent("Moj akvarijum 🐠") +
    "&body=" + encodeURIComponent(lines.join("\r\n"));

  if (attach) savePDF();                  // PDF se preuzme da ga korisnik prilozi
  const a = document.createElement("a");
  a.href = href;
  document.body.appendChild(a);
  a.click();
  a.remove();
  mailModal.style.display = "none";
  toast(attach ? "Otvaram email… PDF je preuzet – priloži ga u poruku 📎" : "Otvaram email program ✉️", 3500);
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

// Zatvori van modala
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

// Prilagodi pozicije kad se promijeni velicina prozora
window.addEventListener("resize", placeAll);
window.addEventListener("beforeunload", () => saveState(true));

// ======================================================================
//  POKRETANJE
// ======================================================================
buildPalette();
document.getElementById("sand").src = svgUrl(sandSvg());
if (!loadState()) randomAquarium();
applyWater(state.water);
applyWall(state.wall);
applyToggles();
refreshEmpty();
updateStatsPanel();
requestAnimationFrame(loop);
