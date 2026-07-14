/**
 * ============================================================
 * SEAT MAP APP  —  UI Controller
 * ============================================================
 * Connects engine.js to the DOM.
 * No framework — pure vanilla JS.
 * ============================================================
 */

"use strict";

// ─────────────────────────────────────────────────────────────
// 1. Initialize Engine (Phase 1 core)
// ─────────────────────────────────────────────────────────────
const engine = new SeatEngine("a320");
window.engine = engine; // Expose strictly for debug/console

// ─────────────────────────────────────────────────────────────
// DOM References (resolved once after DOMContentLoaded)
// ─────────────────────────────────────────────────────────────
let $grid, $rowLabels, $chips, $selectedCount, $bookedCount, $priceValue,
    $btnBook, $toastContainer, $bitmaskRows, $matrixMini,
    $hmTotal, $hmAvail, $hmSelected, $hmBooked;

// ─────────────────────────────────────────────────────────────
// Render — build the seat grid from engine matrix
// ─────────────────────────────────────────────────────────────
function renderGrid() {
  const matrix = engine.matrix;
  const preset = engine.presetMeta;

  // Clear
  $grid.innerHTML = "";
  $rowLabels.innerHTML = "";

  // For each matrix row
  for (let r = 0; r < matrix.rows; r++) {
    // Row label (derived from first non-null seatID in row)
    let rowName = "";
    for (let c = 0; c < matrix.cols; c++) {
      const cell = matrix.get(r, c);
      if (cell) { rowName = cell.split("-")[0]; break; }
    }
    const labelEl = document.createElement("div");
    labelEl.className = "row-label";
    labelEl.textContent = rowName;
    $rowLabels.appendChild(labelEl);

    // Seat row
    const rowEl = document.createElement("div");
    rowEl.className = "seat-row";
    rowEl.dataset.row = r;

    for (let c = 0; c < matrix.cols; c++) {
      const cell = matrix.get(r, c);
      if (cell === null) {
        // Aisle spacer
        const aisle = document.createElement("div");
        aisle.className = "seat-aisle";
        rowEl.appendChild(aisle);
        continue;
      }

      const seat = engine.hashMap.get(cell);
      const el = document.createElement("button");
      el.className = `seat ${statusClass(seat.status)}`;
      el.id = `seat-${cell}`;
      el.dataset.seatId = cell;
      el.setAttribute("aria-label", `Seat ${cell} — $${seat.price}`);
      el.title = `${cell}  ·  $${seat.price}`;
      el.textContent = cell.split("-")[1]; // col number

      el.addEventListener("click", () => handleSeatClick(cell));
      rowEl.appendChild(el);
    }

    $grid.appendChild(rowEl);
  }

  updateSidebar();
  updateDSAPanel();
}

// ─────────────────────────────────────────────────────────────
// Seat Click Handler
// ─────────────────────────────────────────────────────────────
function handleSeatClick(seatID) {
  const changed = engine.toggleSelect(seatID);
  if (!changed) return;

  const seat = engine.hashMap.get(seatID);
  const el = document.getElementById(`seat-${seatID}`);
  if (!el) return;

  el.className = `seat ${statusClass(seat.status)}`;
  updateSidebar();
  updateDSAPanel();
}

// ─────────────────────────────────────────────────────────────
// Book Button
// ─────────────────────────────────────────────────────────────
function handleBook() {
  const booked = engine.bookSelected();
  if (booked.length === 0) return;

  booked.forEach((id) => {
    const el = document.getElementById(`seat-${id}`);
    if (el) {
      el.className = "seat booked";
      el.classList.add("just-booked");
      el.addEventListener("animationend", () => el.classList.remove("just-booked"));
    }
  });

  showToast(`✅ ${booked.length} seat${booked.length > 1 ? "s" : ""} booked successfully!`);
  updateSidebar();
  updateDSAPanel();
}

// ─────────────────────────────────────────────────────────────
// Sidebar updater
// ─────────────────────────────────────────────────────────────
function updateSidebar() {
  const stats = engine.stats;
  const total = engine.selectedTotal;

  $selectedCount.textContent = stats.selected;
  $bookedCount.textContent   = stats.booked;
  $priceValue.innerHTML      = `<span>$</span>${total.toFixed(2)}`;
  $btnBook.disabled          = stats.selected === 0;

  // Chips
  $chips.innerHTML = "";
  if (stats.selected === 0) {
    const empty = document.createElement("span");
    empty.className = "chip-empty";
    empty.textContent = "No seats selected";
    $chips.appendChild(empty);
  } else {
    engine.selectedIDs.forEach((id) => {
      const chip = document.createElement("span");
      chip.className = "chip";
      chip.textContent = id;
      $chips.appendChild(chip);
    });
  }
}

