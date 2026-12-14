// ======================================================================
//  MINI 3D ENGINE – vlastiti kod, bez biblioteka (cisti JavaScript + Canvas 2D)
//
//  Kako radi:
//   - svaka tacka u svijetu (x, y, z) se rotira oko kamere (yaw = lijevo/desno,
//     pitch = gore/dolje) i zatim projektuje na ekran perspektivom (dalje = manje)
//   - staklo akvarijuma je napravljeno od "prstenova" (obris na odredjenoj visini),
//     a izmedju prstenova su stranice (cetverouglovi)
//   - stranice okrenute od kamere crtaju se prve (zadnje staklo), zatim sadrzaj
//     poredan po dubini (od najdaljeg ka najblizem), pa prednje staklo
//  Jedinice su centimetri. Osa y gleda gore, z prema posmatracu.
// ======================================================================

// ====== Oblici akvarijuma ======
const SHAPES = {
  pravougaoni: { name: "Pravougaoni",           type: "box", W: 110, H: 60, D: 46 },
  kocka:       { name: "Kocka",                 type: "box", W: 66,  H: 66, D: 66 },
  panoramski:  { name: "Panoramski (zaobljen)",  type: "bow", W: 116, H: 60, D: 40, bulge: 16 },
  valjak:      { name: "Valjak (okrugli)",      type: "cyl", R: 40, H: 80 },
  sestougaoni: { name: "Šestougaoni",           type: "hex", R: 43, H: 74 },
  kugla:       { name: "Kugla (bokal)",         type: "sphere", R: 46 }
};
const SIZES = { mali: 0.8, srednji: 1, veliki: 1.2 };

// ====== Kamera ======
const cam = { yaw: -0.5, pitch: 0.26, zoom: 1, auto: false, follow: null };
const view = { W: 900, H: 600, CX: 450, CY: 300, F: 700, dist: 300, T: { x: 0, y: 20, z: 0 }, cY: 1, sY: 0, cP: 1, sP: 0 };
let geo = null;            // trenutna geometrija akvarijuma

// Rotacija vektora u prostor kamere (bez pomjeranja)
function rot(x, y, z) {
  const x1 = x * view.cY + z * view.sY;
  const z1 = -x * view.sY + z * view.cY;
  const y1 = y * view.cP - z1 * view.sP;
  const z2 = y * view.sP + z1 * view.cP;
  return [x1, y1, z2];
}

// Projekcija tacke iz svijeta na ekran
function project(x, y, z) {
  const r = rot(x - view.T.x, y - view.T.y, z - view.T.z);
  const depth = Math.max(1, view.dist - r[2]);
  const s = view.F / depth;
  return { x: view.CX + r[0] * s, y: view.CY - r[1] * s, s: s, depth: depth };
}

// Obrnuto: tacka na ekranu + dubina -> tacka u svijetu
function unproject(sx, sy, depth) {
  const x1 = ((sx - view.CX) * depth) / view.F;
  const y1 = (-(sy - view.CY) * depth) / view.F;
  const z2 = view.dist - depth;
  const y = y1 * view.cP + z2 * view.sP;
  const z1 = -y1 * view.sP + z2 * view.cP;
  return {
    x: x1 * view.cY - z1 * view.sY + view.T.x,
    y: y + view.T.y,
    z: x1 * view.sY + z1 * view.cY + view.T.z
  };
}

// Zraka iz kamere kroz tacku na ekranu presijeca horizontalnu ravan y = Y
function rayToPlaneY(sx, sy, Y) {
  const a = unproject(sx, sy, 40), b = unproject(sx, sy, 400);
  const dy = b.y - a.y;
  if (Math.abs(dy) < 1e-6) return null;
  const t = (Y - a.y) / dy;
  if (t < 0) return null;
  return { x: a.x + (b.x - a.x) * t, y: Y, z: a.z + (b.z - a.z) * t };
}

function cameraWorldY() {
  return view.T.y + view.dist * view.sP;
}

// ====== Geometrija oblika ======
function circlePts(r, n, offset) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = offset + (i / n) * Math.PI * 2;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return pts;
}

