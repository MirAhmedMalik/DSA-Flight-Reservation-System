# AeroBook — Full-Stack Flight Reservation System

AeroBook is a production-styled airline booking platform powered by **10 pure Data Structures & Algorithms (DSA)** running across a **Node.js + Express + SQLite (`better-sqlite3`)** backend and a **vanilla HTML/CSS/JavaScript** glassmorphic interface with real-time Server-Sent Events (SSE).

---

## Key Features

- **Real-Time Seat Locking & Live Sync (SSE):** 5-minute server-side mutex holds with live countdown rings, automatic expiry cleanup, and instant cross-browser seat lock updates via Server-Sent Events.
- **Flight Search & Fare Calendar:** Round-trip / one-way search across **33 cities** and **5,796+ seeded flights**, cabin classes (Economy / Business / First), passenger steppers (Adults / Children / Infants), multi-filter sidebar (price slider, stops, airline, departure window), and a 14-day interactive Price Calendar.
- **Dijkstra Multi-Leg Route Explorer:** Animated SVG world route map projecting real airport coordinates (`lat`/`lon`), computing cheapest or fastest multi-leg itineraries backed by a server-side O(1) LRU Cache.
- **FIFO Waitlist & LIFO Undo Cancellation:** Joining a waitlist on held/booked seats queues travelers in strict FIFO order; cancelling a booking pops/undoes via a LIFO stack, refunds the fare, frees the seat, and wakes the next waitlisted traveler with a live alert.
- **3-Step Checkout & Printable E-Ticket:** One passenger form per seat (separate name, passport and contact for each traveler), wallet-or-card payment, validation, interactive demo payment card UI (never stored in DB), confirmed boarding pass with QR code graphic, and clean Print / PDF layout.
- **Authentication, Saved Flights & Admin Console:** JWT authentication in `httpOnly` cookies (`bcrypt` password hashing), protected My Bookings & Saved Flights, and a role-based Admin Operations Console (flight CRUD, user management, booking cancel & refund, CSV export, platform analytics). Admins land on the console after sign-in; travelers never see it and the API returns `403` for them.
- **Wallet & Refunds:** Cancelled bookings and cancelled flights refund instantly into an in-app wallet with a full ledger. Spend it at checkout (fully or partly), or add demo funds.
- **Flight Status Alerts:** When an admin marks a flight delayed, rescheduled or cancelled, every booked traveler gets a bell notification. Cancelling a flight auto-cancels and refunds all of its bookings.
- **Price Alerts:** Set a target fare on any saved flight and get notified when the fare drops to it.
- **Smart Seat Picker:** Choose Window / Aisle / Extra legroom plus a party size; a Sliding Window scans the seat matrix for the best contiguous block and can hold it in one click.
- **Admin Audit Log:** Every flight create/edit/delete, booking cancellation, role change and user deletion is recorded with the acting admin and a timestamp (CSV export included).
- **Add to Calendar:** download any booking as an `.ics` file from My Bookings.
- **Graceful Offline Mode & Theme Support:** Dark/Light mode (`color-scheme` aware) and automatic offline detection so local DSA exploration keeps working if the backend is offline.

---

## Screenshots

> Start the app locally (`http://localhost:3000`) to preview these screens:
>
> - **Hero & Floating Search:** Full-bleed sky hero with glassmorphic search bar, 14-day fare calendar, filters, and HD photography for all 33 global destinations.
> - **Interactive Flight Cabin:** Aircraft banner (`Airbus A320`, `Boeing 777`, `Private Jet`), 2D seat grid with hover/focus tooltips, 5-minute countdown ring, Sliding Window adjacent finder, and live `Uint32Array` hex bitmask panel.
> - **Animated Dijkstra Route Map:** World projection SVG map with animated flight arcs and live server LRU Cache inspector.
> - **E-Ticket Boarding Pass & Admin Console:** Printable boarding pass with QR code and full flight/booking management tables.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Vanilla HTML5, CSS3 (Custom Properties, Glassmorphism, Grid/Flexbox), Vanilla ES6+ JS, Google Fonts (`Inter`, `Poppins`, `JetBrains Mono`), Lucide Icons |
| **Backend** | Node.js, Express 4, SQLite (`better-sqlite3`), Server-Sent Events (`text/event-stream`) |
| **Security** | `bcrypt` password hashing, `jsonwebtoken` (`httpOnly` cookies), `helmet` CSP headers, `cors`, `express-rate-limit`, SQLite prepared statements |
| **Shared DSA Core** | Pure zero-DOM dual-runtime modules in `/js/dsa/` executed by both Node.js and the browser |

