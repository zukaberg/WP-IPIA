// ======================================================================
//  GRAFIKE AKVARIJUMA – vlastiti SVG crteži riba, biljaka i dekoracija
//  Svi crteži su nacrtani rukom u SVG-u (bez vanjskih slika), pa rade
//  i offline i bez problema se izvoze u PNG/PDF.
//  Sve ribe su nacrtane okrenute udesno (glava desno).
// ======================================================================

// Pretvori SVG tekst u data URL koji se moze staviti u <img src="...">
function svgUrl(svg) {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

// width i height su obavezni da bi se SVG mogao iscrtati na <canvas> (izvoz u PNG/PDF)
function svg(viewBox, inner) {
  const vb = viewBox.split(" ");
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + viewBox + '" width="' + vb[2] + '" height="' + vb[3] + '">' + inner + "</svg>";
}

// Oko ribe (bjeonjaca, zjenica, odsjaj)
function eye(x, y, r) {
  return '<g data-eye="' + x + "," + y + "," + r + '">' + '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff"/>' +
         '<circle cx="' + (x + r * 0.2) + '" cy="' + y + '" r="' + r * 0.6 + '" fill="#111"/>' +
         '<circle cx="' + (x + r * 0.45) + '" cy="' + (y - r * 0.35) + '" r="' + r * 0.22 + '" fill="#fff"/></g>';
}

// Uginula riba: oci postaju X, a boje blijede
function deadSvg(s) {
  s = s.replace(/<g data-eye="([^"]+)">[\s\S]*?<\/g>/g, (m, p) => {
    let [x, y, r] = p.split(",").map(Number);
    r = r * 1.25;                       // malo vece oko da se X dobro vidi
    const d = r * 0.7;
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff"/>' +
      '<path d="M' + (x - d) + " " + (y - d) + " L" + (x + d) + " " + (y + d) + " M" + (x + d) + " " + (y - d) + " L" + (x - d) + " " + (y + d) +
      '" stroke="#111" stroke-width="' + r * 0.45 + '" stroke-linecap="round"/>';
  });
  const open = s.indexOf(">") + 1;
  return s.slice(0, open) +
    '<defs><filter id="dead"><feColorMatrix type="saturate" values="0.3"/></filter></defs><g filter="url(#dead)">' +
    s.slice(open, s.lastIndexOf("</svg>")) + "</g></svg>";
}

// ======================= RIBE =======================

const SVG_KLAUN = svg("0 0 120 80",
  '<defs><clipPath id="b"><ellipse cx="62" cy="40" rx="45" ry="22"/></clipPath></defs>' +
  '<path d="M22 40 L3 20 Q9 40 3 60 Z" fill="#ff7a1a" stroke="#111" stroke-width="2.5" stroke-linejoin="round"/>' +
  '<path d="M42 22 Q58 2 82 20 Z" fill="#ff7a1a" stroke="#111" stroke-width="2.5"/>' +
  '<path d="M50 58 Q60 76 74 60 Z" fill="#ff7a1a" stroke="#111" stroke-width="2.5"/>' +
  '<ellipse cx="62" cy="40" rx="45" ry="22" fill="#ff7a1a"/>' +
  '<g clip-path="url(#b)" stroke="#111" stroke-width="2.5">' +
  '<path d="M84 14 Q76 40 84 66 L95 66 Q87 40 95 14 Z" fill="#fff"/>' +
  '<path d="M55 14 Q63 40 55 66 L66 66 Q74 40 66 14 Z" fill="#fff"/>' +
  '<path d="M26 14 Q32 40 26 66 L34 66 Q40 40 34 14 Z" fill="#fff"/></g>' +
  '<ellipse cx="62" cy="40" rx="45" ry="22" fill="none" stroke="#111" stroke-width="2.5"/>' +
  '<ellipse cx="76" cy="48" rx="9" ry="5" fill="#ff9a4a" stroke="#111" stroke-width="2" transform="rotate(25 76 48)"/>' +
  eye(97, 34, 5.5) +
  '<path d="M104 45 Q100 47 103 49" stroke="#111" stroke-width="1.8" fill="none"/>'
);

