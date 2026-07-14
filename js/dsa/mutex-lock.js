/**
 * ============================================================
 * LOCK MANAGER  —  Phase 3 DSA: Mutex-style Seat Locking
 * ============================================================
 * Simulates a distributed mutex per seat.
 * Uses: Map<seatID, LockRecord> for O(1) lookup/set/delete
 *
 * Lock lifecycle:
 *   lock() → seat held for LOCK_DURATION_MS
 *   auto-expires → onExpire callback fired
 *   unlock() → manual release → onRelease callback fired
 *
 * CV note: "Mutex-based seat locking with automatic TTL expiry"
 * ============================================================
 */

"use strict";

class LockManager {
  static DEFAULT_DURATION_MS = 5 * 60 * 1000; // 5 minutes

  constructor() {
    /**
     * locks: Map<seatID, {
     *   holderId : string,
     *   lockedAt : number (epoch ms),
     *   expiresAt: number (epoch ms),
     *   timerId  : number (setInterval handle)
     * }>
     * O(1) average for all map operations.
     */
    this.locks = new Map();

    // Callbacks — set by the UI layer
    this.onExpire  = null; // (seatID) => void
    this.onRelease = null; // (seatID, holderId) => void
    this.onLock    = null; // (seatID, holderId, expiresAt) => void

    // Tick interval: fires every second to push countdown updates
    this._tickInterval = null;
    this.onTick = null; // () => void  — called every second
  }

  // ── Public API ───────────────────────────────────────────────

  /**
   * Acquire lock on seatID for holderId.
   * If already locked by someone else → returns false.
   * If locked by same holder → refreshes TTL.
   */
  lock(seatID, holderId, durationMs = LockManager.DEFAULT_DURATION_MS) {
    const existing = this.locks.get(seatID);

    // Already locked by a different holder
    if (existing && existing.holderId !== holderId) return false;

    // Clear any existing timer
    if (existing) clearTimeout(existing.timerId);

    const now      = Date.now();
    const expiresAt = now + durationMs;

    // Schedule auto-expiry
    const timerId = setTimeout(() => {
      this._expire(seatID);
    }, durationMs);

    this.locks.set(seatID, { holderId, lockedAt: now, expiresAt, timerId });

    if (this.onLock) this.onLock(seatID, holderId, expiresAt);
    this._ensureTick();
    return true;
  }

  /**
   * Manually release a lock.
   * Returns true if lock was held and released.
   */
  unlock(seatID, holderId = null) {
    const lock = this.locks.get(seatID);
    if (!lock) return false;
    if (holderId && lock.holderId !== holderId) return false;

    clearTimeout(lock.timerId);
    this.locks.delete(seatID);

    if (this.onRelease) this.onRelease(seatID, lock.holderId);
    this._maybeStopTick();
    return true;
  }

  /** O(1) — is this seat currently locked? */
  isLocked(seatID) {
    return this.locks.has(seatID);
  }

  /** Return remaining ms for a locked seat, or 0 if not locked */
  getRemainingMs(seatID) {
    const lock = this.locks.get(seatID);
    if (!lock) return 0;
    return Math.max(0, lock.expiresAt - Date.now());
  }

  /** Human-readable "MM:SS" countdown string */
  getCountdownStr(seatID) {
    const ms = this.getRemainingMs(seatID);
    if (ms <= 0) return "00:00";
    const totalSec = Math.ceil(ms / 1000);
    const min      = String(Math.floor(totalSec / 60)).padStart(2, "0");
    const sec      = String(totalSec % 60).padStart(2, "0");
    return `${min}:${sec}`;
  }

  /** Who holds the lock on this seat? */
  getHolder(seatID) {
    return this.locks.get(seatID)?.holderId ?? null;
  }

  /** All currently locked seatIDs */
  getLockedSeats() {
    return [...this.locks.keys()];
  }

  /** Release ALL locks (e.g. on preset switch) */
  clear() {
    this.locks.forEach((lock) => clearTimeout(lock.timerId));
    this.locks.clear();
    this._stopTick();
  }

  // ── Private ──────────────────────────────────────────────────

  _expire(seatID) {
    const lock = this.locks.get(seatID);
    if (!lock) return;
    this.locks.delete(seatID);
    if (this.onExpire) this.onExpire(seatID);
    this._maybeStopTick();
  }

  _ensureTick() {
    if (!this._tickInterval) {
      this._tickInterval = setInterval(() => {
        if (this.onTick) this.onTick();
      }, 1000);
    }
  }

  _maybeStopTick() {
    if (this.locks.size === 0) this._stopTick();
  }

  _stopTick() {
    if (this._tickInterval) {
      clearInterval(this._tickInterval);
      this._tickInterval = null;
    }
  }
}

window.LockManager = LockManager;
