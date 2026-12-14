// Dodaj zadatak
const modal = document.getElementById("taskModal");
const taskInput = document.getElementById("taskInput");

document.getElementById("addTaskBtn").addEventListener("click", () => {
    modal.style.display = "block";
    taskInput.value = "";
    taskInput.focus();
});

// Handle modal buttons
document.getElementById("modalAdd").addEventListener("click", () => {
    let text = taskInput.value.trim();
    if (text === "") return;

    const task = createTask(text);
    document.querySelector('[data-status="todo"] .taskList').appendChild(task);

    modal.style.display = "none";
});

document.getElementById("modalCancel").addEventListener("click", () => {
    modal.style.display = "none";
});


// Kreiraj novi zadatak
function createTask(text) {
    const task = document.createElement("div");
    task.classList.add("task");
    task.textContent = text;

    task.draggable = true;

    task.addEventListener("dragstart", () => {
        task.classList.add("dragging");
    });

    task.addEventListener("dragend", () => {
        task.classList.remove("dragging");
    });

    return task;
}

// Handle Drag & Drop
document.querySelectorAll(".taskList").forEach(list => {
    list.addEventListener("dragover", e => {
        e.preventDefault();
        const dragging = document.querySelector(".dragging");
        list.appendChild(dragging);
    });
});

// Ocisti plocu
const clearModal = document.getElementById("clearModal");

document.getElementById("clearBoardBtn").addEventListener("click", () => {
    clearModal.style.display = "block";
});

// “DA - Ocisti plocu” button
document.getElementById("clearYes").addEventListener("click", () => {
    document.querySelectorAll(".taskList").forEach(list => list.innerHTML = "");
    clearModal.style.display = "none";
});

// “NE – Cancel” button
document.getElementById("clearNo").addEventListener("click", () => {
    clearModal.style.display = "none";
});

// Zatvori van modala
window.addEventListener("click", e => {
    if (e.target === clearModal) {
        clearModal.style.display = "none";
    }
});

// Snimi plocu kao PNG
document.getElementById("saveBoardBtn").addEventListener("click", () => {
    html2canvas(document.body).then(canvas => {
        const link = document.createElement("a");
        link.download = "kanban_board.png";
        link.href = canvas.toDataURL();
        link.click();
    });
});

// html2canvas i jsPDF se sada ucitavaju u <head> dijelu index1.html

window.addEventListener("click", e => {
    if (e.target === modal) {
        modal.style.display = "none";
    }
});

// ====== Snimi kao PDF ======
document.getElementById("pdfBoardBtn").addEventListener("click", savePDF);

async function savePDF() {
  if (typeof html2canvas === "undefined") {
    alert("Biblioteka html2canvas nije učitana – provjerite internet konekciju.");
    return;
  }
  // snimamo ploču bez dugmadi, navigacije i modala
  const shot = await html2canvas(document.body, {
    logging: false,
    ignoreElements: (el) => el.classList && (el.classList.contains("buttons") || el.classList.contains("nav") || el.classList.contains("modal") || el.tagName === "FOOTER")
  });
  canvasToPDF(shot, "Kanban ploča", "kanban_board.pdf");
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

document.getElementById("mailBoardBtn").addEventListener("click", () => {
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
  const body = mailBody() + (attach ? "\r\n\r\nU prilogu je kanban_board.pdf." : "");

  // mailto ne moze sam dodati prilog, zato PDF preuzmemo da ga korisnik prilozi
  if (attach) savePDF();

  const link = document.createElement("a");
  link.href = "mailto:" + encodeURIComponent(email) +
    "?subject=" + encodeURIComponent("Moja Kanban ploča") +
    "&body=" + encodeURIComponent(body);
  document.body.appendChild(link);
  link.click();
  link.remove();
  mailModal.style.display = "none";
});

// Tekst emaila: svi zadaci po kolonama
function mailBody() {
  const lines = ["Pozdrav!", "", "Šaljem ti stanje moje Kanban ploče:", ""];
  document.querySelectorAll(".column").forEach((col) => {
    const title = col.querySelector("h2").textContent;
    const tasks = col.querySelectorAll(".task");
    lines.push(title + " (" + tasks.length + "):");
    if (!tasks.length) lines.push(" - (prazno)");
    tasks.forEach((t) => lines.push(" - " + t.textContent));
    lines.push("");
  });
  return lines.join("\r\n");
}

// ====== Dva izgleda ploče: moderni i ručno nacrtana tabela ======
const styleBtn = document.getElementById("styleBtn");
const STYLE_KEY = "ipi_kanban_izgled";

function applyBoardStyle(sketch) {
  document.body.classList.toggle("sketch", sketch);
  document.querySelectorAll("#styleSeg button").forEach((b) => b.classList.toggle("active", (b.dataset.style === "sketch") === sketch));
  try { localStorage.setItem(STYLE_KEY, sketch ? "sketch" : "modern"); } catch (e) { /* bez localStorage */ }
}

styleBtn.addEventListener("click", () => applyBoardStyle(!document.body.classList.contains("sketch")));

let savedStyle = null;
try { savedStyle = localStorage.getItem(STYLE_KEY); } catch (e) { savedStyle = null; }
applyBoardStyle(savedStyle === "sketch");

// Segmentirani izbor izgleda na kontrolnoj ploči
document.querySelectorAll("#styleSeg button").forEach((b) => {
  b.addEventListener("click", () => applyBoardStyle(b.dataset.style === "sketch"));
});

// Brojač zadataka po kolonama na kontrolnoj ploči
function countTasks() {
  const n = (st) => document.querySelectorAll('[data-status="' + st + '"] .task').length;
  document.getElementById("cntTodo").textContent = n("todo");
  document.getElementById("cntProg").textContent = n("progress");
  document.getElementById("cntDone").textContent = n("done");
}
new MutationObserver(countTasks).observe(document.querySelector(".board"), { childList: true, subtree: true });
countTasks();
