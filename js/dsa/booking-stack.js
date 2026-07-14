/**
 * ============================================================
 * BOOKING STACK  —  Phase 3 DSA: Undo History Stack
 * ============================================================
 * Array used as a LIFO stack.
 * Each entry = one booking action that can be undone.
 *
 * CV note: "Stack-based booking history with O(1) undo"
 * ============================================================
 */

"use strict";

class BookingStack {
  constructor() {
    /**
     * _stack: Array of BookingRecord (LIFO)
     * BookingRecord = {
     *   id        : string (UUID-lite),
     *   type      : "BOOK" | "CANCEL",
     *   seatID    : string,
     *   userId    : string,
     *   price     : number,
     *   timestamp : number,
     *   meta      : any
     * }
     */
    this._stack  = window.DB?.getHistory() || [];
    this._nextId = this._stack.length > 0 
      ? Math.max(...this._stack.map(e => parseInt(e.id.split('-')[1]))) + 1 
      : 1;
  }

  // ── Public API ───────────────────────────────────────────────

  /** Push a new booking record onto the stack — O(1) */
  record(type, seatID, userId, price, meta = {}) {
    const entry = {
      id       : `BK-${String(this._nextId++).padStart(4, "0")}`,
      type,
      seatID,
      userId,
      price,
      timestamp: Date.now(),
      meta,
    };
    this._stack.push(entry);
    window.DB?.saveHistory(this._stack);
    return entry;
  }

  /** Undo the most recent action — pop from stack O(1) */
  undoLast() {
    const entry = this._stack.pop() ?? null;
    window.DB?.saveHistory(this._stack);
    return entry;
  }

  /** Peek at the top without removing — O(1) */
  peek() {
    return this._stack.at(-1) ?? null;
  }

  /**
   * Cancel a specific booking by ID (not necessarily the top).
   * O(n) scan — acceptable for booking history sizes.
   * Returns the removed entry or null.
   */
  undoById(id) {
    const idx = this._stack.findLastIndex((e) => e.id === id);
    if (idx === -1) return null;
    const [entry] = this._stack.splice(idx, 1);
    // Push a CANCEL record so history is complete
    this._stack.push({
      id       : `BK-${String(this._nextId++).padStart(4, "0")}`,
      type     : "CANCEL",
      seatID   : entry.seatID,
      userId   : entry.userId,
      price    : entry.price,
      timestamp: Date.now(),
      meta     : { cancelledId: entry.id },
    });
    window.DB?.saveHistory(this._stack);
    return entry;
  }

  /** All records, newest-first */
  getAll() {
    return [...this._stack].reverse();
  }

  /** Only BOOK actions (not yet cancelled) */
  getActive() {
    const cancelledIds = new Set(
      this._stack
        .filter((e) => e.type === "CANCEL" && e.meta?.cancelledId)
        .map((e) => e.meta.cancelledId)
    );
    return this._stack
      .filter((e) => e.type === "BOOK" && !cancelledIds.has(e.id))
      .reverse();
  }

  /** Total revenue from active bookings */
  get totalRevenue() {
    return this.getActive().reduce((s, e) => s + e.price, 0);
  }

  get size() { return this._stack.length; }

  clear() {
    this._stack  = [];
    this._nextId = 1;
    window.DB?.saveHistory(this._stack);
  }
}

window.BookingStack = BookingStack;
