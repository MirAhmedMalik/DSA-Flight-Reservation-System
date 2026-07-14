/**
 * ============================================================
 * WAITLIST  —  Phase 3 DSA: FIFO Queue + Priority Queue
 * ============================================================
 * Two structures:
 *  1. WaitlistQueue  — FIFO array-based queue per seat
 *  2. PriorityQueue  — Min-Heap by priority score (VIP, timestamp)
 *
 * CV note: "FIFO waitlist with priority queue promotion"
 * ============================================================
 */

"use strict";

// ─────────────────────────────────────────────────────────────
// 1. WAITLIST QUEUE — FIFO per seat
// ─────────────────────────────────────────────────────────────
class WaitlistQueue {
  constructor() {
    /**
     * queues: Map<seatID, Array<WaitlistEntry>>
     *   WaitlistEntry = { userId, name, seatID, joinedAt, priority }
     * Enqueue → push to tail O(1)
     * Dequeue → shift from head O(n) — acceptable for small queues
     */
    this._queues = new Map();
  }

  // ── Public API ─────────────────────────────────────────────

  /** Add a user to the waitlist for a seat. Returns position (1-indexed). */
  enqueue(seatID, userId, name, priority = 0) {
    if (!this._queues.has(seatID)) this._queues.set(seatID, []);
    const queue = this._queues.get(seatID);

    // Prevent duplicate entries
    if (queue.some((e) => e.userId === userId)) return this.positionOf(userId, seatID);

    queue.push({
      userId,
      name,
      seatID,
      joinedAt: Date.now(),
      priority,
    });
    return queue.length; // position
  }

  /**
   * Remove and return the first (FIFO) entry for a seat.
   * Returns null if empty.
   */
  dequeue(seatID) {
    const queue = this._queues.get(seatID);
    if (!queue || queue.length === 0) return null;
    const entry = queue.shift();
    if (queue.length === 0) this._queues.delete(seatID);
    return entry;
  }

  /** Peek without removing */
  peek(seatID) {
    const queue = this._queues.get(seatID);
    return queue?.[0] ?? null;
  }

  /** Get 1-indexed position of a user in a seat's queue. -1 if not found. */
  positionOf(userId, seatID) {
    const queue = this._queues.get(seatID);
    if (!queue) return -1;
    const idx = queue.findIndex((e) => e.userId === userId);
    return idx === -1 ? -1 : idx + 1;
  }

  /** Remove a specific user from a seat's queue (they left waitlist) */
  removeUser(userId, seatID) {
    const queue = this._queues.get(seatID);
    if (!queue) return false;
    const idx = queue.findIndex((e) => e.userId === userId);
    if (idx === -1) return false;
    queue.splice(idx, 1);
    if (queue.length === 0) this._queues.delete(seatID);
    return true;
  }

  /** Full queue for a seat */
  getQueue(seatID) {
    return [...(this._queues.get(seatID) ?? [])];
  }

  /** All seats with active waitlists */
  getActiveSeatIDs() {
    return [...this._queues.keys()];
  }

  /** Total waitlisted entries across all seats */
  get totalSize() {
    let total = 0;
    this._queues.forEach((q) => (total += q.length));
    return total;
  }

  /** Clear all queues */
  clear() {
    this._queues.clear();
  }
}

// ─────────────────────────────────────────────────────────────
// 2. PRIORITY QUEUE — Min-Heap by (priority DESC, joinedAt ASC)
// ─────────────────────────────────────────────────────────────
/**
 * Min-Heap so the entry with the highest priority (lowest score)
 * bubbles to the top. If equal priority, earliest joiner wins.
 *
 * Used for VIP upgrades or express checkout lanes.
 */
class PriorityQueue {
  constructor() {
    this._heap = []; // root at index 0
  }

  get size() { return this._heap.length; }
  isEmpty()  { return this._heap.length === 0; }

  /** Insert with a priority key (lower = higher priority) */
  insert(entry, priority) {
    this._heap.push({ entry, priority, insertedAt: Date.now() });
    this._heapifyUp(this._heap.length - 1);
  }

  /** Extract the highest-priority entry */
  extractMin() {
    if (this.isEmpty()) return null;
    const min = this._heap[0];
    const last = this._heap.pop();
    if (!this.isEmpty()) {
      this._heap[0] = last;
      this._heapifyDown(0);
    }
    return min.entry;
  }

  peekMin() {
    return this._heap[0]?.entry ?? null;
  }

  // ── Heap helpers ────────────────────────────────────────────

  _compare(a, b) {
    // Lower priority value = higher priority
    if (a.priority !== b.priority) return a.priority - b.priority;
    return a.insertedAt - b.insertedAt; // FIFO tiebreak
  }

  _heapifyUp(i) {
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (this._compare(this._heap[i], this._heap[parent]) < 0) {
        [this._heap[i], this._heap[parent]] = [this._heap[parent], this._heap[i]];
        i = parent;
      } else break;
    }
  }

  _heapifyDown(i) {
    const n = this._heap.length;
    while (true) {
      let smallest = i;
      const l = 2 * i + 1, r = 2 * i + 2;
      if (l < n && this._compare(this._heap[l], this._heap[smallest]) < 0) smallest = l;
      if (r < n && this._compare(this._heap[r], this._heap[smallest]) < 0) smallest = r;
      if (smallest !== i) {
        [this._heap[i], this._heap[smallest]] = [this._heap[smallest], this._heap[i]];
        i = smallest;
      } else break;
    }
  }
}

window.WaitlistQueue  = WaitlistQueue;
window.PriorityQueue  = PriorityQueue;
