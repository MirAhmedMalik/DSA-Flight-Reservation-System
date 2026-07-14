/**
 * ============================================================
 * PHASE 2 APP — Flight Search & Sliding Window UI Controller
 * ============================================================
 * Acts as the entry point for the user. Allows searching
 * flights, displaying results via Flight Cards, and jumping
 * into the Seat Cabin map with the selected flight context.
 * ============================================================
 */

"use strict";

const flightDB = new FlightDatabase();
window.flightDB = flightDB;

let currentPhase2From = null;
let currentPhase2To   = null;

// The UI instances
let seatLocator = null; // Instantiated after engine is available

function setupPhase2UI() {
  // Autocomplete for Phase 2 Search
  setupAutocomplete("p2-input-from", "p2-dropdown-from", (code) => { currentPhase2From = code; });
  setupAutocomplete("p2-input-to",   "p2-dropdown-to",   (code) => { currentPhase2To   = code; });

  // Date Picker default to today
  const dateInput = document.getElementById("p2-date");
  if (dateInput) {
    dateInput.valueAsDate = new Date();
  }

  // Search Button
  document.getElementById("btn-p2-search")?.addEventListener("click", () => {
    triggerPhase2Search();
  });

  // Sort Radio Buttons
  document.querySelectorAll("input[name='flight-sort']").forEach(radio => {
    radio.addEventListener("change", () => {
      triggerPhase2Search(radio.value);
    });
  });

  // Adjacent Seats button on Cabin map
  document.getElementById("btn-find-adjacent")?.addEventListener("click", () => {
    const count = parseInt(document.getElementById("adjacent-count").value, 10);
    if (!seatLocator) seatLocator = new SeatLocator(window.__p1Engine);
    const seats = seatLocator.findAdjacentSeats(count);

    if (seats.length === 0) {
      p3Toast(`❌ No block of ${count} adjacent seats found!`, "warn");
      return;
    }

    // Highlight them (visually select them)
    // First clear old selections
    const engine = window.__p1Engine;
    engine.hashMap.entries.forEach(seat => {
      if (seat.status === 1) engine._setSeatStatus(seat.id, 0); 
    });

    seats.forEach(seatID => {
      engine._setSeatStatus(seatID, 1); // 1 = SELECTED
    });

    window.renderGrid?.();
    p3Toast(`🎯 Found ${count} adjacent seats!`, "success");
  });
}

function triggerPhase2Search(forceSortBy = null) {
  if (!currentPhase2From || !currentPhase2To) {
    p3Toast?.("Please select both From and To cities", "warn");
    return;
  }
  
  const dateStr = document.getElementById("p2-date").value;
  if (!dateStr) {
    p3Toast?.("Please pick a departure date", "warn");
    return;
  }

  const dateObj = new Date(dateStr);
  const sortBy = forceSortBy || document.querySelector("input[name='flight-sort']:checked").value;

  const t0 = performance.now();
  // 🔥 Search uses Binary Search & Min Heap under the hood
  const results = flightDB.search(currentPhase2From, currentPhase2To, dateObj, sortBy);
  const t1 = performance.now();

  window.__lastPhase2SearchMs = t1 - t0;
  window.p4UpdateDashboard?.(); // Update dashboard metric if loaded

  renderFlightCards(results);
}

function renderFlightCards(flights) {
  const container = document.getElementById("p2-results-container");
  if (!container) return;
  container.innerHTML = "";

  if (flights.length === 0) {
    container.innerHTML = `
      <div class="route-no-result">
        <span class="route-no-icon">🚫</span>
        <p>No flights scheduled for this route on this date.</p>
        <p style="font-size: 0.8rem; opacity: 0.7;">(Try swapping cities or picking today/tomorrow)</p>
      </div>`;
    return;
  }

  flights.forEach(flight => {
    const dTime = new Date(flight.departureTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    const aTime = new Date(flight.arrivalTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    
    // Convert e.g. "a320" to "Airbus A320"
    let planeName = "Airbus A320";
    if (flight.planeModel === "b777") planeName = "Boeing 777";
    if (flight.planeModel === "private") planeName = "Private Jet";

    const card = document.createElement("div");
    card.className = "flight-card";
    card.innerHTML = `
      <div class="fc-left">
        <div class="fc-times">
          <span class="fc-time">${dTime}</span>
          <span class="fc-line">—〇—</span>
          <span class="fc-time">${aTime}</span>
        </div>
        <div class="fc-ports">
          <span>${flight.from}</span>
          <span class="fc-dur">${_fmtDuration(flight.duration)}</span>
          <span>${flight.to}</span>
        </div>
        <div class="fc-meta">🛫 ${flight.id} &nbsp;·&nbsp; ${planeName}</div>
      </div>
      <div class="fc-right">
        <div class="fc-price">$${flight.price}</div>
        <button class="btn-select-flight" data-plane="${flight.planeModel}" data-fid="${flight.id}">Select Seats</button>
      </div>
    `;
    container.appendChild(card);
  });

  // Bind "Select Seats" buttons
  container.querySelectorAll(".btn-select-flight").forEach(btn => {
    btn.addEventListener("click", () => {
      const plane = btn.dataset.plane;
      const fid = btn.dataset.fid;
      
      // Load the preset onto the engine matrix
      window.__p1Engine.load(plane);
      window.renderGrid?.();
      
      // Update the cockpit label
      const label = document.getElementById("screen-label");
      if (plane === "a320") label.textContent = `— ✈️ Airbus A320 (${fid}) —`;
      else if (plane === "b777") label.textContent = `— 🛫 Boeing 777 (${fid}) —`;
      else if (plane === "private") label.textContent = `— 🛩️ Private Jet (${fid}) —`;

      // Navigate to Tab 2 (Flight Cabin)
      document.querySelector(".tab-btn[data-tab='tab-seatmap']").click();
      
      p3Toast(`Loaded cabin geometry for ${fid}`, "success");
    });
  });
}

// Ensure autocomplete from phase 4 works for phase 2.
// We exposed setupAutocomplete in phase4 but load order matters.
// So we wait until fully loaded.
window.addEventListener("DOMContentLoaded", () => {
  setTimeout(() => {
    setupPhase2UI();
  }, 150);
});