const SVG_KIRURG = svg("0 0 120 80",
  '<path d="M22 40 L4 20 L11 40 L4 60 Z" fill="#ffd21f" stroke="#1a2a66" stroke-width="2"/>' +
  '<path d="M30 26 Q62 6 98 24 L92 28 Q62 14 34 30 Z" fill="#1f5fd6" stroke="#111" stroke-width="2"/>' +
  '<path d="M34 54 Q62 74 92 56 L86 52 Q62 64 38 50 Z" fill="#1f5fd6" stroke="#111" stroke-width="2"/>' +
  '<ellipse cx="62" cy="40" rx="44" ry="24" fill="#1f5fd6"/>' +
  '<path d="M94 30 Q72 22 52 30 Q36 36 28 48 Q40 40 52 42 Q62 54 76 46 Q66 41 62 36 Q76 33 94 37 Z" fill="#0d0d1a"/>' +
  '<path d="M26 34 Q20 40 26 46" stroke="#ffd21f" stroke-width="3" fill="none"/>' +
  '<ellipse cx="80" cy="50" rx="10" ry="5" fill="#ffd21f" opacity=".9" transform="rotate(20 80 50)"/>' +
  eye(96, 36, 5.5) +
  '<path d="M106 44 Q103 46 106 48" stroke="#0d0d1a" stroke-width="1.8" fill="none"/>'
);

const SVG_ZLATNA = svg("0 0 120 80",
  '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb11f"/><stop offset="1" stop-color="#ff6a00"/></linearGradient></defs>' +
  '<path d="M42 40 Q24 14 4 10 Q16 28 14 40 Q16 52 4 70 Q24 66 42 40 Z" fill="#ff8c1a" opacity=".85"/>' +
  '<path d="M42 40 Q26 24 12 22 Q22 34 20 40 Q22 46 12 58 Q26 56 42 40 Z" fill="#ffc04d" opacity=".8"/>' +
  '<path d="M58 22 Q66 4 86 18 Z" fill="#ff9a1a" opacity=".9"/>' +
  '<ellipse cx="72" cy="42" rx="34" ry="22" fill="url(#g)"/>' +
  '<path d="M60 30 q4 4 0 8 M68 28 q4 4 0 8 M64 40 q4 4 0 8 M72 40 q4 4 0 8 M56 44 q4 4 0 8" stroke="#ffd27a" stroke-width="1.6" fill="none"/>' +
  '<path d="M64 60 Q70 76 80 62 Z" fill="#ff9a1a" opacity=".9"/>' +
  '<ellipse cx="84" cy="52" rx="8" ry="4" fill="#ffd27a" opacity=".8" transform="rotate(30 84 52)"/>' +
  eye(94, 36, 6.5) +
  '<circle cx="105" cy="46" r="2.2" fill="#c44a00"/>'
);

const SVG_NEONKA = svg("0 0 120 60",
  '<defs><clipPath id="b"><ellipse cx="62" cy="30" rx="46" ry="13"/></clipPath></defs>' +
  '<path d="M20 30 L4 18 L10 30 L4 42 Z" fill="#cfe7f2" opacity=".75"/>' +
  '<path d="M50 18 L58 8 L64 18 Z" fill="#cfe7f2" opacity=".7"/>' +
  '<ellipse cx="62" cy="30" rx="46" ry="13" fill="#d8e3ea"/>' +
  '<g clip-path="url(#b)"><rect x="10" y="31" width="60" height="14" fill="#e8342a"/>' +
  '<path d="M18 27 Q60 22 104 28 L104 33 Q60 28 18 33 Z" fill="#20e4ff"/></g>' +
  '<path d="M18 27 Q60 22 104 28" stroke="#9ff6ff" stroke-width="1" fill="none"/>' +
  eye(98, 27, 4.5)
);

const SVG_SKALARA = svg("0 0 120 110",
  '<defs><clipPath id="b"><path d="M104 55 Q84 24 54 32 Q32 40 26 55 Q32 70 54 78 Q84 86 104 55 Z"/></clipPath>' +
  '<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f6f8"/><stop offset="1" stop-color="#c9d2da"/></linearGradient></defs>' +
  '<path d="M74 34 Q52 -2 36 4 Q50 20 54 36 Z" fill="#e9eef2" stroke="#9aa6b0" stroke-width="1.5"/>' +
  '<path d="M74 76 Q52 112 36 106 Q50 90 54 74 Z" fill="#e9eef2" stroke="#9aa6b0" stroke-width="1.5"/>' +
  '<path d="M28 55 L8 38 Q14 55 8 72 Z" fill="#e9eef2" stroke="#9aa6b0" stroke-width="1.5"/>' +
  '<path d="M104 55 Q84 24 54 32 Q32 40 26 55 Q32 70 54 78 Q84 86 104 55 Z" fill="url(#g)"/>' +
  '<g clip-path="url(#b)" fill="#1d1d24" opacity=".85">' +
  '<rect x="44" y="20" width="6" height="70"/><rect x="66" y="20" width="7" height="70"/><rect x="86" y="20" width="5" height="70"/></g>' +
  '<path d="M80 70 L72 104" stroke="#9aa6b0" stroke-width="1.5"/><path d="M84 70 L80 102" stroke="#9aa6b0" stroke-width="1.5"/>' +
  eye(94, 50, 5) +
  '<path d="M104 55 l-4 2" stroke="#555" stroke-width="1.5"/>'
);

