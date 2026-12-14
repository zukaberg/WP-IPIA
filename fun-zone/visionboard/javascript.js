// ======= Vision Board Logic =======

// Odaberi glavni element
const board = document.getElementById("board");
const addNoteBtn = document.getElementById("addNoteBtn");
const addImageBtn = document.getElementById("addImageBtn");
const addQuoteBtn = document.getElementById("addQuoteBtn");
const saveBtn = document.getElementById("saveBtn");
const clearBtn = document.getElementById("clearBtn");

// Boje za ljepljive bilješke
const colors = ["color1", "color2", "color3", "color4", "color5", "color6"];

// Primjeri slika i citata
const sampleImages = [
  "slike/slika1.png",
  "slike/slika2.png",
  "slike/slika3.png",
  "slike/slika4.png"
];

const sampleQuotes = [
  "“Svaka dovoljno napredna tehnologija jednaka je magiji.” –Arthur C. Clarke ",
  "“Tehnologija je riječ koja opisuje nešto što još ne funkcionira.” - Douglas Adams",
  "“Ne osnivate zajednice. Zajednice već postoje. Pitanje koje treba postaviti je kako im možete pomoći da budu bolje.”– Mark Zuckerberg"
];

// ======= Usluzni program za stvaranje stavki koje se mogu povlaciti i brisati =======
function makeDraggable(el) {
  let offsetX, offsetY;

  // Kreiranje delete (X) button
  const delBtn = document.createElement("button");
  delBtn.innerHTML = ikona("x");
  delBtn.title = "Ukloni";
  delBtn.className = "delete-btn";
  el.appendChild(delBtn);

  // Brisanje elementa na click
  delBtn.addEventListener("click", (e) => {
    e.stopPropagation(); // prevent starting drag
    el.remove();
  });

  // logika povlacenja
  el.addEventListener("mousedown", dragStart);

  function dragStart(e) {
    if (e.target === delBtn) return; // preskoci povlacenja ako se klikne X
    offsetX = e.clientX - el.offsetLeft;
    offsetY = e.clientY - el.offsetTop;
    document.addEventListener("mousemove", drag);
    document.addEventListener("mouseup", dragEnd);
  }

  function drag(e) {
    e.preventDefault();
    el.style.left = e.clientX - offsetX + "px";
    el.style.top = e.clientY - offsetY + "px";
  }

  function dragEnd() {
    document.removeEventListener("mousemove", drag);
    document.removeEventListener("mouseup", dragEnd);
  }
}

// ======= Dodaj Post It =======
addNoteBtn.addEventListener("click", () => {
  const note = document.createElement("div");
  note.className = "note " + colors[Math.floor(Math.random() * colors.length)];
  note.contentEditable = "true";
  note.style.left = Math.random() * 500 + "px";
  note.style.top = Math.random() * 300 + "px";
  note.textContent = "Napiši nešto...";
  makeDraggable(note);
  board.appendChild(note);
});

// ======= Dodatj sliku =======
addImageBtn.addEventListener("click", () => {
  const div = document.createElement("div");
  div.className = "pinned-img";
  div.style.left = Math.random() * 400 + "px";
  div.style.top = Math.random() * 250 + "px";
  const img = document.createElement("img");
  img.src = sampleImages[Math.floor(Math.random() * sampleImages.length)];
  div.appendChild(img);
  makeDraggable(div);
  board.appendChild(div);
});

// ======= Dodaj citat =======
addQuoteBtn.addEventListener("click", () => {
  const q = document.createElement("div");
  q.className = "quote";
  q.textContent = sampleQuotes[Math.floor(Math.random() * sampleQuotes.length)];
  q.style.left = Math.random() * 400 + "px";
  q.style.top = Math.random() * 250 + "px";
  q.contentEditable = "true";
  makeDraggable(q);
  board.appendChild(q);
});

// ======= Snimi Visual Board =======
saveBtn.addEventListener("click", saveBoard);

function saveBoard() {
  const items = [];
  document.querySelectorAll("#board > div").forEach((el) => {
    const data = {
      type: el.classList.contains("note")
        ? "note"
        : el.classList.contains("quote")
        ? "quote"
        : "image",
      className: el.className,
      html: el.innerHTML,
      left: el.style.left,
      top: el.style.top,
    };
    items.push(data);
  });
  localStorage.setItem("visionBoardItems", JSON.stringify(items));
  alert("Board saved!");
}

// ======= Ucitaj Visual Board =======
function loadBoard() {
  const data = localStorage.getItem("visionBoardItems");
  if (!data) return;
  const items = JSON.parse(data);
  items.forEach((item) => {
    const div = document.createElement("div");
    div.className = item.className;
    div.style.left = item.left;
    div.style.top = item.top;
    div.innerHTML = item.html;
    // stari snimak vec sadrzi dugme za brisanje – ukloni ga, makeDraggable doda novo
    div.querySelectorAll(".delete-btn").forEach((b) => b.remove());
    if (item.type !== "image") div.contentEditable = "true";
    makeDraggable(div);
    board.appendChild(div);
  });
}
loadBoard();

// ======= Ocisti Visual Board =======
clearBtn.addEventListener("click", () => {
  if (confirm("Clear the board?")) {
    board.innerHTML = "";
    localStorage.removeItem("visionBoardItems");
  }
});

// ====== Snimi kao PDF ======
document.getElementById("pdfBtn").addEventListener("click", savePDF);