// ─────────────────────────────────────────────────────────────
// DSA Panel updater
// ─────────────────────────────────────────────────────────────
function updateDSAPanel() {
  const matrix = engine.matrix;
  const stats  = engine.stats;

  // ── Matrix Mini Map ──────────────────────────────────────
  $matrixMini.innerHTML = "";
  $matrixMini.style.gridTemplateColumns = `repeat(${matrix.cols}, 1fr)`;

  for (let r = 0; r < matrix.rows; r++) {
    const rowEl = document.createElement("div");
    rowEl.className = "matrix-mini-row";
    for (let c = 0; c < matrix.cols; c++) {
      const cell = matrix.get(r, c);
      const dot  = document.createElement("div");
      if (cell === null) {
        dot.className = "matrix-mini-cell aisle";
      } else {
        const s = engine.getStatus(cell);
        dot.className = `matrix-mini-cell ${statusClass(s)}`;
      }
      rowEl.appendChild(dot);
    }
    $matrixMini.appendChild(rowEl);
  }

  // ── Bitmask Rows ─────────────────────────────────────────
  $bitmaskRows.innerHTML = "";
  for (let r = 0; r < matrix.rows; r++) {
    let rowName = "";
    for (let c = 0; c < matrix.cols; c++) {
      const cell = matrix.get(r, c);
      if (cell) { rowName = cell.split("-")[0]; break; }
    }
    const rowDiv = document.createElement("div");
    rowDiv.className = "bitmask-row";

    const idSpan = document.createElement("span");
    idSpan.className = "bitmask-row-id";
    idSpan.textContent = rowName;

    const hexSpan = document.createElement("span");
    hexSpan.className = "bitmask-hex";
    hexSpan.textContent = engine.rowHex(r);

    rowDiv.appendChild(idSpan);
    rowDiv.appendChild(hexSpan);
    $bitmaskRows.appendChild(rowDiv);
  }

  // ── HashMap Stats ────────────────────────────────────────
  $hmTotal.textContent    = stats.total;
  $hmAvail.textContent    = stats.available;
  $hmSelected.textContent = stats.selected;
  $hmBooked.textContent   = stats.booked;
}

// ─────────────────────────────────────────────────────────────
// 4. Preset Switching
// ─────────────────────────────────────────────────────────────
document.querySelectorAll(".preset-btn").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    document
      .querySelectorAll(".preset-btn")
      .forEach((b) => b.classList.remove("active"));
    e.target.classList.add("active");

    const preset = e.target.dataset.preset;
    engine.load(preset);
    renderGrid();

    // Update cockpit text
    const label = document.getElementById("screen-label");
    if (preset === "a320") label.textContent = "— ✈️ Airbus A320 —";
    else if (preset === "b777") label.textContent = "— 🛫 Boeing 777 —";
    else if (preset === "private") label.textContent = "— 🛩️ Private Jet —";

    // Phase 3 reset hook
    if (window.handleReset) window.handleReset();
  });
});

// ─────────────────────────────────────────────────────────────
// Reset
// ─────────────────────────────────────────────────────────────
function handleReset() {
  switchPreset(engine.presetKey);
  showToast("🔄 Layout reset");
}

// ─────────────────────────────────────────────────────────────
// Toast
// ─────────────────────────────────────────────────────────────
function showToast(msg) {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.innerHTML = msg;
  $toastContainer.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────
function statusClass(status) {
  switch (status) {
    case SEAT_STATUS.SELECTED:  return "selected";
    case SEAT_STATUS.BOOKED:    return "booked";
    default:                    return "available";
  }
}

// ─────────────────────────────────────────────────────────────
// Boot
// ─────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  // Resolve DOM refs
  $grid          = document.getElementById("seat-grid");
  $rowLabels     = document.getElementById("row-labels");
  $chips         = document.getElementById("selected-chips");
  $selectedCount = document.getElementById("stat-selected");
  $bookedCount   = document.getElementById("stat-booked");
  $priceValue    = document.getElementById("price-value");
  $btnBook       = document.getElementById("btn-book");
  $toastContainer= document.getElementById("toast-container");
  $bitmaskRows   = document.getElementById("bitmask-rows");
  $matrixMini    = document.getElementById("matrix-mini");
  $hmTotal       = document.getElementById("hm-total");
  $hmAvail       = document.getElementById("hm-avail");
  $hmSelected    = document.getElementById("hm-selected");
  $hmBooked      = document.getElementById("hm-booked");

  // Wire preset buttons
  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchPreset(btn.dataset.preset));
  });

  // Wire book / reset
  document.getElementById("btn-book").addEventListener("click", handleBook);
  document.getElementById("btn-reset").addEventListener("click", handleReset);

  // Initial render
  renderGrid();

  // Mark first preset active
  const firstBtn = document.querySelector(".preset-btn");
  if (firstBtn) firstBtn.classList.add("active");

  const meta = engine.presetMeta;
  document.getElementById("screen-label").textContent = `— ${meta.icon} ${meta.name} —`;
});
