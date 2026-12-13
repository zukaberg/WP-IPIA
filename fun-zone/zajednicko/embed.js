// ======================================================================
//  ZAJEDNIČKI KOD ZA SVE STRANICE "STUDENT FUN ZONE"
//  - stranica se smije otvoriti samo unutar okvira IPI Akademije (index.html)
//  - ako je neko otvori direktno, automatski se prebaci u okvir
//  - unutar okvira dobije klasu "embedded" (sakrije svoje podnožje i sl.)
//
//  Upotreba u <head> svake stranice:
//  <script src="../zajednicko/embed.js" data-route="kanban" data-home="../../index.html"></script>
// ======================================================================
(function () {
  var script = document.currentScript;
  var route = script.getAttribute("data-route");
  var home = script.getAttribute("data-home") || "../../index.html";

  // Otvorena direktno (nije u okviru)? Prebaci na istu stranicu unutar okvira.
  if (window.self === window.top) {
    window.location.replace(home + "#/fun-zone/" + route);
    return;
  }

  document.documentElement.classList.add("embedded");

  // Javi okviru da je stranica učitana (okvir tada skloni animaciju učitavanja)
  window.addEventListener("load", function () {
    window.parent.postMessage({ type: "ipi-loaded", route: route }, "*");
  });
})();
