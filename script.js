const header = document.querySelector(".site-header");
const navToggle = document.querySelector(".nav-toggle");
const primaryNav = document.querySelector(".primary-nav");
const filterButtons = document.querySelectorAll(".filter-button");
const serviceCards = document.querySelectorAll(".service-card");
const businessType = document.querySelector("#business-type");
const transactions = document.querySelector("#transactions");
const people = document.querySelector("#people");
const transactionsOutput = document.querySelector("#transactions-output");
const peopleOutput = document.querySelector("#people-output");
const estimateTotal = document.querySelector("#estimate-total");
const estimateNote = document.querySelector("#estimate-note");
const estimateCta = document.querySelector("#estimate-cta");
const estimateChecks = document.querySelectorAll(".estimate-form input[type='checkbox']");
const checklist = document.querySelectorAll(".checklist input");
const progressRing = document.querySelector(".progress-ring");
const progressValue = document.querySelector("#progress-value");
const progressMessage = document.querySelector("#progress-message");
const contactForm = document.querySelector("#contact-form");
const dialog = document.querySelector("#summary-dialog");
const summaryText = document.querySelector("#summary-text");
const closeDialog = document.querySelector(".dialog-close");
const copySummary = document.querySelector("#copy-summary");
const canvas = document.querySelector("#ledger-canvas");
const ctx = canvas ? canvas.getContext("2d") : null;

let selectedService = localStorage.getItem("selectedService") || "Not selected";
let animationFrame;

const formatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

function updateHeader() {
  header.dataset.scrolled = String(window.scrollY > 24);
}

function toggleNav() {
  const isOpen = primaryNav.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", String(isOpen));
}

function closeNav() {
  primaryNav.classList.remove("open");
  navToggle.setAttribute("aria-expanded", "false");
}

function filterServices(event) {
  const filter = event.currentTarget.dataset.filter;
  filterButtons.forEach((button) => button.classList.toggle("active", button === event.currentTarget));
  serviceCards.forEach((card) => {
    card.hidden = filter !== "all" && card.dataset.category !== filter;
  });
}

function calculateEstimate() {
  const typeRates = {
    solo: 190,
    service: 280,
    retail: 390,
    multi: 560,
  };
  const checked = [...estimateChecks].filter((input) => input.checked).map((input) => input.value);
  const base = typeRates[businessType.value];
  const transactionCost = Number(transactions.value) * 1.25;
  const peopleCost = Number(people.value) * 8;
  const addOns =
    (checked.includes("tax") ? 95 : 0) +
    (checked.includes("payroll") ? 120 : 0) +
    (checked.includes("cleanup") ? 180 : 0);
  const low = Math.round((base + transactionCost + peopleCost + addOns) / 25) * 25;
  const high = low + (checked.includes("cleanup") ? 225 : 150);

  transactionsOutput.value = transactions.value;
  peopleOutput.value = people.value;
  estimateTotal.textContent = `${formatter.format(low)} - ${formatter.format(high)}`;
  localStorage.setItem("estimateRange", estimateTotal.textContent);
  estimateNote.textContent = checked.includes("cleanup")
    ? "Includes extra time for catch-up cleanup before monthly reporting settles into a rhythm."
    : "A steady monthly bookkeeping engagement with light advisory support.";
}

function addServiceToEstimate(event) {
  selectedService = event.currentTarget.dataset.service;
  localStorage.setItem("selectedService", selectedService);
  window.location.href = "estimate.html";
}

function updateProgress() {
  const completed = [...checklist].filter((input) => input.checked).length;
  const percent = Math.round((completed / checklist.length) * 100);
  progressRing.style.setProperty("--progress", percent);
  progressValue.textContent = `${percent}%`;
  const messages = [
    "Start with last year's return so the team can spot changes quickly.",
    "Good start. Add income forms next so nothing waits on third-party paperwork.",
    "Halfway there. Reconciled accounts make review faster and cleaner.",
    "Almost ready. Confirm estimates and unusual deductions before the call.",
    "Ready for review. This is the tidy version accountants dream about.",
  ];
  progressMessage.textContent = messages[Math.min(completed, messages.length - 1)];
}