function buildGeometry(shapeKey, sizeKey) {
  const s = SHAPES[shapeKey] || SHAPES.pravougaoni;
  const k = SIZES[sizeKey] || 1;
  const g = { key: shapeKey, name: s.name, type: s.type, bottomY: 0, centerY: null };
  let fixed = null;

  if (s.type === "box") {
    const W = s.W * k / 2, D = s.D * k / 2;
    fixed = [[-W, -D], [W, -D], [W, D], [-W, D]];
    g.topY = s.H * k;
  } else if (s.type === "bow") {
    const W = s.W * k / 2, D = s.D * k / 2, B = s.bulge * k;
    fixed = [[-W, -D], [W, -D]];
    for (let i = 0; i <= 18; i++) {
      const x = W - (i / 18) * 2 * W;
      fixed.push([x, D + B * (1 - (x / W) * (x / W))]);
    }
    g.topY = s.H * k;
  } else if (s.type === "cyl") {
    fixed = circlePts(s.R * k, 36, 0);
    g.topY = s.H * k;
  } else if (s.type === "hex") {
    fixed = circlePts(s.R * k, 6, Math.PI / 6);
    g.topY = s.H * k;
  } else {
    // kugla: centar podignut tako da je dno ravno (odsjeceno)
    const R = s.R * k;
    g.R = R;
    g.centerY = R * 0.8;
    g.topY = g.centerY + R * 0.72;
  }

  // sve tacke obrisa idu u smjeru suprotnom od kazaljke (za provjeru "unutra")
  if (fixed) {
    let area = 0;
    for (let i = 0; i < fixed.length; i++) {
      const a = fixed[i], b = fixed[(i + 1) % fixed.length];
      area += a[0] * b[1] - b[0] * a[1];
    }
    if (area < 0) fixed.reverse();
    g.outline = () => fixed;
  } else {
    const pts = circlePts(1, 32, 0);
    g.outline = (y) => {
      const dy = y - g.centerY;
      const r = Math.sqrt(Math.max(4, g.R * g.R - dy * dy));
      return pts.map((p) => [p[0] * r, p[1] * r]);
    };
  }

  g.sandY = 7 * k + (s.type === "sphere" ? 2 : 0);
  g.waterY = g.topY - (s.type === "sphere" ? 6 : 4) * k;

  // visine prstenova za crtanje stakla
  if (s.type === "sphere") {
    const lv = new Set([0, g.sandY, g.waterY, g.topY]);
    for (let y = 4; y < g.topY; y += 5) lv.add(+y.toFixed(2));
    g.levels = [...lv].sort((a, b) => a - b);
  } else {
    g.levels = [0, g.sandY, g.waterY, g.topY];
  }

  // granice podnozja (za ormaric) i najsira tacka
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  g.levels.forEach((y) => g.outline(y).forEach((p) => {
    minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
    minZ = Math.min(minZ, p[1]); maxZ = Math.max(maxZ, p[1]);
  }));
  g.bounds = { minX, maxX, minZ, maxZ };
  g.width = maxX - minX;
  g.depthZ = maxZ - minZ;

  // zapremina vode u litrima (zbir povrsina presjeka)
  let vol = 0;
  for (let y = g.sandY; y < g.waterY; y += 1) vol += polyArea(g.outline(y + 0.5));
  g.liters = Math.round(vol / 1000);

  // kamenčići pijeska i odsjaji svjetla na dnu
  g.pebbles = [];
  const colors = ["#c9a66b", "#b08d57", "#e8d3a2", "#a3896a", "#d9c08f", "#8f7a60", "#f1e2bd"];
  const n = Math.round(polyArea(g.outline(g.sandY)) / 18);
  for (let i = 0; i < n; i++) {
    const p = randomPointInside(g, g.sandY, 1);
    if (p) g.pebbles.push({ x: p.x, z: p.z, r: 0.3 + Math.random() * 0.9, c: colors[Math.floor(Math.random() * colors.length)] });
  }
  g.caustics = [];
  for (let i = 0; i < 45; i++) {
    const p = randomPointInside(g, g.sandY, 3);
    if (p) g.caustics.push({ x: p.x, z: p.z, r: 2 + Math.random() * 5, ph: Math.random() * 6.28, sp: 0.8 + Math.random() * 1.6 });
  }
  return g;
}

function polyArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(a) / 2;
}

// Da li je tacka (x, z) unutar obrisa na visini y, sa razmakom m od stakla
function insideXZ(g, x, z, y, m) {
  const pts = g.outline(y);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const ex = b[0] - a[0], ez = b[1] - a[1];
    const len = Math.hypot(ex, ez) || 1;
    const cross = (ex * (z - a[1]) - ez * (x - a[0])) / len;
    if (cross < m) return false;
  }
  return true;
}

// Ako je tacka izvan, pomjeri je prema sredini dok ne bude unutra
function clampXZ(g, x, z, y, m) {
  if (insideXZ(g, x, z, y, m)) return [x, z];
  let lo = 0, hi = 1;
  for (let i = 0; i < 18; i++) {
    const t = (lo + hi) / 2;
    if (insideXZ(g, x * t, z * t, y, m)) lo = t; else hi = t;
  }
  return [x * lo, z * lo];
}

function randomPointInside(g, y, m) {
  const b = g.bounds;
  for (let i = 0; i < 40; i++) {
    const x = b.minX + Math.random() * (b.maxX - b.minX);
    const z = b.minZ + Math.random() * (b.maxZ - b.minZ);
    if (insideXZ(g, x, z, y, m)) return { x, y, z };
  }
  return { x: 0, y, z: 0 };
}

// Polovina sirine akvarijuma na visini y duz ose x (za LED lampu)
function halfWidthAtY(g, y) {
  let lo = 0, hi = g.width;
  for (let i = 0; i < 20; i++) {
    const m = (lo + hi) / 2;
    if (insideXZ(g, m, 0, y, 0) && insideXZ(g, -m, 0, y, 0)) lo = m; else hi = m;
  }
  return lo;
}

// ====== Pomocne funkcije za crtanje ======
function pathPoly(ctx, pts) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}

function convexHull(points) {
  const pts = points.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  if (pts.length < 3) return pts;
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower = [], upper = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  upper.pop(); lower.pop();
  return lower.concat(upper);
}

function ringPts(y) {
  return geo.outline(y).map((p) => project(p[0], y, p[1]));
}

// Poligon na podu/zidu koji moze biti iza kamere – odsijecanje bliske ravni
function projectClipped(pts3) {
  const NEAR = 15;
  const cam3 = pts3.map((p) => {
    const r = rot(p[0] - view.T.x, p[1] - view.T.y, p[2] - view.T.z);
    return { x: r[0], y: r[1], d: view.dist - r[2] };
  });
  const out = [];
  for (let i = 0; i < cam3.length; i++) {
    const a = cam3[i], b = cam3[(i + 1) % cam3.length];
    const ain = a.d >= NEAR, bin = b.d >= NEAR;
    if (ain) out.push(a);
    if (ain !== bin) {
      const t = (NEAR - a.d) / (b.d - a.d);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, d: NEAR });
    }
  }
  return out.map((p) => ({ x: view.CX + (p.x * view.F) / p.d, y: view.CY - (p.y * view.F) / p.d }));
}

