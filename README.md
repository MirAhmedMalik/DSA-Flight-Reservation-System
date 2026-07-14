# AeroBook — Advanced Flight Reservation System ✈️

A fully client-side flight booking engine demonstrating real-world, production-grade applications of Data Structures and Algorithms (DSA). No backends, no databases, no heavy frameworks—just pure, high-performance vanilla JavaScript wrapped in a premium dark-mode interface.

## 🌟 The Algorithms in Action

This project avoids massive O(N) linear scans by strictly adhering to theoretical algorithms:

### 1. Flight Search & Ranking
*   **Binary Search:** Finding flights in a database of 5,000+ scheduled flights is slow. The database natively sorts by departure time, and searches use an O(log N) Binary Search to instantly locate the desired bounds based on date.
*   **Min-Heap (Priority Queue):** Flight query results bypass native sorting mechanisms and are instead bubbled through a strictly enforced Min-Heap tree structure, sorting outputs by cheapest cost, shortest duration, or earliest departure.
*   **Prefix Trie (Autocomplete):** Destination autocompletion is managed by a Trie tree branching character by character. Type "L", "O", "N", and the Trie instantly completes to "London (LHR)" in O(m) time.

### 2. Multi-Leg Route Network
*   **Dijkstra's Algorithm:** Finding routes between unconnected cities on a 30-city graph leverages Dijkstra's shortest-path logic. Exploring all possible layovers yields the mathematically guaranteed cheapest or fastest multi-leg path.
*   **LRU Cache (Doubly-Linked List + Hash Map):** Dijkstra's is heavy. Searching the exact same route twice skips the algorithm entirely and hits an LRU Cache. If the cache hits maximum capacity, the O(1) Linked List gracefully drops the least recently used query.

### 3. Cabin Seating & Waitlists
*   **2D Matrix & Bitmasking:** The Airbus A320, Boeing 777, and Private Jet geometries are instantiated via a multi-dimensional array. Individual seat statuses (Available, Selected, Booked, Held) are memory-packed into highly efficient 32-bit `Uint32Array` integers instead of massive bloated state objects.
*   **Sliding Window Seat Locator:** A dedicated recursive sliding window algorithm evaluates the 2D plane for "Families/Groups", stepping securely across null aisle gaps to find and highlight `N` contiguous valid seats without breaking logic.
*   **Mutex Hold Timers:** Selecting a free seat applies an immediate pseudo-mutex lock with a 5-minute Time-to-Live (TTL) countdown to prevent concurrent collision.
*   **FIFO Waitlist Queue:** Clicking on someone else's locked seat pushes you natively to a FIFO pipeline queue. If their TTL expires, the queue head is auto-dequeued and notified.
*   **LIFO Action Stack:** Completed bookings are persisted to a LIFO (Last-In-First-Out) stack. "Undoing" an action performs an exact O(1) pop operation that refunds the user, tears down the mutex lock, and wakes up the waitlist.

---

## 📂 Architecture & Directory Structure

Cleanly separated concerns to isolate core mathematical algorithms from UI render state.

```text
/css/
  ├── main.css                  # Unified styling map (Grid, Variables, Tab Panes)
/js/
  /dsa/                         # -> Pure Data Structures (Zero DOM interaction)
    ├── autocomplete-trie.js    
    ├── booking-stack.js        
    ├── flight-schedule.js      
    ├── lru-cache.js            
    ├── mutex-lock.js           
    ├── route-graph.js          
    ├── seat-matrix.js          
    ├── sliding-window.js       
    └── waitlist-queue.js       
  /ui/                          # -> UI Controllers (Bridging DSA → DOM)
    ├── booking-view.js         
    ├── dashboard-view.js       
    ├── flight-search-view.js   
    └── seatmap-view.js         
index.html                      # Entry Point
```

## 🚀 How to Run locally

Since AeroBook is serverless and executes instantly against the browser's V8 engine:

1. Clone or download this repository.
2. Double-click `index.html`.
3. Enjoy! (Compatible with Chrome, Safari, Edge, Firefox).

---

> *"Built a fully client-side flight booking engine using bitmask-packed seat states, hash-map O(1) seat lookup, sliding-window adjacent-seat search, mutex-based seat locking with FIFO waitlist, and Dijkstra's algorithm over a weighted airport graph with Trie autocomplete and LRU-cached route search."*
