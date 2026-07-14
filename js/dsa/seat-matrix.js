/**
 * ============================================================
 * SEAT MAP ENGINE  —  Phase 1 DSA Showcase
 * ============================================================
 *  Data Structures used:
 *    1. SeatMatrix   — 2D Array / Matrix  (rows × cols, null = aisle)
 *    2. SeatHashMap  — Hash Map  (seatID → seat metadata, O(1) access)
 *    3. BitmaskStore — Bitmask   (Uint32Array, 1 bit per seat per row)
 * ============================================================
 */

"use strict";

// ─────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────
const SEAT_STATUS = Object.freeze({
  AVAILABLE: 0,
  SELECTED:  1,
  BOOKED:    2,
  LOCKED:    3,  // Phase 3 — held by a user with a countdown timer
});

// ─────────────────────────────────────────────────────────────
// 1. SEAT MATRIX  (2D Array)
// ─────────────────────────────────────────────────────────────
/**
 * Represents the physical layout of seats as a 2D array.
 * null  → spacer cell (aisle gap, no seat)
 * str   → seatID string  e.g. "A-3"
 */
class SeatMatrix {
  /**
   * @param {Array<Array<string|null>>} layout  — 2D array produced by a preset
   */
  constructor(layout) {
    this.grid = layout;               // 2D array  [row][col]
    this.rows = layout.length;
    this.cols = layout[0].length;
  }

  /** Return grid cell at [r][c] — null means aisle */
  get(r, c) {
    return this.grid[r][c];
  }

  /** Iterate every non-null cell */
  forEach(cb) {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const cell = this.grid[r][c];
        if (cell !== null) cb(cell, r, c);
      }
    }
  }
}

// ─────────────────────────────────────────────────────────────
// 2. SEAT HASH MAP  (ES6 Map — O(1) average lookup)
// ─────────────────────────────────────────────────────────────
/**
 * Maps seatID → { status, row, col, price, label }
 * All seat state mutations go through this map so we have
 * a single source of truth at O(1) read/write.
 */
class SeatHashMap {
  constructor() {
    this._map = new Map();
  }

  /** Register a seat */
  register(seatID, row, col, price, label) {
    this._map.set(seatID, {
      id: seatID,
      status: SEAT_STATUS.AVAILABLE,
      row,
      col,
      price,
      label,
    });
  }

  /** O(1) lookup */
  get(seatID) {
    return this._map.get(seatID);
  }

  /** Update status of a seat */
  setStatus(seatID, status) {
    const seat = this._map.get(seatID);
    if (seat) seat.status = status;
  }

  /** Return all seats as an iterable */
  values() {
    return this._map.values();
  }

  /** Count of all registered seats */
  get size() {
    return this._map.size;
  }

  /** Seats with a given status */
  byStatus(status) {
    return [...this._map.values()].filter((s) => s.status === status);
  }

  /** Debug: serialize to plain object */
  toDebugObject() {
    const obj = {};
    this._map.forEach((v, k) => {
      obj[k] = v.status;
    });
    return obj;
  }
}

// ─────────────────────────────────────────────────────────────
// 3. BITMASK STORE  (Uint32Array — compact binary packing)
// ─────────────────────────────────────────────────────────────
/**
 * Packs seat status into 32-bit integers.
 * Each row uses two Uint32 words (max 16 seats/row with 2 bits each).
 *
 * Encoding per seat slot (2 bits):
 *   00 → AVAILABLE
 *   01 → SELECTED
 *   10 → BOOKED
 *
 * Layout in memory: data[rowIndex * WORDS_PER_ROW + wordIndex]
 */
class BitmaskStore {
  static BITS_PER_SEAT = 2;
  static SEATS_PER_WORD = 16; // 32 bits / 2 bits per seat
  static WORDS_PER_ROW = 2;   // supports up to 32 seats per row

  constructor(rows) {
    this.rows = rows;
    // Allocate contiguous Uint32Array
    this.data = new Uint32Array(rows * BitmaskStore.WORDS_PER_ROW);
  }

  /** Encode (row, col) into [wordIndex, bitOffset] within that row's words */
  _locate(col) {
    const wordIdx = Math.floor(col / BitmaskStore.SEATS_PER_WORD);
    const bitOffset = (col % BitmaskStore.SEATS_PER_WORD) * BitmaskStore.BITS_PER_SEAT;
    return { wordIdx, bitOffset };
  }