---

## Data Structures & Algorithms (DSA) Reference

| Algorithm / Structure | Where Used | Time / Space Complexity | Source |
| :--- | :--- | :--- | :--- |
| **Binary Search** | Fast-forwarding 5,796+ chronologically sorted flights to target date start index | `O(log N)` | [`js/dsa/flight-schedule.js`](js/dsa/flight-schedule.js) |
| **Min-Heap (Priority Queue)** | Ranking flight search results by Cheapest, Fastest, or Earliest | `O(K log K)` | [`js/dsa/flight-schedule.js`](js/dsa/flight-schedule.js) |
| **Prefix Trie** | Debounced city, country, and IATA airport code autocomplete | `O(m)` lookup | [`js/dsa/autocomplete-trie.js`](js/dsa/autocomplete-trie.js) |
| **Weighted Graph + Dijkstra** | Shortest/cheapest multi-leg flight paths across 33 hubs & 139 edges | `O((V + E) log V)` | [`js/dsa/route-graph.js`](js/dsa/route-graph.js) |
| **LRU Cache (DLL + HashMap)** | Caching repeated Dijkstra route lookups on server & client | `O(1)` get / put / evict | [`js/dsa/lru-cache.js`](js/dsa/lru-cache.js) |
| **2D Matrix + HashMap + Bitmask** | Cabin seat layout, `O(1)` seat lookup, `Uint32Array` 2-bit-per-seat packing | `O(1)` read / write | [`js/dsa/seat-matrix.js`](js/dsa/seat-matrix.js) |
| **Sliding Window** | Finding `N` contiguous available seats in a row across aisle gaps | `O(R × C)` | [`js/dsa/sliding-window.js`](js/dsa/sliding-window.js) |
| **Mutex TTL LockManager** | Server & client 5-minute seat hold timers with auto-expiry | `O(1)` lock / unlock | [`js/dsa/mutex-lock.js`](js/dsa/mutex-lock.js) |
| **FIFO Waitlist Queue** | Per-seat waitlist queue promoting the first joiner on expiry/cancel | `O(1)` enqueue | [`js/dsa/waitlist-queue.js`](js/dsa/waitlist-queue.js) |
| **LIFO Undo Stack** | Recording bookings and executing stack-based cancellation & refund | `O(1)` push / pop | [`js/dsa/booking-stack.js`](js/dsa/booking-stack.js) |

---

## API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server uptime and indexed flight count |
| `POST` | `/api/auth/signup` | Public | Register account (`bcrypt` hash + `httpOnly` JWT cookie) |
| `POST` | `/api/auth/login` | Public | Authenticate user and set `httpOnly` JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear session cookie |
| `GET` | `/api/auth/me` | Optional | Current authenticated user profile |
| `GET` | `/api/flights/cities` | Public | List all 33 cities with coordinates & HD photos |
| `GET` | `/api/flights/search` | Optional | Binary Search + Min-Heap search, filters, return leg, price calendar |
| `GET` | `/api/flights/price-calendar` | Public | Lowest fare per day across 14 days |
| `GET` | `/api/flights/routes` | Public | Server-side Dijkstra + LRU Cache multi-leg itinerary |
| `GET` | `/api/flights/favorites/list` | User | List user's saved favorite flights |
| `POST` | `/api/flights/:id/favorite` | User | Toggle saved favorite flight |
| `GET` | `/api/flights/:id` | Optional | Single flight details & live seat availability |
| `GET` | `/api/seats/events` | Optional | Server-Sent Events (`text/event-stream`) live seat updates |
| `GET` | `/api/seats/:flightId` | Optional | Full seat matrix, active holds, and waitlist counts |
| `POST` | `/api/seats/hold` | User | Acquire 5-minute server mutex lock on a seat |
| `POST` | `/api/seats/release` | User | Release held seat and wake next FIFO waitlist user |
| `POST` | `/api/seats/waitlist/join` | User | Join FIFO waitlist for a held or booked seat |
| `DELETE` | `/api/seats/waitlist/leave` | User | Leave FIFO waitlist |
| `GET` | `/api/seats/waitlist/:flightId` | Optional | View active waitlist queues |
| `GET` | `/api/seats/notifications` | User | Fetch waitlist promotion notifications |
| `GET` | `/api/wallet` | User | Wallet balance and recent ledger |
| `POST` | `/api/wallet/topup` | User | Add demo funds ($5–$5,000) |
| `GET` | `/api/flights/alerts/list` | User | Your price alerts |
| `POST` | `/api/flights/:id/alert` | User | Set / update a target-price alert |
| `DELETE` | `/api/flights/:id/alert` | User | Remove a price alert |
| `GET` | `/api/bookings` | User | List user's bookings (LIFO newest-first) |
| `POST` | `/api/bookings` | User | Confirm held seats: `passengers[]` (one per seat), optional `useWallet` |
| `POST` | `/api/bookings/:id/cancel` | User | LIFO undo booking, refund to wallet, free seat, promote waitlist |
| `GET` | `/api/admin/stats` | Admin | Platform totals and live server DSA metrics |
| `GET` | `/api/admin/flights` | Admin | Paginated & searchable flight inventory |
| `POST` | `/api/admin/flights` | Admin | Create flight and re-index server `FlightDatabase` |
| `PUT` | `/api/admin/flights/:id` | Admin | Update flight schedule, fare, aircraft, or status |
| `DELETE` | `/api/admin/flights/:id` | Admin | Delete flight from SQLite & re-index |
| `GET` | `/api/admin/bookings` | Admin | View all traveler bookings across platform (cancel via `POST /api/bookings/:id/cancel`) |
| `GET` | `/api/admin/audit` | Admin | Latest 200 audit-log entries (`?q=` to filter) |
| `GET` | `/api/admin/users` | Admin | List accounts with booking counts and total spent |
| `PUT` | `/api/admin/users/:id/role` | Admin | Promote / demote a user (not yourself) |
| `DELETE` | `/api/admin/users/:id` | Admin | Delete a user with no active bookings (not yourself) |

