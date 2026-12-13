// ====== Prikupi sve DOM elemente ======
const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");

const colorPicker = document.getElementById("colorPicker");
const brushSize = document.getElementById("brushSize");
const clearBtn = document.getElementById("clearBtn");
const saveBtn = document.getElementById("saveBtn");
const eraserBtn = document.getElementById("eraserBtn");

// ====== Pocetne postavke ======
let drawing = false;
let currentColor = colorPicker.value;
let isErasing = false;

// ====== Funkcije crtanja ======
function startDraw(e) {
  drawing = true;
  draw(e);
}

function endDraw() {
  drawing = false;
  ctx.beginPath();
}

function draw(e) {
  if (!drawing) return;

  const rect = canvas.getBoundingClientRect();

  // Prilagodite polozaj misa velicini ploce
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;

  const clientX = e.clientX || e.touches?.[0]?.clientX;
  const clientY = e.clientY || e.touches?.[0]?.clientY;

  const x = (clientX - rect.left) * scaleX;
  const y = (clientY - rect.top) * scaleY;

  ctx.lineWidth = brushSize.value;
  ctx.lineCap = "round";
  ctx.strokeStyle = isErasing ? "#FFFFFF" : currentColor;

  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y);
}

// ====== Mouse Events ======
canvas.addEventListener("mousedown", startDraw);
canvas.addEventListener("mouseup", endDraw);
canvas.addEventListener("mousemove", draw);

// ====== Touch Events (mobile/tablet) ======
canvas.addEventListener("touchstart", startDraw);
canvas.addEventListener("touchmove", (e) => {
  draw(e);
  e.preventDefault();
});
canvas.addEventListener("touchend", endDraw);

// ====== Toolbar Logic ======
colorPicker.addEventListener("input", () => {
  currentColor = colorPicker.value;
  isErasing = false;
});

eraserBtn.addEventListener("click", () => {
  isErasing = !isErasing;
  eraserBtn.textContent = isErasing ? "Piši" : "Briši";
});

clearBtn.addEventListener("click", () => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
});

saveBtn.addEventListener("click", () => {
  const image = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.href = image;
  link.download = "moj_crtez.png";
  link.click();
});

// ====== Snimi kao PDF ======
document.getElementById("pdfBtn").addEventListener("click", savePDF);

function savePDF() {
  // canvas je providan, pa ispod crteza stavimo bijelu pozadinu
  const tmp = document.createElement("canvas");
  tmp.width = canvas.width;
  tmp.height = canvas.height;
  const t = tmp.getContext("2d");
  t.fillStyle = "#ffffff";
  t.fillRect(0, 0, tmp.width, tmp.height);
  t.drawImage(canvas, 0, 0);
  canvasToPDF(tmp, "Interaktivni Whiteboard", "moj_crtez.pdf");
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
  const body = mailBody() + (attach ? "\r\n\r\nU prilogu je moj_crtez.pdf." : "");

  // mailto ne moze sam dodati prilog, zato PDF preuzmemo da ga korisnik prilozi
  if (attach) savePDF();

  const link = document.createElement("a");
  link.href = "mailto:" + encodeURIComponent(email) +
    "?subject=" + encodeURIComponent("Moj crtež sa Whiteboarda") +
    "&body=" + encodeURIComponent(body);
  document.body.appendChild(link);
  link.click();
  link.remove();
  mailModal.style.display = "none";
});

function mailBody() {
  return "Pozdrav!\r\n\r\nŠaljem ti crtež koji sam napravio/la na interaktivnom Whiteboardu.";
}
