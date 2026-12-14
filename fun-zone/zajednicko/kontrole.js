// ======================================================================
//  KONTROLNA PLOČA AKVARIJUMA – kružići za boju vode i segmentirani izbori.
//  Logika akvarijuma i dalje radi sa izvornim <select> i <input type="color">,
//  a ova skripta ih samo "pogoni" ljepšim kontrolama i prikazuje odabrano.
// ======================================================================
(function () {
  // Kružići boja: klik postavi skriveni <select id="waterPreset"> i javi "change"
  // (bez data-select: kružić direktno postavi <input type="color"> i javi "input")
  document.querySelectorAll(".swatches").forEach(function (box) {
    var select = box.dataset.select ? document.getElementById(box.dataset.select) : null;
    var color = document.getElementById(box.dataset.color);
    box.querySelectorAll(".sw").forEach(function (sw) {
      sw.style.setProperty("--c", sw.dataset.color);
      sw.addEventListener("click", function () {
        if (select) {
          select.value = sw.dataset.color;
          select.dispatchEvent(new Event("change"));
        } else {
          color.value = sw.dataset.color;
          color.dispatchEvent(new Event("input", { bubbles: true }));
        }
      });
    });
  });

  // Segmentirani izbor: dugmad postavljaju skriveni <select>
  document.querySelectorAll(".seg[data-select]").forEach(function (seg) {
    var select = document.getElementById(seg.dataset.select);
    seg.querySelectorAll("button").forEach(function (b) {
      b.addEventListener("click", function () {
        select.value = b.dataset.value;
        select.dispatchEvent(new Event("change"));
        sync();
      });
    });
  });

  // Prikaži šta je trenutno odabrano (boja se mijenja i iz koda, npr. "Iznenadi me")
  function sync() {
    document.querySelectorAll(".swatches").forEach(function (box) {
      var color = document.getElementById(box.dataset.color).value.toLowerCase();
      var found = null;
      box.querySelectorAll(".sw").forEach(function (sw) {
        var on = sw.dataset.color.toLowerCase() === color;
        sw.classList.toggle("active", on);
        if (on) found = sw;
      });
      var custom = box.querySelector(".sw-custom");
      if (custom) custom.classList.toggle("active", !found);
      var sec = box.closest(".deck-sec");
      var name = sec && sec.querySelector(".water-name");
      if (name) name.textContent = found ? found.title : "Vlastita boja";
    });
    document.querySelectorAll(".seg[data-select]").forEach(function (seg) {
      var v = document.getElementById(seg.dataset.select).value;
      seg.querySelectorAll("button").forEach(function (b) {
        b.classList.toggle("active", b.dataset.value === v);
      });
    });
  }

  document.addEventListener("input", sync);
  document.addEventListener("change", sync);
  setInterval(sync, 500);
  sync();
})();