const SVG_GUPI = svg("0 0 120 70",
  '<defs><linearGradient id="t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7b2ff7"/><stop offset=".5" stop-color="#f72fa4"/><stop offset="1" stop-color="#ff9f1c"/></linearGradient></defs>' +
  '<path d="M52 35 Q28 2 4 10 Q-2 35 4 60 Q28 68 52 35 Z" fill="url(#t)" opacity=".92"/>' +
  '<circle cx="18" cy="24" r="3" fill="#111" opacity=".5"/><circle cx="26" cy="44" r="3.5" fill="#111" opacity=".5"/><circle cx="14" cy="50" r="2.5" fill="#fff" opacity=".6"/>' +
  '<path d="M62 25 Q70 12 82 24 Z" fill="#f72fa4" opacity=".8"/>' +
  '<ellipse cx="76" cy="36" rx="30" ry="12" fill="#9fb8a6"/>' +
  '<ellipse cx="70" cy="40" rx="16" ry="5" fill="#ffb24d" opacity=".6"/>' +
  eye(96, 33, 4.5)
);

const SVG_BORAC = svg("0 0 120 90",
  '<defs><linearGradient id="f" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3b4fd8"/><stop offset="1" stop-color="#c0102c"/></linearGradient></defs>' +
  '<path d="M46 45 Q18 8 2 18 Q12 32 6 45 Q12 60 2 76 Q18 84 46 45 Z" fill="url(#f)" opacity=".9"/>' +
  '<path d="M50 34 Q52 6 88 30 Z" fill="url(#f)" opacity=".85"/>' +
  '<path d="M48 54 Q46 88 86 56 Z" fill="url(#f)" opacity=".85"/>' +
  '<path d="M10 30 Q24 40 10 60 M18 26 Q30 42 18 64" stroke="#ff8aa0" stroke-width="1.2" fill="none" opacity=".6"/>' +
  '<ellipse cx="74" cy="45" rx="30" ry="13" fill="#d8203a"/>' +
  '<ellipse cx="80" cy="52" rx="10" ry="4" fill="#ff5a70" opacity=".8" transform="rotate(25 80 52)"/>' +
  eye(94, 41, 4.8)
);

const SVG_SJEKIRICA = svg("0 0 120 80",
  '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fa3b3"/><stop offset=".4" stop-color="#e6eef4"/><stop offset="1" stop-color="#b9c6d0"/></linearGradient></defs>' +
  '<path d="M26 30 L8 20 L14 32 L8 42 Z" fill="#cfdbe4" opacity=".8"/>' +
  '<path d="M40 22 L48 14 L54 23 Z" fill="#cfdbe4"/>' +
  '<path d="M104 26 L36 22 Q24 24 22 30 Q40 76 72 66 Q94 56 104 34 Z" fill="url(#g)" stroke="#8fa3b3" stroke-width="1.2"/>' +
  '<path d="M30 30 Q66 30 100 30" stroke="#33434f" stroke-width="2" fill="none"/>' +
  '<path d="M74 38 Q60 30 50 22" stroke="#cfdbe4" stroke-width="5" stroke-linecap="round" opacity=".9"/>' +
  eye(94, 30, 5.5)
);

const SVG_SOM = svg("0 0 120 70",
  '<path d="M24 40 L6 26 L12 40 L6 54 Z" fill="#cdb07a" stroke="#8b7040" stroke-width="1.5"/>' +
  '<path d="M56 30 L62 6 L76 30 Z" fill="#cdb07a" stroke="#8b7040" stroke-width="1.5"/>' +
  '<path d="M106 46 Q98 26 66 26 Q38 28 20 40 Q36 54 66 54 Q98 54 106 46 Z" fill="#dcc79c"/>' +
  '<path d="M24 40 Q60 44 104 46" stroke="#8b7040" stroke-width="1.2" fill="none"/>' +
  '<g fill="#5b4a2e"><circle cx="46" cy="36" r="2.4"/><circle cx="58" cy="32" r="2"/><circle cx="70" cy="36" r="2.6"/><circle cx="54" cy="44" r="2"/><circle cx="82" cy="34" r="2"/><circle cx="38" cy="44" r="1.8"/><circle cx="74" cy="46" r="1.8"/></g>' +
  '<path d="M72 50 Q66 62 58 58 Z" fill="#cdb07a"/>' +
  '<path d="M104 49 Q112 56 116 54 M102 51 Q106 60 110 62" stroke="#6b5530" stroke-width="1.4" fill="none"/>' +
  eye(94, 36, 4)
);

