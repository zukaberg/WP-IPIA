// ======================================================================
//  ZAJEDNIČKI KOD ZA SVE STRANICE "STUDENT FUN ZONE"
//  - stranica se smije otvoriti samo unutar okvira IPI Akademije (index.html)
//  - ako je neko otvori direktno, automatski se prebaci u okvir
//  - unutar okvira dobije klasu "embedded" (sakrije svoje podnožje i sl.)
//  - preuzima svijetlu/tamnu temu od stranice
//  - javlja okviru visinu sadržaja, da je okvir umanji tako da stane bez skrolanja
//
//  Upotreba u <head> svake stranice:
//  <script src="../zajednicko/embed.js" data-route="kanban" data-home="../../index.html"></script>
// ======================================================================
(function () {
  var script = document.currentScript;
  var route = script.getAttribute("data-route");
  var home = script.getAttribute("data-home") || "../../index.html";
  var root = document.documentElement;

  // Otvorena direktno (nije u okviru)? Prebaci na istu stranicu unutar okvira.
  if (window.self === window.top) {
    window.location.replace(home + "#/fun-zone/" + route);
    return;
  }

  root.classList.add("embedded");

  // ---- Tema: odmah postavi zapamćenu (bez bljeskanja), a poslije slušaj okvir ----
  function setTheme(t) {
    root.setAttribute("data-theme", t === "dark" ? "dark" : "light");
  }
  try { setTheme(localStorage.getItem("ipi_tema")); } catch (e) { setTheme("light"); }

  // ---- Visina sadržaja (bez praznog prostora ispod) ----
  function contentHeight() {
    var b = document.body;
    if (!b) return 0;
    var cs = getComputedStyle(b);
    return Math.ceil(b.scrollHeight + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom));
  }

  var last = 0, timer = null;
  function report(force) {
    clearTimeout(timer);
    timer = setTimeout(function () {
      var h = contentHeight();
      if (!force && Math.abs(h - last) < 3) return;
      last = h;
      window.parent.postMessage({ type: "ipi-size", route: route, h: h, vw: window.innerWidth, vh: window.innerHeight }, "*");
    }, 60);
  }

  window.addEventListener("message", function (e) {
    var d = e.data || {};
    if (d.type === "ipi-theme") setTheme(d.theme);
    if (d.type === "ipi-measure") report(true);
  });

  window.addEventListener("load", function () {
    // Javi okviru da je stranica učitana (okvir tada skloni animaciju učitavanja)
    window.parent.postMessage({ type: "ipi-loaded", route: route }, "*");
    report(true);
    if (window.ResizeObserver) new ResizeObserver(function () { report(false); }).observe(document.body);
  });
  window.addEventListener("resize", function () { report(true); });
})();
