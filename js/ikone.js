// ======================================================================
//  IKONE – vlastiti set SVG ikonica (linijski stil, 24 x 24)
//  Koriste ih stranica IPI Akademije i sve stranice Student Fun Zone.
//
//  Upotreba:
//   - u HTML-u:        <i data-i="mail"></i>   (zamijeni se SVG-om pri učitavanju)
//   - u JavaScriptu:   element.innerHTML = ikona("mail") + " Pošalji";
//   - na <canvas>-u:   crtajIkonu(ctx, "heart", x, y, velicina, boja);
//  Svaka ikona je jedna SVG putanja (atribut d), pa se ista putanja
//  koristi i u HTML-u i za crtanje na canvas (Path2D).
// ======================================================================

(function () {
  // krug kao dio putanje
  function C(x, y, r) {
    return "M" + (x - r) + " " + y + "a" + r + " " + r + " 0 1 0 " + 2 * r + " 0a" + r + " " + r + " 0 1 0 " + -2 * r + " 0";
  }

  const IKONE = {
    // ---- kontakt i navigacija ----
    "map-pin": "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" + C(12, 9.5, 2.5),
    phone: "M5 3h3l2 5-2.5 1.5a11 11 0 0 0 7 7L16 14l5 2v3a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z",
    mail: "M3 6h18v12H3zM3 7l9 6 9-6",
    send: "M21 3L10 14M21 3l-7 18-4-7-7-4z",
    "chevron-left": "M15 5l-7 7 7 7",
    "chevron-right": "M9 5l7 7-7 7",
    "chevron-down": "M5 9l7 7 7-7",
    "chevrons-up": "M7 11l5-5 5 5M7 18l5-5 5 5",
    "chevrons-down": "M7 6l5 5 5-5M7 13l5 5 5-5",
    "arrow-right": "M5 12h14M13 6l6 6-6 6",
    "arrow-up": "M12 19V5M6 11l6-6 6 6",
    "arrow-down": "M12 5v14M6 13l6 6 6-6",
    "arrows-h": "M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4",
    refresh: "M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7",
    maximize: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
    search: C(11, 11, 6.5) + "M16 16l5 5",
    info: C(12, 12, 9) + "M12 11v6M12 7.5h.01",
    help: C(12, 12, 9) + "M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01",
    x: "M6 6l12 12M18 6L6 18",
    check: "M5 12l5 5 9-10",
    plus: "M12 5v14M5 12h14",
    minus: "M5 12h14",
    crosshair: C(12, 12, 8) + "M12 2v5M12 17v5M2 12h5M17 12h5",
    "rotate-ccw": "M4 4v6h6M4.5 10A8 8 0 1 1 6 17",
    "rotate-cw": "M20 4v6h-6M19.5 10A8 8 0 1 0 18 17",

    // ---- akademija ----
    target: C(12, 12, 9) + C(12, 12, 5) + C(12, 12, 1),
    compass: C(12, 12, 9) + "M15.5 8.5l-2 5-5 2 2-5z",
    star: "M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 3 1.1-6.2L3 9.7l6.2-.9z",
    award: C(12, 9, 6) + "M8.5 14L7 22l5-3 5 3-1.5-8",
    monitor: "M3 4h18v12H3zM8 20h8M12 16v4",
    megaphone: "M3 10v4h3l8 5V5l-8 5H3zM17 9a4 4 0 0 1 0 6M7 14l1 6h3l-1-5",
    chart: "M4 20V10M10 20V4M16 20v-8M3 20h18",
    cpu: "M7 7h10v10H7zM10 10h4v4h-4zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4",
    edit: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4",
    cap: "M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6",
    briefcase: "M3 7h18v13H3zM9 7V4h6v3M3 13h18",
    gear: C(12, 12, 3.5) + "M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1",
    trending: "M3 17l6-6 4 4 8-8M15 7h6v6",
    landmark: "M3 21h18M5 21V10M9 21V10M15 21V10M19 21V10M2 10h20L12 3z",
    globe: C(12, 12, 9) + "M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
    file: "M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6",
    book: "M5 4h11a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h11",
    "book-open": "M2 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H2zM22 5h-7a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h8z",
    calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
    clock: C(12, 12, 9) + "M12 7v5l3 2",
    shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",

    // ---- Fun Zone ----
    gamepad: "M7 8h10a4 4 0 0 1 4 4v2a3 3 0 0 1-5.5 1.6L14 14h-4l-1.5 1.6A3 3 0 0 1 3 14v-2a4 4 0 0 1 4-4zM7 11v3M5.5 12.5h3M15.5 12h.01M18 13.5h.01",
    grid: "M4 4h16v16H4zM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16",
    bulb: "M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z",
    pen: "M4 20l1-4L16 5l3 3L8 19zM14 7l3 3",
    pin: "M9 3h6M10 3v6l-3 4h10l-3-4V3M12 13v8",
    columns: "M4 4h16v16H4zM9.3 4v16M14.6 4v16M6 7h1.5M11 7h1.5M16.5 7H18",
    fish: "M7 12c2-3.5 5-5.5 8.5-5.5S20.5 8.5 22 12c-1.5 3.5-3 5.5-6.5 5.5S9 15.5 7 12zM7 12L2.5 8v8zM17.5 11h.01",
    dice: "M4 4h16v16H4zM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01",
    play: "M7 4l13 8-13 8z",
    pause: "M7 4h3v16H7zM14 4h3v16h-3z",
    trophy: "M8 4h8v5a4 4 0 0 1-8 0zM8 6H4a3 3 0 0 0 4 4M16 6h4a3 3 0 0 1-4 4M12 13v4M8 21h8M9 17h6v4H9z",
    timer: C(12, 13, 8) + "M12 9v4l2 2M9 2h6M12 2v3",
    repeat: "M4 11V9a3 3 0 0 1 3-3h13M17 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H4M7 21l-3-3 3-3",
    list: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
    trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6",
    save: "M5 3h11l3 3v15H5zM8 3v6h8V3M8 21v-7h8v7",
    image: "M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6" + C(16, 9, 1.5),
    camera: "M3 7h4l2-3h6l2 3h4v13H3z" + C(12, 13, 3.5),
    video: "M3 6h12v12H3zM15 10l6-3v10l-6-3",
    tag: "M3 3h8l10 10-8 8L3 11zM7.5 7.5h.01",
    swords: "M4 4l11 11M4 4v4M4 4h4M20 4L9 15M20 4v4M20 4h-4M13 17l4 4M11 17l-4 4M17 13l4 4M7 13l-4 4",
    droplet: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z",
    wind: "M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h7",
    food: "M7 3v8M5 3v4a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2 0-3 3-3 7h3",
    heart: "M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z",
    skull: "M12 3a8 8 0 0 0-8 8c0 3 1.5 4.5 3 5.5V20h10v-3.5c1.5-1 3-2.5 3-5.5a8 8 0 0 0-8-8zM10 20v-2M14 20v-2" + C(9, 11, 1.5) + C(15, 11, 1.5),
    smile: C(12, 12, 9) + "M8 14c2 2.5 6 2.5 8 0M9 9.5h.01M15 9.5h.01",
    meh: C(12, 12, 9) + "M8.5 15h7M9 9.5h.01M15 9.5h.01",
    frown: C(12, 12, 9) + "M8 16c2-2.5 6-2.5 8 0M9 9.5h.01M15 9.5h.01",
    alert: "M12 3l10 18H2zM12 10v5M12 18h.01",
    moon: "M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z",
    sun: C(12, 12, 4) + "M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
    sparkle: "M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z",
    leaf: "M5 19C5 10 10 5 20 4c-1 10-6 15-15 15zM5 19l8-8",
    layers: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5",
    basket: "M3 10h18l-2 10H5zM8 10l3-6M16 10l-3-6M9 14v3M15 14v3",
    net: C(10, 9, 6) + "M14.5 13.5L21 20M6 6l8 6M6 12l8-6M10 3v12",
    cart: "M3 4h2l2.5 11h11l2-8H6.5" + C(9, 19, 1.5) + C(17, 19, 1.5),
    zap: "M13 2L4 14h7l-1 8 9-12h-7z",
    pill: "M5 13l8-8a4.2 4.2 0 0 1 6 6l-8 8a4.2 4.2 0 0 1-6-6zM9 9l6 6",
    cube: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"
  };

  // SVG kao tekst (za innerHTML)
  function ikona(ime, klasa) {
    const d = IKONE[ime] || IKONE.help;
    return '<svg class="ico' + (klasa ? " " + klasa : "") + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
  }

  // Zamijeni sve <i data-i="ime"></i> unutar elementa sa SVG ikonom
  function ubaciIkone(root) {
    (root || document).querySelectorAll("i[data-i]").forEach(function (el) {
      el.outerHTML = ikona(el.getAttribute("data-i"), el.className);
    });
  }

  // Crtanje ikone na canvas (x, y = sredina ikone)
  const cache = {};
  function crtajIkonu(ctx, ime, x, y, velicina, boja, debljina) {
    if (!cache[ime]) cache[ime] = new Path2D(IKONE[ime] || IKONE.help);
    const s = velicina / 24;
    ctx.save();
    ctx.translate(x - velicina / 2, y - velicina / 2);
    ctx.scale(s, s);
    ctx.lineWidth = (debljina || 2.2);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = boja || "#1f2d3d";
    ctx.stroke(cache[ime]);
    ctx.restore();
  }

  window.IKONE = IKONE;
  window.ikona = ikona;
  window.ubaciIkone = ubaciIkone;
  window.crtajIkonu = crtajIkonu;

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { ubaciIkone(); });
  else ubaciIkone();
})();