const SVG_ANCISTRUS = svg("0 0 120 70",
  '<path d="M22 42 L4 28 L10 42 L4 56 Z" fill="#3e3024"/>' +
  '<path d="M40 30 Q56 2 84 28 Z" fill="#4a3a2a" stroke="#2a2018" stroke-width="1.5"/>' +
  '<path d="M108 48 Q104 28 72 28 Q40 30 18 42 Q38 56 72 56 Q100 56 108 48 Z" fill="#4a3a2a"/>' +
  '<path d="M82 54 Q74 68 60 60 Z" fill="#3e3024"/>' +
  '<g fill="#f2d24b"><circle cx="40" cy="40" r="1.8"/><circle cx="50" cy="36" r="1.8"/><circle cx="60" cy="40" r="1.8"/><circle cx="70" cy="35" r="1.8"/><circle cx="80" cy="40" r="1.8"/><circle cx="90" cy="38" r="1.8"/><circle cx="48" cy="46" r="1.6"/><circle cx="66" cy="48" r="1.6"/><circle cx="84" cy="48" r="1.6"/><circle cx="58" cy="20" r="1.5"/><circle cx="68" cy="22" r="1.5"/></g>' +
  '<ellipse cx="106" cy="52" rx="5" ry="4" fill="#6b5540"/>' +
  '<path d="M104 40 l6 -5 M106 43 l7 -3 M102 38 l4 -6" stroke="#6b5540" stroke-width="1.6"/>' +
  eye(94, 38, 3.6)
);

// ======================= BILJKE I DEKORACIJE =======================

const SVG_TRAVA = svg("0 0 100 140",
  '<path d="M50 140 Q44 90 26 40 Q40 86 44 140 Z" fill="#2fa84f"/>' +
  '<path d="M50 140 Q56 80 74 22 Q62 84 58 140 Z" fill="#3cc463"/>' +
  '<path d="M46 140 Q34 104 10 78 Q30 108 38 140 Z" fill="#23893f"/>' +
  '<path d="M56 140 Q70 108 92 86 Q74 112 64 140 Z" fill="#23893f"/>' +
  '<path d="M52 140 Q50 70 54 4 Q56 70 60 140 Z" fill="#46d16f"/>' +
  '<path d="M44 140 Q38 110 22 98 Q34 116 38 140 Z" fill="#5ee07f"/>'
);

const SVG_KELP = svg("0 0 80 220",
  '<path d="M40 220 Q24 170 42 130 Q58 90 38 50 Q28 26 40 2" stroke="#6b7a1e" stroke-width="5" fill="none" stroke-linecap="round"/>' +
  '<path d="M44 220 Q60 180 50 150" stroke="#5c6a18" stroke-width="4" fill="none" stroke-linecap="round"/>' +
  '<g fill="#8aa12a" opacity=".95">' +
  '<path d="M42 190 Q12 178 6 158 Q26 166 42 182 Z"/><path d="M44 150 Q74 140 78 118 Q58 128 44 142 Z"/>' +
  '<path d="M40 110 Q10 98 4 76 Q24 86 40 102 Z"/><path d="M38 70 Q66 60 72 38 Q52 48 38 62 Z"/>' +
  '<path d="M40 34 Q16 26 12 8 Q28 16 40 28 Z"/><path d="M50 168 Q74 166 78 150 Q62 154 50 162 Z"/></g>' +
  '<g fill="#c9b13a"><circle cx="42" cy="186" r="3"/><circle cx="44" cy="146" r="3"/><circle cx="40" cy="106" r="3"/><circle cx="38" cy="66" r="3"/></g>'
);

const SVG_ANUBIAS = svg("0 0 120 110",
  '<path d="M60 110 Q58 80 30 50 M60 110 Q62 76 92 46 M60 110 Q60 70 62 28 M60 110 Q50 92 20 86 M60 110 Q72 92 104 84" stroke="#1e5e2e" stroke-width="3" fill="none"/>' +
  '<g fill="#1f7a3a" stroke="#14532a" stroke-width="1.5">' +
  '<ellipse cx="28" cy="44" rx="18" ry="10" transform="rotate(-35 28 44)"/>' +
  '<ellipse cx="94" cy="40" rx="18" ry="10" transform="rotate(35 94 40)"/>' +
  '<ellipse cx="62" cy="20" rx="11" ry="19"/>' +
  '<ellipse cx="16" cy="84" rx="16" ry="8" transform="rotate(-10 16 84)"/>' +
  '<ellipse cx="106" cy="80" rx="16" ry="8" transform="rotate(10 106 80)"/></g>' +
  '<g stroke="#3fae5e" stroke-width="1.2"><path d="M14 54 L42 34"/><path d="M80 30 L108 50"/><path d="M62 4 L62 36"/></g>'
);

