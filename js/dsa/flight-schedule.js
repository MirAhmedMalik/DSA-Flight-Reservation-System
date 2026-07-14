/**
 * ============================================================
 * PHASE 2 DSA: Flight Search & Scheduling Engine
 * ============================================================
 * Simulates a massive flight database to demonstrate:
 *   1. Custom Comparator Sorting (by price, duration, departure)
 *   2. Binary Search (O(log N) fast lookup by timestamp)
 *   3. Min-Heap Priority Queue (ranking cheapest/fastest flights)
 * ============================================================
 */

"use strict";

// ─────────────────────────────────────────────────────────────
// 1. Min-Heap (Priority Queue)
// ─────────────────────────────────────────────────────────────
class MinHeap {
  constructor(comparator) {
    this.heap = [];
    // comparator(a, b) should return negative if a < b (a bubbles up)
    this.comparator = comparator;
  }

  insert(val) {
    this.heap.push(val);
    this._bubbleUp(this.heap.length - 1);
  }

  pop() {
    if (this.heap.length === 0) return null;
    if (this.heap.length === 1) return this.heap.pop();
    const min = this.heap[0];
    this.heap[0] = this.heap.pop();
    this._sinkDown(0);
    return min;
  }

  peek() {
    return this.heap.length > 0 ? this.heap[0] : null;
  }

  get size() {
    return this.heap.length;
  }

  // Convert entire heap to sorted array (destructively pops elements)
  toSortedArray() {
    const result = [];
    while (this.size > 0) result.push(this.pop());
    return result;
  }

  _bubbleUp(idx) {
    const node = this.heap[idx];
    while (idx > 0) {
      const parentIdx = Math.floor((idx - 1) / 2);
      const parent = this.heap[parentIdx];
      if (this.comparator(node, parent) >= 0) break;
      this.heap[parentIdx] = node;
      this.heap[idx] = parent;
      idx = parentIdx;
    }
  }

  _sinkDown(idx) {
    const length = this.heap.length;
    const node = this.heap[idx];
    while (true) {
      let leftIdx = 2 * idx + 1;
      let rightIdx = 2 * idx + 2;
      let left, right;
      let swapIdx = null;

      if (leftIdx < length) {
        left = this.heap[leftIdx];
        if (this.comparator(left, node) < 0) swapIdx = leftIdx;
      }
      if (rightIdx < length) {
        right = this.heap[rightIdx];
        if (
          (swapIdx === null && this.comparator(right, node) < 0) ||
          (swapIdx !== null && this.comparator(right, left) < 0)
        ) {
          swapIdx = rightIdx;
        }
      }

      if (swapIdx === null) break;
      this.heap[idx] = this.heap[swapIdx];
      this.heap[swapIdx] = node;
      idx = swapIdx;
    }
  }
}

// ─────────────────────────────────────────────────────────────
// 2. Flight Schedule Generator & Manager
// ─────────────────────────────────────────────────────────────
class FlightDatabase {
  constructor() {
    // 1. Check local DB for existing generated routes
    const existing = window.DB?.getFlights();
    if (existing && existing.length > 0) {
      this.flights = existing;
    } else {
      // 2. Generate and store
      this.flights = []; // Master list, will be sorted by departure time
      this._generateMockSchedule();
      window.DB?.saveFlights(this.flights);
    }
  }

  /**
   * Generates ~5,000 mock flights for the next 7 days based on our real ROUTES dataset
   */
  _generateMockSchedule() {
    if (!window.ROUTES || !window.AIRPORTS) {
      console.warn("Missing graph.js data. Phase 4 must load before Phase 2.");
      return;
    }

    const now = new Date();
    // Start generating flights from 12 hours ago up to 7 days in the future
    const startMs = now.getTime() - 12 * 60 * 60 * 1000; 

    // Generate flights
    for (let day = 0; day < 7; day++) {
      window.ROUTES.forEach(([from, to, basePrice, baseDuration], index) => {
        // Create 2-4 daily flights per route
        const flightsPerDay = 2 + (index % 3); 
        for (let f = 0; f < flightsPerDay; f++) {
          const hoursOffset = (f * (24 / flightsPerDay)) + (Math.random() * 2 - 1); // rough staggering
          const departureTime = startMs + (day * 24 * 60 * 60 * 1000) + (hoursOffset * 60 * 60 * 1000);
          
          // Randomize exactly which plane type is flown to integrate natively with phase 1 presets
          const planeVariants = ["a320", "b777", "private"];
          const planeModel = planeVariants[Math.floor(Math.random() * planeVariants.length)];
          
          // Slight randomization for realism
          const duration = baseDuration + Math.floor(Math.random() * 30 - 15);
          const price = Math.round(basePrice * (0.8 + Math.random() * 0.5)); 

          this.flights.push({
            id: `FL-${from}-${to}-${Math.floor(Math.random() * 10000)}`,
            from,
            to,
            departureTime: new Date(departureTime).getTime(), // stored as integer ms for easy comparison
            arrivalTime: new Date(departureTime).getTime() + (duration * 60 * 1000),
            duration,
            price,
            planeModel
          });
        }
      });
    }

    /* CUSTOM COMPARATOR: Sort master DB chronologically by departure */
    this.flights.sort((a, b) => a.departureTime - b.departureTime);
  }

  /**
   * BINARY SEARCH (O(log N))
   * Finds the first flight index that departs on or strictly AFTER the given timestamp.
   * Standard linear search would take O(N).
   */
  _findFirstFlightAfter(timestampMs) {
    let low = 0;
    let high = this.flights.length - 1;
    let resultIdx = this.flights.length; // Default to out-of-bounds

    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      if (this.flights[mid].departureTime >= timestampMs) {
        resultIdx = mid;   // Possibly the answer
        high = mid - 1;    // But look left for an even earlier one
      } else {
        low = mid + 1;     // Look right
      }
    }
    return resultIdx;
  }

  /**
   * Search API mapping User Request -> Filter -> Heap Rank
   */
  search(from, to, dateObj, sortBy = "price") {
    // 1. Binary Search to fast-forward exact start index
    const searchStartMs = dateObj.getTime();
    const startIndex = this._findFirstFlightAfter(searchStartMs);

    // Only search the next 48 hours from the exact date
    const searchEndMs = searchStartMs + (48 * 60 * 60 * 1000);

    // 2. Define Custom Comparator for Min-Heap based on UI requested Sort
    let comparator;
    if (sortBy === "price") {
      comparator = (a, b) => a.price - b.price; // Lowest price bubbles to top
    } else if (sortBy === "duration") {
      comparator = (a, b) => a.duration - b.duration; // Shortest flight bubbles to top
    } else { // "departure"
      comparator = (a, b) => a.departureTime - b.departureTime; // Earliest departure bubbles to top
    }

    // 3. Populate Min-Heap with matching flights
    const heap = new MinHeap(comparator);
    
    // We only iterate starting from the O(log N) binary search index
    for (let i = startIndex; i < this.flights.length; i++) {
        const flight = this.flights[i];
        
        // Stop early if we exceeded our 48-hour window! (Huge O(N) saver)
        if (flight.departureTime > searchEndMs) break;

        // Filter bounds
        if (flight.from === from && flight.to === to) {
            heap.insert(flight);
        }
    }

    // 4. Resolve Heap to Sorted Array
    return heap.toSortedArray();
  }
}

window.FlightDatabase = FlightDatabase;