  /** Write 2-bit status for seat at (row, col) */
  set(row, col, status) {
    const base = row * BitmaskStore.WORDS_PER_ROW;
    const { wordIdx, bitOffset } = this._locate(col);
    const mask = 0b11 << bitOffset;
    // Clear old bits then OR in new value
    this.data[base + wordIdx] = (this.data[base + wordIdx] & ~mask) | ((status & 0b11) << bitOffset);
  }

  /** Read 2-bit status for seat at (row, col) */
  get(row, col) {
    const base = row * BitmaskStore.WORDS_PER_ROW;
    const { wordIdx, bitOffset } = this._locate(col);
    return (this.data[base + wordIdx] >> bitOffset) & 0b11;
  }

  /** Return hex string representation of a row's bitmask (both words) */
  rowHex(row) {
    const base = row * BitmaskStore.WORDS_PER_ROW;
    const w0 = this.data[base].toString(16).toUpperCase().padStart(8, "0");
    const w1 = this.data[base + 1].toString(16).toUpperCase().padStart(8, "0");
    return `0x${w1}${w0}`;
  }

  /** Return binary string for a row (first word only for display) */
  rowBinary(row) {
    const base = row * BitmaskStore.WORDS_PER_ROW;
    return this.data[base].toString(2).padStart(32, "0");
  }

  /** Reset entire store */
  clear() {
    this.data.fill(0);
  }
}

// ─────────────────────────────────────────────────────────────
// THEATRE PRESETS
// ─────────────────────────────────────────────────────────────
/**
 * Each preset returns { layout, rowLabels, colCount, pricing }
 * layout: 2D array where null = aisle/gap, string = seatID
 * pricing: { [rowLabel]: price }
 */

const PRESETS = {
  a320: buildA320,
  b777: buildB777,
  private: buildPrivateJet,
};

function buildA320() {
  const ROWS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]; // Row numbers
  const COLS = 7; // 3 seats | aisle | 3 seats (A B C _ D E F)
  const AISLE_AFTER = 3; 

  const pricing = {
    1: 450, 2: 450, 3: 450, // Front rows extra legroom
    10: 500, 11: 500,       // Exit rows
    default: 150
  };

  const layout = [];
  for (const rowNum of ROWS) {
    const rowArr = [];
    let seatChar = 65; // 'A'
    for (let c = 0; c < COLS; c++) {
      if (c === AISLE_AFTER) {
        rowArr.push(null); // aisle gap
        continue;
      }
      rowArr.push(`${rowNum}${String.fromCharCode(seatChar++)}`);
    }
    layout.push(rowArr);
  }

  return {
    name: "Airbus A320 (Economy)",
    icon: "✈️",
    rows: ROWS.length,
    layout,
    pricing,
    seatWidth: 38,
  };
}