const SVG_KORAL = svg("0 0 120 110",
  '<g stroke="#ff6f91" stroke-width="9" stroke-linecap="round" fill="none">' +
  '<path d="M60 108 L60 60 L40 34 L32 10"/><path d="M60 60 L82 30 L90 8"/>' +
  '<path d="M40 34 L18 26"/><path d="M82 30 L104 22"/><path d="M60 80 L30 66 L14 50"/><path d="M60 76 L92 62 L108 46"/></g>' +
  '<g stroke="#ffb3c6" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7">' +
  '<path d="M58 100 L58 62 L40 38"/><path d="M62 58 L80 34"/></g>' +
  '<g fill="#ffd1dc"><circle cx="32" cy="10" r="3"/><circle cx="90" cy="8" r="3"/><circle cx="18" cy="26" r="3"/><circle cx="104" cy="22" r="3"/><circle cx="14" cy="50" r="3"/><circle cx="108" cy="46" r="3"/></g>'
);

const SVG_KAMENJE = svg("0 0 140 60",
  '<ellipse cx="40" cy="40" rx="36" ry="20" fill="#7d858c"/><ellipse cx="32" cy="32" rx="16" ry="7" fill="#a3abb2" opacity=".7"/>' +
  '<ellipse cx="96" cy="44" rx="30" ry="15" fill="#5f666d"/><ellipse cx="90" cy="38" rx="12" ry="5" fill="#8a9299" opacity=".7"/>' +
  '<ellipse cx="70" cy="50" rx="18" ry="9" fill="#9aa1a8"/><ellipse cx="124" cy="52" rx="12" ry="7" fill="#b3a68f"/>' +
  '<ellipse cx="12" cy="54" rx="9" ry="5" fill="#c2b7a2"/>'
);

const SVG_SKOLJKA = svg("0 0 80 64",
  '<path d="M40 60 L6 30 Q8 8 40 4 Q72 8 74 30 Z" fill="#ffe0c2" stroke="#d99a6c" stroke-width="2" stroke-linejoin="round"/>' +
  '<g stroke="#e8b48c" stroke-width="2" fill="none"><path d="M40 60 L16 14"/><path d="M40 60 L28 8"/><path d="M40 60 L40 5"/><path d="M40 60 L52 8"/><path d="M40 60 L64 14"/></g>' +
  '<path d="M30 60 L40 50 L50 60 Z" fill="#f4c49c" stroke="#d99a6c" stroke-width="2"/>'
);

const SVG_ZVIJEZDA = svg("0 0 80 80",
  '<path d="M40 4 L49 30 L76 30 L54 46 L62 74 L40 58 L18 74 L26 46 L4 30 L31 30 Z" fill="#ff8a3d" stroke="#d9601a" stroke-width="3" stroke-linejoin="round"/>' +
  '<g fill="#ffd0a8"><circle cx="40" cy="20" r="2.4"/><circle cx="40" cy="40" r="3"/><circle cx="58" cy="36" r="2.2"/><circle cx="22" cy="36" r="2.2"/><circle cx="52" cy="58" r="2.2"/><circle cx="28" cy="58" r="2.2"/></g>'
);

const SVG_DVORAC = svg("0 0 140 160",
  '<g fill="#b9a7d6" stroke="#6d5a8f" stroke-width="2">' +
  '<path d="M10 160 V60 H14 V50 H22 V60 H28 V50 H36 V60 H40 V160 Z"/>' +
  '<path d="M100 160 V60 H104 V50 H112 V60 H118 V50 H126 V60 H130 V160 Z"/>' +
  '<path d="M40 160 V40 H46 V28 H56 V40 H64 V28 H76 V40 H84 V28 H94 V40 H100 V160 Z"/></g>' +
  '<path d="M58 160 V124 Q70 108 82 124 V160 Z" fill="#3d2f57"/>' +
  '<g fill="#3d2f57"><path d="M20 92 Q25 84 30 92 V104 H20 Z"/><path d="M110 92 Q115 84 120 92 V104 H110 Z"/><path d="M64 70 Q70 60 76 70 V86 H64 Z"/></g>' +
  '<path d="M70 28 V4" stroke="#6d5a8f" stroke-width="2"/><path d="M70 4 L88 10 L70 16 Z" fill="#ff5a5a"/>' +
  '<g fill="#7fc97f" opacity=".7"><circle cx="12" cy="150" r="6"/><circle cx="128" cy="146" r="7"/><circle cx="44" cy="154" r="5"/></g>'
);