async function submitContact(event) {
  event.preventDefault();
  const data = new FormData(contactForm);
  const estimate = localStorage.getItem("estimateRange") || "Not calculated yet";
  const payload = {
    name: data.get("name"),
    email: data.get("email"),
    need: data.get("need"),
    notes: data.get("notes") || "No extra notes yet.",
    selectedService,
    estimateRange: estimate,
  };

  try {
    const response = await fetch("/api/consultations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "The request could not be saved.");
    }

    summaryText.textContent = `${payload.name} is interested in ${payload.need}. Selected service: ${payload.selectedService}. Current estimated monthly range: ${payload.estimateRange}. Notes: ${payload.notes} Saved request ID: ${result.consultation.id}.`;
  } catch (error) {
    summaryText.textContent = `${payload.name} is interested in ${payload.need}. Selected service: ${payload.selectedService}. Current estimated monthly range: ${payload.estimateRange}. Notes: ${payload.notes} The backend did not save this yet: ${error.message}`;
  }

  dialog.showModal();
}

async function copyConsultationSummary() {
  try {
    await navigator.clipboard.writeText(summaryText.textContent);
    copySummary.textContent = "Copied";
  } catch {
    copySummary.textContent = "Select text above";
  }
  setTimeout(() => {
    copySummary.textContent = "Copy summary";
  }, 1400);
}

function resizeCanvas() {
  if (!canvas || !ctx) return;
  const ratio = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.round(rect.width * ratio);
  canvas.height = Math.round(rect.height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function drawLedgerScene(time = 0) {
  if (!canvas || !ctx) return;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#0d4029";
  ctx.fillRect(0, 0, width, height);

  const drift = (time / 45) % 80;
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 1;
  for (let x = -80; x < width + 80; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x + drift, 0);
    ctx.lineTo(x + drift - 220, height);
    ctx.stroke();
  }
  for (let y = 70; y < height; y += 70) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y + Math.sin(time / 900 + y) * 10);
    ctx.stroke();
  }

  const panelWidth = Math.min(560, width * 0.44);
  const panelHeight = Math.min(380, height * 0.42);
  const panelX = Math.max(width - panelWidth - 60, width * 0.46);
  const panelY = Math.max(130, height * 0.19);

  ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
  roundRect(panelX, panelY, panelWidth, panelHeight, 8);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.stroke();

  const bars = [0.38, 0.56, 0.45, 0.72, 0.62, 0.84];
  bars.forEach((bar, index) => {
    const barWidth = 34;
    const gap = 22;
    const x = panelX + 44 + index * (barWidth + gap);
    const barHeight = panelHeight * bar * (0.92 + Math.sin(time / 700 + index) * 0.04);
    ctx.fillStyle = index % 2 ? "rgba(255,255,255,0.92)" : "rgba(24,132,86,0.88)";
    roundRect(x, panelY + panelHeight - barHeight - 40, barWidth, barHeight, 6);
    ctx.fill();
  });

  ctx.strokeStyle = "rgba(255,255,255,0.68)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const x = panelX + 44 + i * ((panelWidth - 88) / 7);
    const y = panelY + 90 + Math.sin(time / 620 + i * 0.9) * 24 + i * 13;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.fillStyle = "rgba(255,255,255,0.7)";
  for (let i = 0; i < 6; i += 1) {
    roundRect(panelX + panelWidth - 180, panelY + 38 + i * 34, 112 + i * 4, 8, 4);
    ctx.fill();
  }

  animationFrame = requestAnimationFrame(drawLedgerScene);
}

function roundRect(x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

window.addEventListener("scroll", updateHeader, { passive: true });
window.addEventListener("resize", () => {
  resizeCanvas();
  cancelAnimationFrame(animationFrame);
  drawLedgerScene();
});
navToggle.addEventListener("click", toggleNav);
primaryNav.addEventListener("click", closeNav);
filterButtons.forEach((button) => button.addEventListener("click", filterServices));
serviceCards.forEach((card) => card.querySelector("button").addEventListener("click", addServiceToEstimate));
[businessType, transactions, people, ...estimateChecks].filter(Boolean).forEach((input) => {
  input.addEventListener("input", calculateEstimate);
  input.addEventListener("change", calculateEstimate);
});
checklist.forEach((input) => input.addEventListener("change", updateProgress));
if (contactForm) contactForm.addEventListener("submit", submitContact);
if (closeDialog) closeDialog.addEventListener("click", () => dialog.close());
if (copySummary) copySummary.addEventListener("click", copyConsultationSummary);

updateHeader();
if (estimateCta && selectedService !== "Not selected") estimateCta.textContent = `Use ${selectedService}`;
if (estimateTotal) calculateEstimate();
if (progressRing) updateProgress();
resizeCanvas();
drawLedgerScene();
