/**
 * ============================================================
 * PHASE 3 APP  —  Locking, Waitlist & History UI Controller
 * ============================================================
 * Wires LockManager, WaitlistQueue, BookingStack to the DOM.
 * Extends Phase 1 seat map with:
 *   - 5-min seat lock on click + live countdown badges
 *   - Waitlist join/leave + auto-promotion toast
 *   - Booking history table with per-row undo
 *   - Confirmation modal
 * ============================================================
 */

"use strict";

// ─────────────────────────────────────────────────────────────
// Instances (shared with phase4-app.js via window)
// ─────────────────────────────────────────────────────────────
const lockMgr    = new LockManager();
const waitlistQ  = new WaitlistQueue();
const bookStack  = new BookingStack();

// Expose for dashboard
window.lockMgr   = lockMgr;
window.waitlistQ = waitlistQ;
window.bookStack = bookStack;

// Current simulated user
const CURRENT_USER = "You";

// ─────────────────────────────────────────────────────────────
// Hook into Phase 1 seat click  (override handleSeatClick)
// ─────────────────────────────────────────────────────────────
// We monkey-patch after Phase 1 wires up, replacing
// the global handleSeatClick reference used internally.
// Phase 1's engine.js toggleSelect still drives status.

window.__phase3SeatClick = function (seatID) {
  const seat = window.__p1Engine?.hashMap?.get(seatID);
  if (!seat) return;

  const status = seat.status;

  // ── AVAILABLE → lock it ─────────────────────────────────
  if (status === SEAT_STATUS.AVAILABLE) {
    const locked = lockMgr.lock(seatID, CURRENT_USER);
    if (locked) {
      window.__p1Engine._setSeatStatus(seatID, 3); // LOCKED
      _updateSeatEl(seatID);
      _refreshCountdownBadge(seatID);
      p3UpdateSidebar();
      p3UpdateWaitlistTab();
    }
    return;
  }

  // ── LOCKED by current user → unlock / deselect ──────────
  if (status === 3 && lockMgr.getHolder(seatID) === CURRENT_USER) {
    lockMgr.unlock(seatID, CURRENT_USER);
    window.__p1Engine._setSeatStatus(seatID, SEAT_STATUS.AVAILABLE);
    _removeBadge(seatID);
    _updateSeatEl(seatID);
    p3UpdateSidebar();
    p3UpdateWaitlistTab();
    return;
  }

  // ── LOCKED by another (simulated) or BOOKED → join waitlist
  if (status === 3 || status === SEAT_STATUS.BOOKED) {
    const pos = waitlistQ.enqueue(seatID, CURRENT_USER + "_" + Date.now(), CURRENT_USER);
    p3Toast(`📋 Added to waitlist for ${seatID} — Position #${pos}`, "info");
    p3UpdateWaitlistTab();
    return;
  }
};

// ─────────────────────────────────────────────────────────────
// LockManager callbacks
// ─────────────────────────────────────────────────────────────
lockMgr.onExpire = (seatID) => {
  window.__p1Engine?._setSeatStatus(seatID, SEAT_STATUS.AVAILABLE);
  _removeBadge(seatID);
  _updateSeatEl(seatID);
  p3Toast(`⏰ Lock on ${seatID} expired — seat released`, "warn");

  // Auto-promote waitlist
  const next = waitlistQ.dequeue(seatID);
  if (next) {
    p3Toast(`🎉 ${next.name}: you're next for ${seatID}! Lock it now.`, "success");
    p3UpdateWaitlistTab();
  }
  p3UpdateSidebar();
};

lockMgr.onTick = () => {
  // Refresh all countdown badges
  lockMgr.getLockedSeats().forEach(_refreshCountdownBadge);
};

lockMgr.onRelease = (seatID) => {
  // Promote next in waitlist if someone is waiting
  const next = waitlistQ.peek(seatID);
  if (next) {
    p3Toast(`🔔 ${seatID} is available — ${next.name}, grab it!`, "success");
  }
};

