/**
 * ============================================================
 * LRU CACHE  —  Phase 4 DSA
 * ============================================================
 * Least-Recently-Used cache using:
 *   - Doubly Linked List  (O(1) add/remove at any node)
 *   - HashMap (Map)       (O(1) lookup by key)
 *
 * Combined: O(1) get, O(1) put, O(1) eviction.
 *
 * CV note: "LRU cache with doubly-linked list + hashmap for
 *           O(1) get/put and automatic capacity eviction."
 * ============================================================
 */

"use strict";

// ─────────────────────────────────────────────────────────────
// Doubly Linked List Node
// ─────────────────────────────────────────────────────────────
class DLLNode {
  constructor(key, value) {
    this.key   = key;
    this.value = value;
    this.prev  = null;
    this.next  = null;
  }
}

// ─────────────────────────────────────────────────────────────
// LRU Cache
// ─────────────────────────────────────────────────────────────
class LRUCache {
  /**
   * @param {number} capacity — max entries before eviction
   */
  constructor(capacity = 20) {
    this.capacity = capacity;
    this._map     = new Map(); // key → DLLNode

    // Sentinel head & tail — avoid null checks
    this._head = new DLLNode(null, null); // most-recently-used end
    this._tail = new DLLNode(null, null); // least-recently-used end
    this._head.next = this._tail;
    this._tail.prev = this._head;

    // Stats
    this.hits   = 0;
    this.misses = 0;
    this.totalRequests = 0;
  }

  // ── Public API ───────────────────────────────────────────────

  /** O(1) — get value, moves node to MRU end */
  get(key) {
    this.totalRequests++;
    const node = this._map.get(key);
    if (!node) { this.misses++; return null; }
    this.hits++;
    this._moveToFront(node);
    return node.value;
  }

  /** O(1) — put/update; evicts LRU if over capacity */
  put(key, value) {
    const existing = this._map.get(key);
    if (existing) {
      existing.value = value;
      this._moveToFront(existing);
      return;
    }

    const node = new DLLNode(key, value);
    this._map.set(key, node);
    this._insertFront(node);

    if (this._map.size > this.capacity) {
      const lru = this._removeTail();
      this._map.delete(lru.key);
    }
  }

  /** O(1) — check without updating recency */
  has(key) { return this._map.has(key); }

  /** Evict a specific key */
  delete(key) {
    const node = this._map.get(key);
    if (!node) return false;
    this._removeNode(node);
    this._map.delete(key);
    return true;
  }

  get size()     { return this._map.size; }
  get hitRate()  { return this.totalRequests ? (this.hits / this.totalRequests * 100).toFixed(1) : "0.0"; }

  /** Return all cached entries (MRU → LRU order) */
  entries() {
    const result = [];
    let cur = this._head.next;
    while (cur !== this._tail) {
      result.push({ key: cur.key, value: cur.value });
      cur = cur.next;
    }
    return result;
  }

  resetStats() { this.hits = 0; this.misses = 0; this.totalRequests = 0; }
  clear()      { this._map.clear(); this._head.next = this._tail; this._tail.prev = this._head; }

  // ── DLL helpers ──────────────────────────────────────────────

  _insertFront(node) {
    node.prev = this._head;
    node.next = this._head.next;
    this._head.next.prev = node;
    this._head.next = node;
  }

  _removeNode(node) {
    node.prev.next = node.next;
    node.next.prev = node.prev;
  }

  _moveToFront(node) {
    this._removeNode(node);
    this._insertFront(node);
  }

  _removeTail() {
    const lru = this._tail.prev;
    this._removeNode(lru);
    return lru;
  }
}

window.LRUCache = LRUCache;