function rgbStr(c, a) {
  return a == null ? "rgb(" + c.map(Math.round).join(",") + ")" : "rgba(" + c.map(Math.round).join(",") + "," + a + ")";
}
function mixRgb(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

// ====== Postavljanje kamere za trenutni okvir ======
const camTarget = { x: 0, y: 20, z: 0, d: 300 };
function setupView(W, H) {
  view.W = W; view.H = H;
  view.CX = W / 2; view.CY = H * 0.52;
  view.F = H * 1.3;
  const span = Math.max(geo.width, geo.depthZ * 0.9);
  const tall = geo.topY + 52;
  // akvarijum popuni veći dio scene (ranije je bio sitan u sredini sobe)
  const baseDist = Math.max((span * view.F) / (0.8 * W), (tall * view.F) / (0.9 * H));
  let tx = 0, ty = geo.topY * 0.42 - 9, tz = 0, d = baseDist / cam.zoom;

  // kamera prati odabranu ribu
  const f = cam.follow && typeof findItem === "function" ? findItem(cam.follow) : null;
  if (f) {
    tx = f.x; ty = f.y; tz = f.z; d = (baseDist * 0.5) / cam.zoom;
  } else cam.follow = null;

  // glatko pomjeranje kamere
  // zastita: ako je kamera ikad dobila neispravnu vrijednost, postavi je ispocetka
  if (![camTarget.x, camTarget.y, camTarget.z, camTarget.d].every(Number.isFinite) || !Number.isFinite(d)) {
    camTarget.snap = true;
    if (!Number.isFinite(d)) d = 300;
  }
  const k = camTarget.snap ? 1 : 0.12;
  camTarget.snap = false;
  camTarget.x += (tx - camTarget.x) * k;
  camTarget.y += (ty - camTarget.y) * k;
  camTarget.z += (tz - camTarget.z) * k;
  camTarget.d += (d - camTarget.d) * k;
  view.T = { x: camTarget.x, y: camTarget.y, z: camTarget.z };
  view.dist = camTarget.d;
  view.cY = Math.cos(cam.yaw); view.sY = Math.sin(cam.yaw);
  view.cP = Math.cos(cam.pitch); view.sP = Math.sin(cam.pitch);
}

function snapCamera() {
  camTarget.snap = true;   // na sljedecem okviru kamera odmah skoci na novi akvarijum
}

// ====== Soba, ormaric ======
const ROOMS = {
  dnevna: { name: "Dnevna soba",  wall: [[236, 224, 204], [214, 198, 172]], floor: [[150, 108, 72], [110, 76, 48]] },
  plava:  { name: "Plava soba",   wall: [[214, 229, 240], [176, 199, 219]], floor: [[130, 96, 66], [96, 68, 44]] },
  zelena: { name: "Zelena soba",  wall: [[222, 234, 212], [190, 208, 178]], floor: [[120, 88, 60], [86, 62, 40]] },
  tamna:  { name: "Tamna soba",   wall: [[36, 44, 60], [20, 25, 36]],       floor: [[52, 42, 36], [30, 24, 20]] }
};

function drawRoom(ctx, light) {
  const room = ROOMS[state.room] || ROOMS.dnevna;
  const g = ctx.createLinearGradient(0, 0, 0, view.H);
  g.addColorStop(0, rgbStr(room.wall[0]));
  g.addColorStop(1, rgbStr(room.wall[1]));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, view.W, view.H);

  // sjaj LED lampe na zidu iza akvarijuma
  if (light.level > 0.15) {
    const c = project(0, geo.topY * 0.6, geo.bounds.minZ - 30);
    const rg = ctx.createRadialGradient(c.x, c.y, 10, c.x, c.y, geo.width * c.s * 1.1);
    rg.addColorStop(0, rgbStr(light.color, 0.22 * light.level));
    rg.addColorStop(1, rgbStr(light.color, 0));
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, view.W, view.H);
  }

  // pod (parket)
  const fy = CABINET_Y;
  const floor = projectClipped([[-500, fy, -160], [500, fy, -160], [500, fy, 600], [-500, fy, 600]]);
  if (floor.length > 2) {
    const top = Math.min(...floor.map((p) => p.y));
    const fg = ctx.createLinearGradient(0, top, 0, view.H);
    fg.addColorStop(0, rgbStr(room.floor[1]));
    fg.addColorStop(1, rgbStr(room.floor[0]));
    ctx.fillStyle = fg;
    pathPoly(ctx, floor);
    ctx.fill();
    // daske parketa
    ctx.strokeStyle = "rgba(0,0,0,0.12)";
    ctx.lineWidth = 1;
    for (let x = -480; x <= 480; x += 24) {
      const l = projectClipped([[x, fy, -160], [x + 0.01, fy, -160], [x + 0.01, fy, 600], [x, fy, 600]]);
      if (l.length > 2) {
        ctx.beginPath();
        ctx.moveTo(l[0].x, l[0].y);
        ctx.lineTo(l[l.length - 1].x, l[l.length - 1].y);
        ctx.stroke();
      }
    }
    // lajsna izmedju zida i poda
    const a = project(-500, fy, -160), b = project(500, fy, -160);
    ctx.strokeStyle = "rgba(0,0,0,0.25)";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }

  // atmosfera: topao snop svjetla iza akvarijuma i tamniji rubovi slike (vinjeta)
  const cc = project(0, geo.topY * 0.5, geo.bounds.minZ - 40);
  const spot = ctx.createRadialGradient(cc.x, cc.y, 0, cc.x, cc.y, Math.max(view.W, view.H) * 0.7);
  spot.addColorStop(0, "rgba(255,244,214,0.20)");
  spot.addColorStop(1, "rgba(255,244,214,0)");
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, view.W, view.H);
  const vg = ctx.createRadialGradient(view.W / 2, view.H * 0.5, Math.min(view.W, view.H) * 0.35, view.W / 2, view.H * 0.5, Math.max(view.W, view.H) * 0.75);
  vg.addColorStop(0, "rgba(10,14,24,0)");
  vg.addColorStop(1, "rgba(10,14,24,0.38)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, view.W, view.H);
}

const CABINET_Y = -44;

function boxFaces(x0, x1, y0, y1, z0, z1) {
  return [
    { n: [0, 0, 1],  c: [(x0 + x1) / 2, (y0 + y1) / 2, z1], p: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], side: "front" },
    { n: [0, 0, -1], c: [(x0 + x1) / 2, (y0 + y1) / 2, z0], p: [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], side: "back" },
    { n: [1, 0, 0],  c: [x1, (y0 + y1) / 2, (z0 + z1) / 2], p: [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], side: "right" },
    { n: [-1, 0, 0], c: [x0, (y0 + y1) / 2, (z0 + z1) / 2], p: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], side: "left" },
    { n: [0, 1, 0],  c: [(x0 + x1) / 2, y1, (z0 + z1) / 2], p: [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], side: "top" },
    { n: [0, -1, 0], c: [(x0 + x1) / 2, y0, (z0 + z1) / 2], p: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], side: "bottom" }
  ];
}