// ─────────────────────────────────────────────────────────────
// Book Now — Phase 3 & 5 override
// ─────────────────────────────────────────────────────────────
window.__pendingBookSeats = [];

window.__phase3BookSelected = function () {
  const lockedByMe = lockMgr.getLockedSeats().filter(
    (id) => lockMgr.getHolder(id) === CURRENT_USER
  );

  if (lockedByMe.length === 0) {
    p3Toast("No seats held. Click a seat first to lock it.", "warn");
    return;
  }

  // Phase 5: Prompt traveler data instead of silent booking
  window.__pendingBookSeats = lockedByMe;
  document.getElementById("modal-traveler").classList.add("open");
};

function _confirmTravelerBooking() {
  const name = document.getElementById("trav-name").value.trim();
  const email = document.getElementById("trav-email").value.trim();
  const pass = document.getElementById("trav-pass").value.trim();

  if (!name || !email) {
    p3Toast("Full Name and Email are required.", "warn");
    return;
  }

  const currentPlane = window.__p1Engine?.preset || "unknown";

  window.__pendingBookSeats.forEach((seatID) => {
    // 1. Release Lock
    lockMgr.unlock(seatID, CURRENT_USER);
    // 2. Set Seat Status
    window.__p1Engine._setSeatStatus(seatID, SEAT_STATUS.BOOKED);
    _removeBadge(seatID);
    _updateSeatEl(seatID);

    // 3. Save Traveler to Database
    const seat  = window.__p1Engine.hashMap.get(seatID);
    window.DB?.bookPassenger(currentPlane, seatID, { name, email, passport: pass });

    // 4. Record to stack (Use name instead of CURRENT_USER)
    const entry = bookStack.record("BOOK", seatID, name, seat?.price ?? 0, { 
      flight: currentPlane, email, passport: pass 
    });
    
    p3Toast(`✅ ${seatID} booked for ${name}! Ref: ${entry.id}`, "success");
  });

  // Close modal and cleanup
  document.getElementById("modal-traveler").classList.remove("open");
  window.__pendingBookSeats = [];
  document.getElementById("trav-name").value = "";
  document.getElementById("trav-email").value = "";
  document.getElementById("trav-pass").value = "";

  p3UpdateSidebar();
  p3UpdateHistoryTab();
  p3UpdateWaitlistTab();
}

// ─────────────────────────────────────────────────────────────
// DOM helpers
// ─────────────────────────────────────────────────────────────
function _updateSeatEl(seatID) {
  const el = document.getElementById(`seat-${seatID}`);
  if (!el) return;
  const status = window.__p1Engine?.hashMap?.get(seatID)?.status ?? 0;
  const cls    = status === 3 ? "locked" : _p1StatusClass(status);
  el.className = `seat ${cls}`;
}

function _p1StatusClass(status) {
  switch (status) {
    case 1:  return "selected";
    case 2:  return "booked";
    case 3:  return "locked";
    default: return "available";
  }
}

function _refreshCountdownBadge(seatID) {
  const el = document.getElementById(`seat-${seatID}`);
  if (!el) return;

  let badge = el.querySelector(".countdown-badge");
  const remaining = lockMgr.getRemainingMs(seatID);

  if (remaining <= 0) {
    badge?.remove();
    return;
  }

  if (!badge) {
    badge = document.createElement("span");
    badge.className = "countdown-badge";
    el.appendChild(badge);
  }
  badge.textContent = lockMgr.getCountdownStr(seatID);
}

function _removeBadge(seatID) {
  document.getElementById(`seat-${seatID}`)
    ?.querySelector(".countdown-badge")?.remove();
}