function skrinjaSvg(open) {
  const lid = open
    ? '<path d="M16 46 L20 6 Q60 -6 100 6 L104 46" fill="#8b5a2b" stroke="#5a3a1a" stroke-width="3"/>' +
      '<g fill="#ffd700" stroke="#c9a400" stroke-width="1.5"><circle cx="40" cy="48" r="9"/><circle cx="58" cy="44" r="10"/><circle cx="78" cy="48" r="9"/><circle cx="50" cy="54" r="8"/><circle cx="70" cy="54" r="8"/></g>' +
      '<path d="M56 30 l4 -8 l4 8 l-4 6 Z" fill="#66e0ff"/><circle cx="90" cy="36" r="5" fill="#ff4d6d"/>'
    : '<path d="M12 50 Q12 18 60 16 Q108 18 108 50 Z" fill="#8b5a2b" stroke="#5a3a1a" stroke-width="3"/>' +
      '<path d="M34 50 Q34 22 40 18 M86 50 Q86 22 80 18" stroke="#c9a400" stroke-width="5" fill="none"/>';
  return svg("0 0 120 100",
    lid +
    '<rect x="12" y="50" width="96" height="46" rx="4" fill="#9c6633" stroke="#5a3a1a" stroke-width="3"/>' +
    '<path d="M12 66 H108" stroke="#5a3a1a" stroke-width="2"/>' +
    '<rect x="32" y="50" width="8" height="46" fill="#c9a400"/><rect x="80" y="50" width="8" height="46" fill="#c9a400"/>' +
    '<rect x="52" y="56" width="16" height="16" rx="3" fill="#ffd700" stroke="#8a7000" stroke-width="2"/><circle cx="60" cy="64" r="3" fill="#5a3a1a"/>'
  );
}

const SVG_AERATOR = svg("0 0 70 50",
  '<path d="M35 0 Q40 14 35 22" stroke="#9fd3e6" stroke-width="3" fill="none" opacity=".8"/>' +
  '<ellipse cx="35" cy="34" rx="30" ry="14" fill="#6c7a89"/>' +
  '<ellipse cx="30" cy="29" rx="16" ry="5" fill="#94a3b2" opacity=".8"/>' +
  '<g fill="#3e4954"><circle cx="20" cy="36" r="1.6"/><circle cx="30" cy="40" r="1.6"/><circle cx="44" cy="36" r="1.6"/><circle cx="52" cy="40" r="1.6"/></g>'
);

// ======================= POLICA: HRANA I PRIBOR =======================

// Tegla sa hranom – sadrzaj se crta razlicito za svaku vrstu hrane
function jarSvg(lidColor, contents) {
  return svg("0 0 60 80",
    '<rect x="6" y="16" width="48" height="60" rx="10" fill="#e8f4fb" fill-opacity=".55" stroke="#9fb8c8" stroke-width="2"/>' +
    '<rect x="9" y="30" width="42" height="43" rx="8" fill="' + contents.base + '"/>' + contents.pattern +
    '<rect x="12" y="38" width="36" height="17" rx="3" fill="#fff" fill-opacity=".9"/>' +
    '<path d="M18 46.5 Q26 40 34 46.5 Q26 53 18 46.5 Z M34 46.5 L41 42 L41 51 Z" fill="' + lidColor + '"/>' +
    '<rect x="10" y="4" width="40" height="13" rx="3" fill="' + lidColor + '"/>' +
    '<rect x="10" y="12" width="40" height="3" fill="#000" fill-opacity=".2"/>' +
    '<path d="M12 22 Q10 50 14 70" stroke="#fff" stroke-width="3" stroke-opacity=".6" fill="none" stroke-linecap="round"/>'
  );
}

const JAR_FLAKES = jarSvg("#e67e22", { base: "#f6c27a", pattern:
  '<g><path d="M14 62 l5 -3 l3 4 Z" fill="#e74c3c"/><path d="M27 66 l6 -2 l1 5 Z" fill="#27ae60"/><path d="M40 61 l5 2 l-3 4 Z" fill="#c0392b"/>' +
  '<path d="M20 69 l4 -4 l3 3 Z" fill="#f39c12"/><path d="M33 34 l5 1 l-2 4 Z" fill="#27ae60"/><path d="M15 33 l4 2 l-4 3 Z" fill="#e74c3c"/></g>' });