---

## How to Run Locally

```bash
cd backend
npm install
npm start
```

Then open **http://localhost:3000** in your browser.

> On first startup, SQLite (`backend/db/aerobook.db`) is automatically initialized and seeded with all **33 cities**, **5,796 flights**, and demo accounts. To manually re-seed cleanly at any time, run `npm run seed` inside `/backend`.

### Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@aerobook.com` | `Admin@123` |
| **Traveler** | `demo@aerobook.com` | `Demo@123` |

*(You can also click the 1-click **Traveler Demo** or **Admin Demo** buttons inside the Sign In modal.)*

---

## Folder Structure

```text
DSA-Flight-Reservation-System/
├── index.html                  # Semantic SPA shell, hero, views & native <dialog> modals
├── README.md                   # Documentation
├── css/
│   └── main.css                # Dark/Light design tokens, glassmorphism, print & responsive CSS
├── js/
│   ├── api.js                  # Fetch API client, cookie auth, offline detector & SSE client
│   ├── dsa/                    # Pure zero-DOM dual-runtime Data Structures & Algorithms
│   │   ├── autocomplete-trie.js
│   │   ├── booking-stack.js
│   │   ├── database-sim.js
│   │   ├── flight-schedule.js
│   │   ├── lru-cache.js
│   │   ├── mutex-lock.js
│   │   ├── route-graph.js
│   │   ├── seat-matrix.js
│   │   ├── sliding-window.js
│   │   └── waitlist-queue.js
│   └── ui/                     # Modular UI screen controllers
│       ├── admin-view.js
│       ├── auth-view.js
│       ├── booking-view.js
│       ├── dashboard-view.js
│       ├── flight-search-view.js
│       ├── seatmap-view.js
│       └── wallet-view.js      # Wallet, ledger & price-alert dialogs
└── backend/
    ├── server.js               # Express app, Helmet CSP, CORS, rate limiters & static serving
    ├── package.json
    ├── .env.example
    ├── db/
    │   ├── database.js         # SQLite setup, server DSA singletons, SSE hub & TTL cleanup timer
    │   ├── schema.sql          # Relational schema & indexes
    │   └── seed.js             # Seeds 33 cities, 5,796+ flights, and demo accounts
    ├── services/
    │   └── core.js             # Shared logic: notifications, audit trail, wallet ledger, cancellation, price alerts
    ├── middleware/
    │   ├── auth.js             # JWT cookie verification & RBAC guards
    │   └── errorHandler.js     # Centralized JSON error & 404 handling
    └── routes/
        ├── admin.js
        ├── auth.js
        ├── bookings.js
        ├── flights.js
        ├── seats.js
        └── wallet.js
```