// ─────────────────────────────────────────────────────────────
// Sidebar: Phase 3 stats
// ─────────────────────────────────────────────────────────────
function p3UpdateSidebar() {
  const locked  = lockMgr.getLockedSeats().filter(
    (id) => lockMgr.getHolder(id) === CURRENT_USER
  );
  const booked  = bookStack.getActive();
  const revenue = bookStack.totalRevenue;

  _setText("p3-locked-count",  locked.length);
  _setText("p3-booked-count",  booked.length);
  _setText("p3-revenue",       `$${revenue.toFixed(2)}`);
  _setText("p3-waitlist-total", waitlistQ.totalSize);

  // Locked seat chips refresh
  const $chips = document.getElementById("p3-locked-chips");
  if ($chips) {
    $chips.innerHTML = "";
    if (locked.length === 0) {
      $chips.innerHTML = `<span class="chip-empty">No seats held</span>`;
    } else {
      locked.forEach((id) => {
        const chip = document.createElement("span");
        chip.className = "chip chip-locked";
        chip.textContent = `${id} [${lockMgr.getCountdownStr(id)}]`;
        $chips.appendChild(chip);
      });
    }
  }
}

// ─────────────────────────────────────────────────────────────
// History Tab
// ─────────────────────────────────────────────────────────────
function p3UpdateHistoryTab() {
  const $tbody = document.getElementById("history-tbody");
  if (!$tbody) return;
  $tbody.innerHTML = "";

  const history = bookStack.getAll();
  if (history.length === 0) {
    $tbody.innerHTML = `<tr><td colspan="6" class="table-empty">No bookings yet</td></tr>`;
    return;
  }

  history.forEach((entry) => {
    const tr = document.createElement("tr");
    tr.className = entry.type === "CANCEL" ? "row-cancelled" : "";

    const time = new Date(entry.timestamp).toLocaleTimeString();
    const badge = entry.type === "BOOK"
      ? `<span class="status-badge badge-booked">BOOKED</span>`
      : `<span class="status-badge badge-cancelled">CANCELLED</span>`;

    const cancelBtn = entry.type === "BOOK"
      ? `<button class="btn-cancel-row" data-id="${entry.id}" data-seat="${entry.seatID}">Cancel</button>`
      : `—`;

    const passengerName = entry.userId || "Unknown";

    tr.innerHTML = `
      <td class="td-mono">${entry.id}</td>
      <td class="td-mono">${entry.seatID}<br><span style="font-size:0.7em;color:var(--text-muted);">${passengerName}</span></td>
      <td>${badge}</td>
      <td>$${entry.price.toFixed(2)}</td>
      <td>${time}</td>
      <td>${cancelBtn}</td>
    `;
    $tbody.appendChild(tr);
  });

  // Wire cancel buttons
  $tbody.querySelectorAll(".btn-cancel-row").forEach((btn) => {
    btn.addEventListener("click", () => {
      _openModal(btn.dataset.id, btn.dataset.seat);
    });
  });
}

// ─────────────────────────────────────────────────────────────
// Waitlist Tab
// ─────────────────────────────────────────────────────────────
function p3UpdateWaitlistTab() {
  const $list = document.getElementById("waitlist-content");
  if (!$list) return;
  $list.innerHTML = "";

  const seats = waitlistQ.getActiveSeatIDs();
  if (seats.length === 0) {
    $list.innerHTML = `<div class="wl-empty">🎉 No active waitlists</div>`;
    return;
  }

  seats.forEach((seatID) => {
    const queue = waitlistQ.getQueue(seatID);
    const section = document.createElement("div");
    section.className = "wl-seat-section";
    section.innerHTML = `<div class="wl-seat-title">Seat ${seatID}</div>`;

    queue.forEach((entry, idx) => {
      const item = document.createElement("div");
      item.className = "wl-entry";
      item.innerHTML = `
        <span class="wl-position">#${idx + 1}</span>
        <span class="wl-name">${entry.name}</span>
        <span class="wl-time">${_timeAgo(entry.joinedAt)}</span>
        <button class="wl-remove" data-user="${entry.userId}" data-seat="${seatID}">✕</button>
      `;
      section.appendChild(item);
    });
    $list.appendChild(section);
  });

  // Wire remove buttons
  $list.querySelectorAll(".wl-remove").forEach((btn) => {
    btn.addEventListener("click", () => {
      waitlistQ.removeUser(btn.dataset.user, btn.dataset.seat);
      p3UpdateWaitlistTab();
      p3UpdateSidebar();
      p3Toast(`Removed from waitlist for ${btn.dataset.seat}`, "info");
    });
  });
}