const JAR_PELLETS = jarSvg("#8e5a2b", { base: "#c8a06a", pattern:
  '<g fill="#7a4a1e"><circle cx="15" cy="63" r="3"/><circle cx="23" cy="68" r="3"/><circle cx="31" cy="63" r="3"/><circle cx="39" cy="68" r="3"/>' +
  '<circle cx="45" cy="62" r="3"/><circle cx="18" cy="34" r="3"/><circle cx="42" cy="34" r="3"/><circle cx="30" cy="33" r="2.5"/></g>' });
const JAR_TABLETS = jarSvg("#16a085", { base: "#b8e0c8", pattern:
  '<g fill="#2e8b57" stroke="#1d6b42" stroke-width="1"><ellipse cx="17" cy="64" rx="6" ry="3.5"/><ellipse cx="32" cy="67" rx="6" ry="3.5"/>' +
  '<ellipse cx="44" cy="63" rx="6" ry="3.5"/><ellipse cx="22" cy="34" rx="6" ry="3.5"/><ellipse cx="40" cy="34" rx="6" ry="3.5"/></g>' });
const JAR_WORMS = jarSvg("#c0392b", { base: "#f5c6c6", pattern:
  '<g stroke="#b0182a" stroke-width="2.5" fill="none" stroke-linecap="round"><path d="M13 64 q4 -5 8 0 t8 0"/><path d="M28 69 q4 -5 8 0 t8 0"/>' +
  '<path d="M16 35 q4 -4 8 0 t8 0"/><path d="M34 33 q3 4 6 0 t6 0"/></g>' });

const BOTTLE_CONDITIONER = svg("0 0 60 80",
  '<rect x="22" y="2" width="16" height="10" rx="2" fill="#1f5fd6"/>' +
  '<path d="M20 12 H40 L46 24 V72 Q46 78 40 78 H20 Q14 78 14 72 V24 Z" fill="#5dade2" stroke="#2874a6" stroke-width="2"/>' +
  '<rect x="18" y="36" width="24" height="24" rx="3" fill="#fff" fill-opacity=".92"/>' +
  '<path d="M30 40 Q36 48 36 52 A6 6 0 0 1 24 52 Q24 48 30 40 Z" fill="#2e86de"/>' +
  '<path d="M19 26 Q17 50 19 70" stroke="#fff" stroke-width="3" stroke-opacity=".5" fill="none" stroke-linecap="round"/>');

const BOTTLE_MEDICINE = svg("0 0 60 80",
  '<rect x="20" y="6" width="20" height="10" rx="2" fill="#fff" stroke="#bbb"/>' +
  '<path d="M18 16 H42 V72 Q42 78 36 78 H24 Q18 78 18 72 Z" fill="#a0522d" stroke="#6e3517" stroke-width="2"/>' +
  '<rect x="21" y="34" width="18" height="22" rx="2" fill="#fff"/>' +
  '<path d="M27 38 H33 V42 H37 V48 H33 V52 H27 V48 H23 V42 H27 Z" fill="#e74c3c"/>');

const NET_TOOL = svg("0 0 60 80",
  '<path d="M30 44 L30 78" stroke="#8b5a2b" stroke-width="5" stroke-linecap="round"/>' +
  '<ellipse cx="30" cy="24" rx="22" ry="20" fill="#eaf6ff" fill-opacity=".35" stroke="#2c3e50" stroke-width="3"/>' +
  '<g stroke="#2c3e50" stroke-width="1" stroke-opacity=".6"><path d="M12 14 L48 34 M10 24 L46 42 M16 8 L50 26 M12 34 L44 12 M10 26 L40 6 M18 40 L50 20"/></g>');

// ======================= KATALOG =======================
// zone: "povrsina" | "sredina" | "dno"
// w = osnovna sirina u px, speed = brzina plivanja (px/s)