function isFrontFacing(n, c) {
  const rn = rot(n[0], n[1], n[2]);
  const rc = rot(c[0] - view.T.x, c[1] - view.T.y, c[2] - view.T.z);
  return rn[0] * -rc[0] + rn[1] * -rc[1] + rn[2] * (view.dist - rc[2]) > 0;
}

function drawCabinet(ctx) {
  const b = geo.bounds, m = 4;
  const x0 = b.minX - m, x1 = b.maxX + m, z0 = b.minZ - m, z1 = b.maxZ + m;
  // sjena na podu
  const sh = project(0, CABINET_Y, (z0 + z1) / 2);
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath();
  ctx.ellipse(sh.x, sh.y + 4, (x1 - x0) * 0.62 * sh.s, (z1 - z0) * 0.5 * sh.s * Math.max(0.25, view.sP) + 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const colors = { top: "#8a5d3a", front: "#6b4428", back: "#5a3920", left: "#55361f", right: "#55361f", bottom: "#3b2615" };
  boxFaces(x0, x1, CABINET_Y, 0, z0, z1).forEach((f) => {
    if (!isFrontFacing(f.n, f.c)) return;
    const pts = f.p.map((p) => project(p[0], p[1], p[2]));
    ctx.fillStyle = colors[f.side];
    pathPoly(ctx, pts);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.3)";
    ctx.lineWidth = 1;
    ctx.stroke();
    if (f.side === "front" || f.side === "back") {
      // vrata ormarica sa rucicama
      const z = f.side === "front" ? z1 : z0, mid = (x0 + x1) / 2, ins = 3;
      [[x0 + ins, mid - 1], [mid + 1, x1 - ins]].forEach(([a, c]) => {
        const d = [[a, CABINET_Y + ins, z], [c, CABINET_Y + ins, z], [c, -ins, z], [a, -ins, z]].map((p) => project(p[0], p[1], p[2]));
        ctx.strokeStyle = "rgba(0,0,0,0.35)";
        ctx.lineWidth = 1.5;
        pathPoly(ctx, d);
        ctx.stroke();
      });
      [mid - 4, mid + 4].forEach((x) => {
        const k = project(x, CABINET_Y / 2, z);
        ctx.fillStyle = "#d4af37";
        ctx.beginPath();
        ctx.arc(k.x, k.y, Math.max(1.5, 1.2 * k.s), 0, Math.PI * 2);
        ctx.fill();
      });
    }
  });
}

// ====== Stranice stakla ======
function tankFaces() {
  const faces = [];
  const lv = geo.levels;
  const center = geo.centerY;
  for (let i = 0; i < lv.length - 1; i++) {
    const y0 = lv[i], y1 = lv[i + 1];
    const o0 = geo.outline(y0), o1 = geo.outline(y1);
    const band = y1 <= geo.sandY + 0.01 ? "sand" : y1 <= geo.waterY + 0.01 ? "water" : "air";
    for (let j = 0; j < o0.length; j++) {
      const k = (j + 1) % o0.length;
      const p = [[o0[j][0], y0, o0[j][1]], [o0[k][0], y0, o0[k][1]], [o1[k][0], y1, o1[k][1]], [o1[j][0], y1, o1[j][1]]];
      const c = [(p[0][0] + p[1][0] + p[2][0] + p[3][0]) / 4, (y0 + y1) / 2, (p[0][2] + p[1][2] + p[2][2] + p[3][2]) / 4];
      // normala prema van
      const ax = p[2][0] - p[0][0], ay = p[2][1] - p[0][1], az = p[2][2] - p[0][2];
      const bx = p[3][0] - p[1][0], by = p[3][1] - p[1][1], bz = p[3][2] - p[1][2];
      let n = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
      const oy = center == null ? c[1] : center;
      if (n[0] * c[0] + n[1] * (c[1] - oy) + n[2] * c[2] < 0) n = n.map((v) => -v);
      faces.push({ p, c, n, band, y0, y1, level: i, j });
    }
  }
  faces.forEach((f) => (f.front = isFrontFacing(f.n, f.c)));
  return faces;
}

function waterColors() {
  const base = hexToRgb(state.water);
  return { top: mixRgb(base, [255, 255, 255], 0.3), mid: base, bottom: mixRgb(base, [0, 0, 0], 0.5) };
}

function waterColorAt(y) {
  const wc = waterColors();
  const t = (y - geo.sandY) / (geo.waterY - geo.sandY);
  return t > 0.5 ? mixRgb(wc.mid, wc.top, (t - 0.5) * 2) : mixRgb(wc.bottom, wc.mid, t * 2);
}

function fillFace(ctx, f, back) {
  const pts = f.p.map((p) => project(p[0], p[1], p[2]));
  pathPoly(ctx, pts);
  if (f.band === "sand") {
    const a = project(f.c[0], f.y1, f.c[2]), b = project(f.c[0], f.y0, f.c[2]);
    const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    g.addColorStop(0, back ? "#b89a62" : "#dcc28e");
    g.addColorStop(1, back ? "#8a6d40" : "#a3804c");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = ctx.fillStyle;   // bez vidljivih spojeva izmedju traka
    ctx.lineWidth = 0.6;
    ctx.stroke();
  } else if (f.band === "water") {
    if (!back) return;
    if (f.y1 - f.y0 > 12) {
      const a = project(f.c[0], f.y1, f.c[2]), b = project(f.c[0], f.y0, f.c[2]);
      const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      const wc = waterColors();
      g.addColorStop(0, rgbStr(mixRgb(wc.top, [0, 0, 0], 0.12)));
      g.addColorStop(0.45, rgbStr(mixRgb(wc.mid, [0, 0, 0], 0.12)));
      g.addColorStop(1, rgbStr(mixRgb(wc.bottom, [0, 0, 0], 0.12)));
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = rgbStr(mixRgb(waterColorAt((f.y0 + f.y1) / 2), [0, 0, 0], 0.12));
    }
    ctx.fill();
    ctx.strokeStyle = ctx.fillStyle;   // bez vidljivih spojeva izmedju traka
    ctx.lineWidth = 0.6;
    ctx.stroke();
  } else if (back) {
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.fill();
  }
}