function buildB777() {
  const ROWS = [1, 2, 3, 4, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
  const COLS = 12; // 3 | aisle | 4 | aisle | 3
  const AISLES = [3, 8]; 

  const pricing = {
    1: 3500, 2: 3500, 3: 3500, 4: 3500, // Business Class
    default: 800
  };

  const layout = [];
  for (const rowNum of ROWS) {
    const rowArr = [];
    let seatChar = 65; // 'A'
    for (let c = 0; c < COLS; c++) {
      if (AISLES.includes(c)) {
        rowArr.push(null);
        continue;
      }
      // Skip B and I to follow standard aircraft numbering
      if (seatChar === 66 || seatChar === 73) seatChar++; 
      rowArr.push(`${rowNum}${String.fromCharCode(seatChar++)}`);
    }
    layout.push(rowArr);
  }

  return {
    name: "Boeing 777 (Intl)",
    icon: "🛫",
    rows: ROWS.length,
    layout,
    pricing,
    seatWidth: 32,
  };
}

function buildPrivateJet() {
  const ROWS = [1, 2, 3, 4, 5, 6];
  const COLS = 4; // 1 seat | aisle | 2 seats
  const AISLES_AT = [1]; 

  const pricing = {
    default: 12000
  };

  const layout = [];
  for (const rowNum of ROWS) {
    const rowArr = [];
    let seatChar = 65; // 'A'
    for (let c = 0; c < COLS; c++) {
      if (AISLES_AT.includes(c)) {
        rowArr.push(null);
        continue;
      }
      rowArr.push(`V${rowNum}${String.fromCharCode(seatChar++)}`);
    }
    layout.push(rowArr);
  }

  return {
    name: "Private Jet (First Class)",
    icon: "🛩️",
    rows: ROWS.length,
    layout,
    pricing,
    seatWidth: 42,
  };
}

// ─────────────────────────────────────────────────────────────
// SEAT ENGINE  (Orchestrates all 3 DSA structures)
// ─────────────────────────────────────────────────────────────
class SeatEngine {
  constructor(presetKey = "a320") {
    this.load(presetKey);
  }

  load(presetKey) {
    if (!PRESETS[presetKey]) throw new Error(`Unknown preset: ${presetKey}`);

    const preset = PRESETS[presetKey]();
    this.presetKey = presetKey;
    this.presetMeta = { name: preset.name, icon: preset.icon, seatWidth: preset.seatWidth };

    // 1. Build 2D Matrix
    this.matrix = new SeatMatrix(preset.layout);

    // 2. Build HashMap
    this.hashMap = new SeatHashMap();

    // 3. Build Bitmask (num rows from matrix)
    this.bitmask = new BitmaskStore(this.matrix.rows);

    // Populate HashMap from Matrix
    const colCount = this.matrix.cols;
    this.matrix.forEach((seatID, r, c) => {
      // Determine row from regex (digits before letter)
      const match = seatID.match(/\d+/);
      const rowNum = match ? parseInt(match[0], 10) : "default";
      const price = preset.pricing[rowNum] ?? preset.pricing.default ?? 10;
      this.hashMap.register(seatID, r, c, price, seatID);
    });

    this.selectedIDs = new Set();
  }

  // ── Public API ──────────────────────────────────────────────

  /** Toggle a seat between AVAILABLE and SELECTED */
  toggleSelect(seatID) {
    const seat = this.hashMap.get(seatID);
    if (!seat || seat.status === SEAT_STATUS.BOOKED) return false;

    if (seat.status === SEAT_STATUS.SELECTED) {
      this._setSeatStatus(seatID, SEAT_STATUS.AVAILABLE);
      this.selectedIDs.delete(seatID);
    } else {
      this._setSeatStatus(seatID, SEAT_STATUS.SELECTED);
      this.selectedIDs.add(seatID);
    }
    return true;
  }

  /** Confirm booking — lock all selected seats as BOOKED */
  bookSelected() {
    if (this.selectedIDs.size === 0) return [];
    const booked = [...this.selectedIDs];
    booked.forEach((id) => this._setSeatStatus(id, SEAT_STATUS.BOOKED));
    this.selectedIDs.clear();
    return booked;
  }

  /** Get status of a single seat (O(1)) */
  getStatus(seatID) {
    return this.hashMap.get(seatID)?.status ?? -1;
  }

  /** Get price of a single seat (O(1)) */
  getPrice(seatID) {
    return this.hashMap.get(seatID)?.price ?? 0;
  }

  /** Total price of currently selected seats */
  get selectedTotal() {
    let total = 0;
    this.selectedIDs.forEach((id) => (total += this.getPrice(id)));
    return total;
  }

  /** Bitmask hex for a matrix row */
  rowHex(r) {
    return this.bitmask.rowHex(r);
  }

  /** Bitmask binary string for a matrix row (first word) */
  rowBinary(r) {
    return this.bitmask.rowBinary(r);
  }

  /** Stats object for the debug panel */
  get stats() {
    const available = this.hashMap.byStatus(SEAT_STATUS.AVAILABLE).length;
    const selected = this.selectedIDs.size;
    const booked = this.hashMap.byStatus(SEAT_STATUS.BOOKED).length;
    return { total: this.hashMap.size, available, selected, booked };
  }

  // ── Private ─────────────────────────────────────────────────
  _setSeatStatus(seatID, status) {
    const seat = this.hashMap.get(seatID);
    if (!seat) return;
    this.hashMap.setStatus(seatID, status);
    this.bitmask.set(seat.row, seat.col, status);
  }
}

// ─────────────────────────────────────────────────────────────
// EXPORTS (global for browser, no bundler needed)
// ─────────────────────────────────────────────────────────────
window.SeatEngine = SeatEngine;
window.SEAT_STATUS = SEAT_STATUS;
window.PRESETS = PRESETS;