async function savePDF() {
  if (typeof html2canvas === "undefined") {
    alert("Biblioteka html2canvas nije učitana – provjerite internet konekciju.");
    return;
  }
  const options = {
    useCORS: true,
    logging: false,
    ignoreElements: (el) => el.classList && el.classList.contains("delete-btn")
  };
  let shot;
  try {
    shot = await html2canvas(board, options);
    shot.toDataURL(); // provjera da slika nije "zaključana"
  } catch (e) {
    // Kada se stranica otvori direktno iz foldera (file://), pretraživač ne dozvoljava
    // izvoz slika. Tada snimimo ploču bez slika i obavijestimo korisnika.
    alert("Slike se ne mogu izvesti kada je stranica otvorena direktno iz foldera.\nOtvorite je preko Live Server-a za kompletan PDF. Sada snimam ploču bez slika.");
    shot = await html2canvas(board, Object.assign({}, options, {
      onclone: (doc) => {
        doc.getElementById("board").style.background = "#c8a165";
        doc.querySelectorAll("#board img").forEach((img) => img.remove());
      }
    }));
  }
  canvasToPDF(shot, "Vision Board", "vision_board.pdf");
}

// Standardni PDF fontovi nemaju slova č, ć, đ – zato ih u tekstu PDF-a zamijenimo
function pdfSafe(text) {
  const map = { "č": "c", "ć": "c", "đ": "dj", "š": "s", "ž": "z", "Č": "C", "Ć": "C", "Đ": "Dj", "Š": "S", "Ž": "Z" };
  return text.replace(/[čćđšžČĆĐŠŽ]/g, (ch) => map[ch]);
}

// Slika (canvas) u PDF, A4 polozeno, sa naslovom i datumom
function canvasToPDF(imgCanvas, title, filename) {
  if (!(window.jspdf && window.jspdf.jsPDF)) {
    alert("Biblioteka jsPDF nije učitana – provjerite internet konekciju.");
    return;
  }
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pw = pdf.internal.pageSize.getWidth();
  const ph = pdf.internal.pageSize.getHeight();
  if (typeof IPI_LOGO !== "undefined") pdf.addImage(IPI_LOGO, "PNG", pw - 30, 6, 18, 18);   // logo akademije
  pdf.setFontSize(18);
  pdf.text(pdfSafe(title), 14, 16);
  pdf.setFontSize(10);
  pdf.setTextColor(120);
  pdf.text("Snimljeno: " + new Date().toLocaleString("bs-BA"), 14, 23);
  const top = 28, m = 14;
  const ratio = Math.min((pw - 2 * m) / imgCanvas.width, (ph - top - m) / imgCanvas.height);
  const w = imgCanvas.width * ratio, h = imgCanvas.height * ratio;
  pdf.addImage(imgCanvas.toDataURL("image/jpeg", 0.92), "JPEG", (pw - w) / 2, top, w, h);
  pdf.save(filename);
}

// ====== Posalji mailom (modal preuzet sa Kanban stranice) ======
const mailModal = document.getElementById("mailModal");
const mailInput = document.getElementById("mailInput");
const mailError = document.getElementById("mailError");

document.getElementById("mailBtn").addEventListener("click", () => {
  mailModal.style.display = "block";
  mailError.textContent = "";
  mailInput.value = "";
  mailInput.focus();
});

document.getElementById("mailCancel").addEventListener("click", () => {
  mailModal.style.display = "none";
});

window.addEventListener("click", (e) => {
  if (e.target === mailModal) mailModal.style.display = "none";
});

mailInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") document.getElementById("mailSend").click();
});

document.getElementById("mailSend").addEventListener("click", () => {
  const email = mailInput.value.trim();
  // jednostavna provjera email adrese
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    mailError.textContent = "Unesite ispravnu email adresu.";
    mailInput.focus();
    return;
  }
  const attach = document.getElementById("mailAttach").checked;
  const body = mailBody() + (attach ? "\r\n\r\nU prilogu je vision_board.pdf." : "");

  // mailto ne moze sam dodati prilog, zato PDF preuzmemo da ga korisnik prilozi
  if (attach) savePDF();

  const link = document.createElement("a");
  link.href = "mailto:" + encodeURIComponent(email) +
    "?subject=" + encodeURIComponent("Moj Vision Board") +
    "&body=" + encodeURIComponent(body);
  document.body.appendChild(link);
  link.click();
  link.remove();
  mailModal.style.display = "none";
});

function mailBody() {
  const lines = ["Pozdrav!", "", "Šaljem ti svoj Vision Board.", ""];
  const notes = [];
  document.querySelectorAll("#board .note, #board .quote").forEach((el) => {
    const text = el.textContent.trim();
    if (text) notes.push(" - " + text);
  });
  const images = document.querySelectorAll("#board .pinned-img").length;
  if (notes.length) lines.push("Bilješke i citati:", ...notes, "");
  lines.push("Broj slika na ploči: " + images);
  return lines.join("\r\n");
}

// Brojač elemenata na kontrolnoj ploči
function countBoard() {
  document.getElementById("cntNotes").textContent = board.querySelectorAll(".note").length;
  document.getElementById("cntImages").textContent = board.querySelectorAll(".pinned-img").length;
  document.getElementById("cntQuotes").textContent = board.querySelectorAll(".quote").length;
}
new MutationObserver(countBoard).observe(board, { childList: true });
countBoard();