// ====== Svjetlo LED lampe ======
const LAMP_MODES = {
  bijela:     { name: "Bijela (dan)",         color: [255, 247, 226], level: 1 },
  topla:      { name: "Topla (zalazak)",      color: [255, 170, 90],  level: 0.8 },
  plava:      { name: "Plava (mjesečina)",    color: [90, 140, 255],  level: 0.3 },
  ljubicasta: { name: "Ljubičasta (biljke)",  color: [200, 120, 255], level: 0.8 },
  rgb:        { name: "RGB disko",            color: null,            level: 0.75 },
  ciklus:     { name: "Automatski dan/noć",   color: null,            level: 1 },
  ugasena:    { name: "Ugašena",              color: [0, 0, 0],       level: 0.05 }
};

function hsl2rgb(h, s, l) {
  const a = s * Math.min(l, 1 - l);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return [f(0), f(8), f(4)];
}

// Vraca boju i jacinu svjetla u akvarijumu
function lightInfo() {
  const mode = LAMP_MODES[state.lamp.mode] || LAMP_MODES.bijela;
  const bright = state.lamp.bright / 100;
  let color = mode.color, level = mode.level, phase = "";
  if (state.lamp.mode === "rgb") color = hsl2rgb((simTime * 40) % 360, 0.9, 0.6);
  if (state.lamp.mode === "ciklus") {
    // jedan dan traje 2 minute: izlazak, dan, zalazak, noc
    const t = (simTime % 120) / 120;
    const W = [255, 247, 226], O = [255, 160, 80], M = [90, 140, 255];
    if (t < 0.1) { color = mixRgb(M, O, t / 0.1); level = 0.3 + 0.5 * (t / 0.1); phase = "Izlazak sunca"; }
    else if (t < 0.15) { color = mixRgb(O, W, (t - 0.1) / 0.05); level = 0.8 + 0.2 * ((t - 0.1) / 0.05); phase = "Izlazak sunca"; }
    else if (t < 0.5) { color = W; level = 1; phase = "Dan"; }
    else if (t < 0.6) { color = mixRgb(W, O, (t - 0.5) / 0.1); level = 1 - 0.3 * ((t - 0.5) / 0.1); phase = "Zalazak"; }
    else if (t < 0.66) { color = mixRgb(O, M, (t - 0.6) / 0.06); level = 0.7 - 0.4 * ((t - 0.6) / 0.06); phase = "Zalazak"; }
    else { color = M; level = 0.3; phase = "Noć"; }
  }
  const on = state.lamp.mode !== "ugasena";
  return { color: color, level: on ? Math.max(0.05, level * (0.35 + 0.65 * bright)) : 0.05, on: on, phase: phase, purple: state.lamp.mode === "ljubicasta" };
}

function drawLamp(ctx, light) {
  const hw = halfWidthAtY(geo, geo.topY) * (geo.type === "sphere" ? 1.15 : 1);
  const yb = geo.topY + (geo.type === "sphere" ? 5 : 3.5);
  const zc = 0;
  // nozice lampe
  ctx.strokeStyle = "#20252c";
  ctx.lineWidth = 2;
  [-hw, hw].forEach((x) => {
    const a = project(x, yb, zc), b = project(x * (geo.type === "sphere" ? 0.87 : 1), geo.topY, zc);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  });
  // tijelo lampe
  const cols = { top: "#3a414b", front: "#2a3038", back: "#2a3038", left: "#1d2228", right: "#1d2228", bottom: "#15191e" };
  boxFaces(-hw, hw, yb, yb + 2.4, zc - 3.5, zc + 3.5).forEach((f) => {
    if (!isFrontFacing(f.n, f.c)) return;
    const pts = f.p.map((p) => project(p[0], p[1], p[2]));
    ctx.fillStyle = cols[f.side];
    pathPoly(ctx, pts);
    ctx.fill();
  });
  // LED traka
  if (light.on) {
    const a = project(-hw + 2, yb - 0.1, zc), b = project(hw - 2, yb - 0.1, zc);
    ctx.save();
    ctx.shadowColor = rgbStr(light.color);
    ctx.shadowBlur = 18;
    ctx.strokeStyle = rgbStr(mixRgb(light.color, [255, 255, 255], 0.4));
    ctx.lineWidth = Math.max(2, 1.3 * a.s);
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.restore();
  }
  // mali indikator na lampi
  const ind = project(hw - 4, yb + 1.2, zc + 3.6);
  ctx.fillStyle = light.on ? "#2ecc71" : "#e74c3c";
  ctx.beginPath(); ctx.arc(ind.x, ind.y, Math.max(1.5, 0.5 * ind.s), 0, Math.PI * 2); ctx.fill();
  return { hw, yb };
}

// ====== Crtanje sadrzaja (ribe, dekor, mjehurici, hrana) ======
function drawSprite(ctx, img, x, y, w, h, opts) {
  ctx.save();
  ctx.translate(x, y);
  if (opts.rotate) ctx.rotate(opts.rotate);
  ctx.scale(opts.sx || 1, opts.sy || 1);
  if (opts.tilt) ctx.rotate(opts.tilt);
  if (opts.glow) { ctx.shadowColor = opts.glow; ctx.shadowBlur = opts.glowBlur || 14; }
  ctx.drawImage(img, -w / 2, opts.anchorBottom ? -h : -h / 2, w, h);
  ctx.restore();
}