// ─────────────────────────────────────────────────────────────
// Confirmation Modal
// ─────────────────────────────────────────────────────────────
let _pendingCancelId   = null;
let _pendingCancelSeat = null;

function _openModal(bookingId, seatID) {
  _pendingCancelId   = bookingId;
  _pendingCancelSeat = seatID;
  _setText("modal-seat-id", seatID);
  _setText("modal-booking-id", bookingId);
  document.getElementById("modal-confirm").classList.add("open");
}

function _closeModal() {
  _pendingCancelId   = null;
  _pendingCancelSeat = null;
  document.getElementById("modal-confirm").classList.remove("open");
}

function _confirmCancel() {
  if (!_pendingCancelId) return;
  const entry = bookStack.undoById(_pendingCancelId);
  if (entry) {
    window.__p1Engine?._setSeatStatus(entry.seatID, SEAT_STATUS.AVAILABLE);
    _updateSeatEl(entry.seatID);
    p3Toast(`↩ ${entry.seatID} booking cancelled`, "warn");

    // Promote waitlist
    const next = waitlistQ.dequeue(entry.seatID);
    if (next) {
      p3Toast(`🔔 ${next.name} — ${entry.seatID} is now free!`, "success");
    }
    p3UpdateSidebar();
    p3UpdateHistoryTab();
    p3UpdateWaitlistTab();
    // Update Phase 4 dashboard stats if available
    window.__p4UpdateDashboard?.();
  }
  _closeModal();
}

// ─────────────────────────────────────────────────────────────
// Toast (Phase 3 enhanced — typed)
// ─────────────────────────────────────────────────────────────
function p3Toast(msg, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.innerHTML = msg;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}
window.p3Toast = p3Toast;

// ─────────────────────────────────────────────────────────────
// Utility
// ─────────────────────────────────────────────────────────────
function _setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function _timeAgo(ts) {
  const sec = Math.floor((Date.now() - ts) / 1000);
  if (sec < 60)  return `${sec}s ago`;
  return `${Math.floor(sec / 60)}m ago`;
}

// ─────────────────────────────────────────────────────────────
// Boot (called after DOM is ready by index.html inline script)
// ─────────────────────────────────────────────────────────────
window.phase3Boot = function (p1Engine) {
  window.__p1Engine = p1Engine;

  // Wire Phase 3 Confirm Modal buttons
  document.getElementById("modal-cancel-btn") ?.addEventListener("click", _closeModal);
  document.getElementById("modal-confirm-btn")?.addEventListener("click", _confirmCancel);
  document.getElementById("modal-backdrop")   ?.addEventListener("click", _closeModal);

  // Wire Phase 5 Traveler Modal hooks
  document.getElementById("modal-trav-cancel")?.addEventListener("click", () => {
    document.getElementById("modal-traveler").classList.remove("open");
  });
  document.getElementById("modal-trav-confirm")?.addEventListener("click", _confirmTravelerBooking);
  document.getElementById("modal-traveler-backdrop")?.addEventListener("click", () => {
    document.getElementById("modal-traveler").classList.remove("open");
  });

  // Wire Book Now (Phase 3 override)
  const bookBtn = document.getElementById("btn-book");
  if (bookBtn) {
    bookBtn.replaceWith(bookBtn.cloneNode(true)); // remove phase1 listener
    document.getElementById("btn-book").addEventListener("click", window.__phase3BookSelected);
  }

  // Wire Reset to also clear Phase 3 state
  const origReset = window.handleReset;
  window.handleReset = function () {
    lockMgr.clear();
    waitlistQ.clear();
    document.querySelectorAll(".countdown-badge").forEach((b) => b.remove());
    if (origReset) origReset();
    p3UpdateSidebar();
    p3UpdateHistoryTab();
    p3UpdateWaitlistTab();
  };

  // Patch seat click
  window.handleSeatClick = window.__phase3SeatClick;

  // Initial renders
  p3UpdateSidebar();
  p3UpdateHistoryTab();
  p3UpdateWaitlistTab();
};
