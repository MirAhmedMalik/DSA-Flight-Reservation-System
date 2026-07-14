/**
 * ============================================================
 * PHASE 2 DSA: Sliding Window (Adjacent Seats)
 * ============================================================
 * Algorithm to find contiguous blocks of available seats for
 * families/groups. The trick is maintaining the window across
 * null values (aisles) without causing a logical break.
 * ============================================================
 */

"use strict";

class SeatLocator {
  /**
   * @param {SeatEngine} engine - The initialized SeatEngine instance
   */
  constructor(engine) {
    this.engine = engine;
  }

  /**
   * Finds the first block of exactly `count` adjacent available seats.
   * Adjacent seats MUST be in the same row.
   * Aisles (`null` cells) are counted as "adjacent" physically (you can talk across them)
   * but they don't count towards the required number of seats.
   * 
   * @param {number} count - number of seats needed
   * @returns {string[]} - Array of matching seat IDs or empty array
   */
  findAdjacentSeats(count) {
    const layout = this.engine.presetMeta.layout; // 2D array of strings and nulls
    const hashMap = this.engine.hashMap;

    // Scan row by row
    for (let r = 0; r < layout.length; r++) {
      const row = layout[r];
      let windowStart = 0;
      let validSeatsInWindow = [];

      for (let c = 0; c < row.length; c++) {
        const seatID = row[c];

        if (seatID === null) {
          // It's an aisle. Physically adjacent, so we don't break the window,
          // but we don't add it to our valid count either.
          continue;
        }

        const status = hashMap.get(seatID)?.status;
        
        if (status === SEAT_STATUS.AVAILABLE) {
          // Seat is free! Add to sliding window
          validSeatsInWindow.push(seatID);
          
          if (validSeatsInWindow.length === count) {
            return validSeatsInWindow; // Boom! Found them.
          }
        } else {
          // Seat is NOT available (booked, locked, selected).
          // ── SLIDING WINDOW BREAKS ──
          // We must reset the window to look for a completely new contiguous block.
          validSeatsInWindow = [];
          windowStart = c + 1;
        }
      }
    }

    return []; // No contiguous block found in the entire plane
  }
}

window.SeatLocator = SeatLocator;