// ====== GLAVNA FUNKCIJA CRTANJA SCENE ======
// opts.ui = true -> crta i oznake (odabir, ikonice) i pamti gdje je koji element (za klik)
function renderScene(ctx, W, H, opts) {
  opts = opts || {};
  setupView(W, H);
  const light = lightInfo();
  const time = simTime;
  const hits = [];

  drawRoom(ctx, light);
  drawCabinet(ctx);

  const faces = tankFaces();

  // 1) zadnje staklo (voda koja se vidi kroz akvarijum)
  faces.filter((f) => !f.front).forEach((f) => fillFace(ctx, f, true));

  // 2) pijesak (gornja povrsina) + kamencici + odsjaji svjetla
  const sandRing = ringPts(geo.sandY);
  const sb = sandRing.reduce((a, p) => ({ t: Math.min(a.t, p.y), b: Math.max(a.b, p.y) }), { t: 1e9, b: -1e9 });
  const sg = ctx.createLinearGradient(0, sb.t, 0, sb.b);
  sg.addColorStop(0, "#d6bd8a");
  sg.addColorStop(1, "#efdcae");
  ctx.fillStyle = sg;
  pathPoly(ctx, sandRing);
  ctx.fill();
  const flat = 0.3 + 0.65 * Math.abs(view.sP);
  geo.pebbles.forEach((p) => {
    const q = project(p.x, geo.sandY, p.z);
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.ellipse(q.x, q.y, p.r * q.s, p.r * q.s * flat, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  if (light.level > 0.35) {
    geo.caustics.forEach((c) => {
      const q = project(c.x + Math.sin(time * 0.7 + c.ph) * 2, geo.sandY + 0.1, c.z);
      const a = (0.06 + 0.06 * Math.sin(time * c.sp + c.ph)) * light.level;
      if (a <= 0) return;
      ctx.fillStyle = "rgba(255,255,255," + a.toFixed(3) + ")";
      ctx.beginPath();
      ctx.ellipse(q.x, q.y, c.r * q.s, c.r * q.s * flat, Math.sin(c.ph) * 0.6, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // 3) zone stanista (isprekidani prstenovi)
  if (state.zones && opts.ui) {
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 1.2;
    const labels = [["Površina", zoneY("povrsina"), "arrow-up"], ["Sredina", zoneY("sredina"), "arrows-h"], ["Dno", zoneY("dno"), "arrow-down"]];
    [ZONE_SPLIT[0], ZONE_SPLIT[1]].forEach((f) => {
      const y = geo.sandY + f * (geo.waterY - geo.sandY);
      const r = geo.outline(y).map((p) => project(p[0] * 0.98, y, p[1] * 0.98));
      pathPoly(ctx, r);
      ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.font = "bold 11px Segoe UI, Arial, sans-serif";
    labels.forEach(([t, zr, icon]) => {
      const y = (zr[0] + zr[1]) / 2;
      const ring = geo.outline(y).map((p) => project(p[0], y, p[1]));
      const left = ring.reduce((a, p) => (p.x < a.x ? p : a), ring[0]);
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      const tw = ctx.measureText(t).width + 30;
      ctx.fillRect(left.x + 6, left.y - 9, tw, 18);
      crtajIkonu(ctx, icon, left.x + 17, left.y, 12, "rgba(255,255,255,0.9)", 2.6);
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.fillText(t, left.x + 28, left.y + 4);
    });
    ctx.restore();
  }

  // 4) sjene riba na pijesku
  if (light.level > 0.2) {
    fishList().forEach((f) => {
      const sz = fishSize(f);
      const q = project(f.x, geo.sandY + 0.2, f.z);
      const hgt = clamp((f.y - geo.sandY) / (geo.waterY - geo.sandY), 0, 1);
      ctx.fillStyle = "rgba(0,0,0," + (0.22 * (1 - hgt * 0.7) * light.level).toFixed(3) + ")";
      ctx.beginPath();
      ctx.ellipse(q.x, q.y, sz.w * 0.42 * q.s, sz.w * 0.42 * q.s * flat * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  const above = cameraWorldY() > geo.waterY;
  const surfacePts = ringPts(geo.waterY);
  const drawSurface = () => {
    const wc = waterColors();
    ctx.fillStyle = rgbStr(mixRgb(wc.top, [255, 255, 255], 0.35), above ? 0.22 : 0.35);
    pathPoly(ctx, surfacePts);
    ctx.fill();
    // talasici na povrsini
    ctx.save();
    pathPoly(ctx, surfacePts);
    ctx.clip();
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 1.2;
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      for (let x = geo.bounds.minX; x <= geo.bounds.maxX; x += 4) {
        const z = i * geo.depthZ / 9 + Math.sin(x * 0.12 + time * 1.5 + i) * 1.5;
        const q = project(x, geo.waterY, z);
        x === geo.bounds.minX ? ctx.moveTo(q.x, q.y) : ctx.lineTo(q.x, q.y);
      }
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 1.2;
    pathPoly(ctx, surfacePts);
    ctx.stroke();
  };
  if (!above) drawSurface();

  // 5) sadrzaj poredan po dubini
  const list = [];
  state.items.forEach((item) => {
    if (item.kind === "decor") {
      const r = rt.get(item.id);
      const yb = geo.sandY - 0.8 + (r && r.fall ? r.fall : 0);
      const q = project(item.x, yb, item.z);
      list.push({ d: q.depth, item, q });
    } else {
      const q = project(item.x, item.y, item.z);
      list.push({ d: q.depth, item, q });
    }
  });
  bubbles.forEach((b) => {
    const q = project(b.x, b.y, b.z);
    list.push({ d: q.depth, bubble: b, q });
  });
  foods.forEach((f) => {
    const q = project(f.x, f.y, f.z);
    list.push({ d: q.depth, food: f, q });
  });
  inks.forEach((k) => {
    const q = project(k.x, k.y, k.z);
    list.push({ d: q.depth, ink: k, q });
  });
  list.sort((a, b) => b.d - a.d);

  const glowing = [];
  list.forEach((e) => {
    if (e.ink) {
      // oblak tinte: tamna mrlja koja se siri i blijedi
      const k = e.ink;
      const rr = Math.max(2, k.r * e.q.s);
      const a = 0.85 * Math.min(1, k.t * 4) * Math.max(0, 1 - k.t / k.life);
      const g = ctx.createRadialGradient(e.q.x, e.q.y, 0, e.q.x, e.q.y, rr);
      g.addColorStop(0, "rgba(28,18,40," + a.toFixed(3) + ")");
      g.addColorStop(0.6, "rgba(40,26,58," + (a * 0.6).toFixed(3) + ")");
      g.addColorStop(1, "rgba(40,26,58,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(e.q.x, e.q.y, rr, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (e.bubble) {
      const r = Math.max(0.8, e.bubble.r * e.q.s);
      ctx.beginPath();
      ctx.arc(e.q.x, e.q.y, r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.75)";
      ctx.lineWidth = 1;
      ctx.stroke();
      return;
    }
    if (e.food) {
      const f = e.food, def = FOODS[f.type];
      const r = Math.max(1.2, def.size * e.q.s);
      ctx.globalAlpha = f.landed ? Math.max(0, 1 - f.age / (def.decay + 10)) : 1;
      ctx.fillStyle = def.color;
      if (f.type === "crvi") {
        ctx.strokeStyle = def.color;
        ctx.lineWidth = Math.max(1, r * 0.6);
        ctx.beginPath();
        ctx.moveTo(e.q.x - r * 1.5, e.q.y);
        ctx.quadraticCurveTo(e.q.x, e.q.y - r * 1.4 * Math.sin(time * 6 + f.ph), e.q.x + r * 1.5, e.q.y);
        ctx.stroke();
      } else if (f.type === "pahuljice") {
        ctx.save();
        ctx.translate(e.q.x, e.q.y);
        ctx.rotate(f.ph + time * 0.5);
        ctx.fillRect(-r, -r * 0.6, r * 2, r * 1.2);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.ellipse(e.q.x, e.q.y, r, f.type === "tablete" ? r * 0.55 : r, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      return;
    }
    const item = e.item, def = defOf(item), r = rt.get(item.id);
    if (item.kind === "decor") {
      const w = decorWidth(item) * e.q.s, h = w * def.aspect;
      let img = def.imgEl;
      if (r && r.open && def.openImgEl) img = def.openImgEl;
      const sway = def.sway ? Math.sin(time * 1.6 + (r ? r.phase : 0)) * 0.05 : 0;
      drawSprite(ctx, img, e.q.x, e.q.y, w, h, { anchorBottom: true, rotate: sway, sx: item.flip ? -1 : 1 });
      if (opts.ui) hits.push({ id: item.id, x0: e.q.x - w / 2, x1: e.q.x + w / 2, y0: e.q.y - h, y1: e.q.y, d: e.d, cx: e.q.x, top: e.q.y - h });
    } else {
      const sz = fishSize(item);
      const w = sz.w * e.q.s, h = sz.h * e.q.s;
      const face = r ? r.face : 1;
      const sx = Math.abs(face) < 0.12 ? (face < 0 ? -0.12 : 0.12) : face;
      const wig = item.dead ? 1 : 1 + Math.sin(time * 9 + (r ? r.phase : 0)) * 0.025;
      const img = item.dead ? def.deadImgEl : def.imgEl;
      const glow = r && r.flash > 0 ? "#ff2a2a" : null;
      if (item.type === "neonka" && !item.dead && light.level < 0.45) glowing.push(e);
      drawSprite(ctx, img, e.q.x, e.q.y, w, h, { sx: sx * wig, sy: item.dead ? -1 : 1, tilt: r ? r.tilt : 0, glow: glow });
      if (opts.ui) {
        const hw = Math.max(w * Math.abs(sx), w * 0.35) / 2;
        hits.push({ id: item.id, x0: e.q.x - hw, x1: e.q.x + hw, y0: e.q.y - h / 2, y1: e.q.y + h / 2, d: e.d, cx: e.q.x, top: e.q.y - h / 2 });
      }
    }
  });

  if (above) drawSurface();

  // 6) pijesak uz prednje staklo
  faces.filter((f) => f.front && f.band === "sand").forEach((f) => fillFace(ctx, f, false));

  // 7) svjetlo i boja vode preko cijelog volumena vode
  const waterHull = convexHull(geo.levels.filter((y) => y <= geo.waterY + 0.01).flatMap((y) => ringPts(y)));
  ctx.save();
  pathPoly(ctx, waterHull);
  ctx.clip();
  // lagana boja vode (staklo + voda ispred ribe)
  ctx.fillStyle = rgbStr(waterColors().mid, 0.1);
  ctx.fillRect(0, 0, W, H);
  if (light.on) {
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = rgbStr(mixRgb(light.color, [255, 255, 255], 0.6));
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "source-over";
  }
  ctx.fillStyle = "rgba(4,8,30," + ((1 - light.level) * 0.72).toFixed(3) + ")";
  ctx.fillRect(0, 0, W, H);
  const murkA = ((100 - state.cleanliness) / 100) * 0.55;
  if (murkA > 0.005) {
    ctx.fillStyle = "rgba(96,112,40," + murkA.toFixed(3) + ")";
    ctx.fillRect(0, 0, W, H);
  }
  // zraci svjetla iz LED lampe
  if (light.on && light.level > 0.25) {
    ctx.globalCompositeOperation = "lighter";
    const hw = halfWidthAtY(geo, geo.waterY) * 0.9;
    for (let i = 0; i < 7; i++) {
      const x = -hw + (i + 0.5) * (2 * hw / 7) + Math.sin(time * 0.4 + i) * 3;
      const t1 = project(x - 2, geo.waterY, 0), t2 = project(x + 2, geo.waterY, 0);
      const b1 = project(x - 7 + Math.sin(time * 0.3 + i * 2) * 4, geo.sandY, 0), b2 = project(x + 7 + Math.sin(time * 0.3 + i * 2) * 4, geo.sandY, 0);
      const g = ctx.createLinearGradient(0, t1.y, 0, b1.y);
      g.addColorStop(0, rgbStr(light.color, 0.13 * light.level));
      g.addColorStop(1, rgbStr(light.color, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(t1.x, t1.y); ctx.lineTo(t2.x, t2.y); ctx.lineTo(b2.x, b2.y); ctx.lineTo(b1.x, b1.y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  }
  // neonke svijetle u mraku
  glowing.forEach((e) => {
    const sz = fishSize(e.item), r = rt.get(e.item.id);
    drawSprite(ctx, FISH.neonka.imgEl, e.q.x, e.q.y, sz.w * e.q.s, sz.h * e.q.s, { sx: r.face, tilt: r.tilt, glow: "#20e4ff", glowBlur: 16 });
  });
  ctx.restore();

  // 8) prednje staklo: odsjaj, ivice, okvir
  const tankHull = convexHull(geo.levels.flatMap((y) => ringPts(y)));
  ctx.save();
  pathPoly(ctx, tankHull);
  ctx.clip();
  const xs = tankHull.map((p) => p.x), ys = tankHull.map((p) => p.y);
  const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
  const gl = ctx.createLinearGradient(minx, miny, maxx, maxy);
  gl.addColorStop(0, "rgba(255,255,255,0.10)");
  gl.addColorStop(0.18, "rgba(255,255,255,0.02)");
  gl.addColorStop(0.22, "rgba(255,255,255,0.12)");
  gl.addColorStop(0.27, "rgba(255,255,255,0.0)");
  gl.addColorStop(1, "rgba(255,255,255,0.05)");
  ctx.fillStyle = gl;
  ctx.fillRect(minx, miny, maxx - minx, maxy - miny);
  ctx.restore();

  // vertikalne ivice (pravougaoni, kocka, sestougaoni, panoramski)
  if (geo.type !== "sphere" && geo.type !== "cyl") {
    const o = geo.outline(0);
    o.forEach((v, i) => {
      // ivica se crta samo u "uglu" (gdje obris naglo mijenja smjer)
      const pv = o[(i - 1 + o.length) % o.length], nx = o[(i + 1) % o.length];
      const a1 = Math.atan2(v[1] - pv[1], v[0] - pv[0]), a2 = Math.atan2(nx[1] - v[1], nx[0] - v[0]);
      let turn = Math.abs(a2 - a1);
      if (turn > Math.PI) turn = 2 * Math.PI - turn;
      if (turn < 0.35) return;
      const a = project(v[0], 0, v[1]), b = project(v[0], geo.topY, v[1]);
      const prev = faces.find((f) => f.level === 0 && f.j === i), next = faces.find((f) => f.level === 0 && f.j === (i - 1 + o.length) % o.length);
      const frontEdge = (prev && prev.front) || (next && next.front);
      ctx.strokeStyle = frontEdge ? "rgba(225,242,255,0.6)" : "rgba(225,242,255,0.22)";
      ctx.lineWidth = frontEdge ? 1.6 : 1;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    });
  }
  ctx.strokeStyle = "rgba(225,242,255,0.5)";
  ctx.lineWidth = 1.4;
  pathPoly(ctx, tankHull);
  ctx.stroke();
  // gornji rub
  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.lineWidth = 1.6;
  pathPoly(ctx, ringPts(geo.topY));
  ctx.stroke();
  // donji crni okvir (samo prednji dio)
  ctx.strokeStyle = "#1a1f26";
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  faces.filter((f) => f.level === 0 && f.front).forEach((f) => {
    const a = project(f.p[0][0], 0, f.p[0][2]), b = project(f.p[1][0], 0, f.p[1][2]);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  });
  ctx.lineCap = "butt";

  // 9) LED lampa
  drawLamp(ctx, light);

  // 10) imena, ikonice, odabir, efekti
  if (state.names) {
    list.forEach((e) => {
      if (!e.item || e.item.kind !== "fish") return;
      const sz = fishSize(e.item);
      drawTag(ctx, e.item.name, e.q.x, e.q.y - (sz.h * e.q.s) / 2 - 14, e.item.dead);
    });
  }
  if (opts.ui) {
    list.forEach((e) => {
      if (!e.item || e.item.kind !== "fish" || e.item.dead) return;
      const r = rt.get(e.item.id);
      if (!r || !r.icon) return;
      const sz = fishSize(e.item);
      const ix = e.q.x + (sz.w * e.q.s) / 2, iy = e.q.y - (sz.h * e.q.s) / 2 - 4 + Math.sin(time * 5) * 2;
      const colors = { zap: "#e74c3c", alert: "#e67e22", heart: "#c0392b", food: "#d35400" };
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ix, iy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = colors[r.icon] || "#1f2d3d";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      crtajIkonu(ctx, r.icon, ix, iy, 13, colors[r.icon] || "#1f2d3d", 2.6);
    });
    effects.forEach((fx) => {
      const q = project(fx.x, fx.y, fx.z);
      const t = (performance.now() - fx.t0) / 900;
      ctx.globalAlpha = Math.max(0, 1 - t);
      crtajIkonu(ctx, fx.icon, q.x, q.y - t * 30, 16 + t * 10, fx.color, 2.6);
      ctx.globalAlpha = 1;
    });
    const sel = selectedId && hits.find((h) => h.id === selectedId);
    if (sel) {
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sel.x0 - 5, sel.y0 - 5, sel.x1 - sel.x0 + 10, sel.y1 - sel.y0 + 10);
      ctx.restore();
      // dugme X za brisanje
      const bx = sel.x1 + 5, by = sel.y0 - 5;
      ctx.fillStyle = "#e74c3c";
      ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(bx - 4, by - 4); ctx.lineTo(bx + 4, by + 4); ctx.moveTo(bx + 4, by - 4); ctx.lineTo(bx - 4, by + 4); ctx.stroke();
      hits.deleteBtn = { x: bx, y: by, id: sel.id };
    }
    if (light.phase) {
      ctx.font = "bold 13px Segoe UI, Arial, sans-serif";
      const tw = ctx.measureText(light.phase).width + 36;
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(W - tw - 12, H - 34, tw, 22);
      crtajIkonu(ctx, light.phase === "Noć" ? "moon" : "sun", W - tw - 1, H - 23, 13, "#ffd66b", 2.4);
      ctx.fillStyle = "#fff";
      ctx.fillText(light.phase, W - tw + 12, H - 18);
    }
  }
  return hits;
}

function drawTag(ctx, text, x, y, dead) {
  ctx.font = "bold 11px Segoe UI, Arial, sans-serif";
  const tw = ctx.measureText(text).width + 14 + (dead ? 14 : 0);
  ctx.fillStyle = dead ? "rgba(80,0,0,0.6)" : "rgba(0,0,0,0.45)";
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x - tw / 2, y - 8, tw, 16, 8);
  else ctx.rect(x - tw / 2, y - 8, tw, 16);
  ctx.fill();
  if (dead) crtajIkonu(ctx, "skull", x - tw / 2 + 12, y, 11, "#ffffff", 2.4);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + (dead ? 7 : 0), y + 0.5);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}