const FISH = {
  gupi:      { name: "Gupi",          zone: "povrsina", w: 68, speed: 70, svg: SVG_GUPI,
               fact: "Mala živahna riba šarenog repa. Voli se zadržavati blizu površine vode." },
  borac:     { name: "Borac (beta)", zone: "povrsina", w: 94, speed: 40, svg: SVG_BORAC,
               fact: "Diše i zrak sa površine pomoću posebnog organa. Mužjaci imaju raskošne peraje." },
  sjekirica: { name: "Sjekirica",     zone: "povrsina", w: 68, speed: 65, svg: SVG_SJEKIRICA,
               fact: "Ravna leđa i duboki trbuh pomažu joj da lovi insekte tik ispod površine." },
  klaun:     { name: "Riba klaun",    zone: "sredina",  w: 101, speed: 50, svg: SVG_KLAUN,
               fact: "Živi u simbiozi sa morskom anemonom i prepoznatljiva je po bijelim prugama." },
  kirurg:    { name: "Plavi hirurg",  zone: "sredina",  w: 109, speed: 60, svg: SVG_KIRURG,
               fact: "Kraj repa ima oštru 'skalpel' bodlju, po kojoj je i dobila ime." },
  zlatna:    { name: "Zlatna ribica", zone: "sredina",  w: 99, speed: 42, svg: SVG_ZLATNA,
               fact: "Jedna od prvih pripitomljenih riba – u Kini se uzgaja više od hiljadu godina." },
  neonka:    { name: "Neonka",        zone: "sredina",  w: 60, speed: 75, svg: SVG_NEONKA,
               fact: "Njena plava pruga svijetli u mraku. Najbolje se osjeća u jatu." },
  skalara:   { name: "Skalara",       zone: "sredina",  w: 96, speed: 35, svg: SVG_SKALARA,
               fact: "Visoko i pljosnato tijelo omogućava joj da se provlači između biljaka." },
  som:       { name: "Som koridoras", zone: "dno",    w: 81, speed: 38, svg: SVG_SOM,
               fact: "Brkovima pretražuje pijesak i pojede ostatke hrane – pravi čistač dna." },
  ancistrus: { name: "Ancistrus",     zone: "dno",      w: 99, speed: 22, svg: SVG_ANCISTRUS,
               fact: "Usta joj rade kao vakuum – lijepi se za kamenje i struže alge." }
};

// cat: "biljka" (daje kiseonik) | "dekor"
const DECOR = {
  trava:    { name: "Morska trava",      cat: "biljka", w: 90,  oxygen: 7,  sway: true,  svg: SVG_TRAVA },
  kelp:     { name: "Alga kelp",         cat: "biljka", w: 70,  oxygen: 9,  sway: true,  svg: SVG_KELP, back: true },
  anubias:  { name: "Anubias",           cat: "biljka", w: 100, oxygen: 6,  sway: true,  svg: SVG_ANUBIAS },
  koral:    { name: "Koral",             cat: "dekor",  w: 100, oxygen: 0,  sway: false, svg: SVG_KORAL },
  kamenje:  { name: "Kamenčići",         cat: "dekor",  w: 120, oxygen: 0,  sway: false, svg: SVG_KAMENJE },
  skoljka:  { name: "Školjka",           cat: "dekor",  w: 56,  oxygen: 0,  sway: false, svg: SVG_SKOLJKA },
  zvijezda: { name: "Morska zvijezda",   cat: "dekor",  w: 56,  oxygen: 0,  sway: false, svg: SVG_ZVIJEZDA },
  dvorac:   { name: "Dvorac",            cat: "dekor",  w: 130, oxygen: 0,  sway: false, svg: SVG_DVORAC },
  skrinja:  { name: "Sanduk s blagom",  cat: "dekor",  w: 96,  oxygen: 2,  sway: false, svg: skrinjaSvg(false), svgOpen: skrinjaSvg(true) },
  aerator:  { name: "Aerator (mjehurići)", cat: "dekor", w: 60, oxygen: 18, sway: false, svg: SVG_AERATOR }
};

const ZONE_NAMES = { povrsina: "Površina", sredina: "Sredina", dno: "Dno" };
const ZONE_ICONS = { povrsina: "arrow-up", sredina: "arrows-h", dno: "arrow-down" };

// Imena prikladna ribicama
const FISH_NAMES = ["Mjehurić", "Peraja", "Ljuskica", "Biser", "Kapljica", "Talas", "Valić", "Plavko",
  "Zlatko", "Zlatica", "Šarko", "Šarica", "Repić", "Ronko", "Brzić", "Sedefka", "Koralka", "Školjkica",
  "Pjenko", "Bistrica", "Srebrenko", "Iskrica", "Plivko", "Sjajko", "Tufnica", "Lepeza", "Brko",
  "Struja", "Vodenko", "Perlica", "Sardinko", "Bonaca", "Lagunica", "Grgo Mjehurić"];

// Ko koga napada (kao u pravom akvarijumu):
// borci se tuku medjusobno i grickaju peraje gupija, plavi hirurzi brane teritoriju,
// a skalara lovi neonke.
const AGGRESSION = {
  borac:   ["borac", "gupi"],
  kirurg:  ["kirurg"],
  skalara: ["neonka"]
};
