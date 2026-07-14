/**
 * ============================================================
 * ROUTE GRAPH  —  Phase 4 DSA: Graph + Dijkstra's Algorithm
 * ============================================================
 * Adjacency list representation of a city/airport network.
 * Dijkstra's finds the cheapest (or fastest) route between
 * any two cities, supporting multi-leg journeys.
 *
 * CV note: "Modeled multi-leg routes as weighted directed graph
 *           solved with Dijkstra's shortest-path algorithm."
 * ============================================================
 */

"use strict";

// ─────────────────────────────────────────────────────────────
// AIRPORT / CITY DATA  (50 real cities + connections)
// ─────────────────────────────────────────────────────────────
const AIRPORTS = [
  { code: "NYC", name: "New York",      country: "USA",     lat: 40.71, lon: -74.01 },
  { code: "LAX", name: "Los Angeles",   country: "USA",     lat: 34.05, lon: -118.24 },
  { code: "CHI", name: "Chicago",       country: "USA",     lat: 41.88, lon: -87.63 },
  { code: "HOU", name: "Houston",       country: "USA",     lat: 29.76, lon: -95.37 },
  { code: "PHX", name: "Phoenix",       country: "USA",     lat: 33.45, lon: -112.07 },
  { code: "MIA", name: "Miami",         country: "USA",     lat: 25.77, lon: -80.19 },
  { code: "SEA", name: "Seattle",       country: "USA",     lat: 47.61, lon: -122.33 },
  { code: "DEN", name: "Denver",        country: "USA",     lat: 39.74, lon: -104.99 },
  { code: "BOS", name: "Boston",        country: "USA",     lat: 42.36, lon: -71.06 },
  { code: "ATL", name: "Atlanta",       country: "USA",     lat: 33.75, lon: -84.39 },
  { code: "LHR", name: "London",        country: "UK",      lat: 51.51, lon: -0.13 },
  { code: "CDG", name: "Paris",         country: "France",  lat: 48.86, lon: 2.35 },
  { code: "FRA", name: "Frankfurt",     country: "Germany", lat: 50.11, lon: 8.68 },
  { code: "AMS", name: "Amsterdam",     country: "Netherlands", lat: 52.37, lon: 4.90 },
  { code: "MAD", name: "Madrid",        country: "Spain",   lat: 40.42, lon: -3.70 },
  { code: "FCO", name: "Rome",          country: "Italy",   lat: 41.90, lon: 12.50 },
  { code: "IST", name: "Istanbul",      country: "Turkey",  lat: 41.01, lon: 28.95 },
  { code: "DXB", name: "Dubai",         country: "UAE",     lat: 25.20, lon: 55.27 },
  { code: "SIN", name: "Singapore",     country: "Singapore", lat: 1.35, lon: 103.82 },
  { code: "HKG", name: "Hong Kong",     country: "China",   lat: 22.32, lon: 114.17 },
  { code: "NRT", name: "Tokyo",         country: "Japan",   lat: 35.68, lon: 139.69 },
  { code: "SYD", name: "Sydney",        country: "Australia", lat: -33.87, lon: 151.21 },
  { code: "GRU", name: "Sao Paulo",     country: "Brazil",  lat: -23.55, lon: -46.63 },
  { code: "MEX", name: "Mexico City",   country: "Mexico",  lat: 19.43, lon: -99.13 },
  { code: "YYZ", name: "Toronto",       country: "Canada",  lat: 43.65, lon: -79.38 },
  { code: "JNB", name: "Johannesburg",  country: "S. Africa", lat: -26.20, lon: 28.04 },
  { code: "CAI", name: "Cairo",         country: "Egypt",   lat: 30.04, lon: 31.24 },
  { code: "BOM", name: "Mumbai",        country: "India",   lat: 19.08, lon: 72.88 },
  { code: "DEL", name: "Delhi",         country: "India",   lat: 28.61, lon: 77.23 },
  { code: "PEK", name: "Beijing",       country: "China",   lat: 39.91, lon: 116.39 },
  // Pakistan Hubs
  { code: "ISB", name: "Islamabad",     country: "Pakistan",lat: 33.56, lon: 72.83 },
  { code: "KHI", name: "Karachi",       country: "Pakistan",lat: 24.90, lon: 67.16 },
  { code: "LHE", name: "Lahore",        country: "Pakistan",lat: 31.52, lon: 74.40 },
];

// Flight routes: [from, to, price($), durationMin]
const ROUTES = [
  // US domestic
  ["NYC","LAX",280,340], ["LAX","NYC",280,340],
  ["NYC","CHI",150,150], ["CHI","NYC",150,150],
  ["NYC","MIA",130,170], ["MIA","NYC",130,170],
  ["NYC","BOS", 60, 60], ["BOS","NYC", 60, 60],
  ["NYC","ATL",160,160], ["ATL","NYC",160,160],
  ["NYC","HOU",220,245], ["HOU","NYC",220,245],
  ["LAX","SEA",140,165], ["SEA","LAX",140,165],
  ["LAX","DEN",120,165], ["DEN","LAX",120,165],
  ["LAX","PHX", 80,100], ["PHX","LAX", 80,100],
  ["LAX","MIA",260,320], ["MIA","LAX",260,320],
  ["CHI","HOU",180,195], ["HOU","CHI",180,195],
  ["CHI","DEN",150,165], ["DEN","CHI",150,165],
  ["ATL","MIA",110,120], ["MIA","ATL",110,120],
  ["SEA","DEN",130,150], ["DEN","SEA",130,150],
  // US ↔ Canada
  ["NYC","YYZ",120,100], ["YYZ","NYC",120,100],
  ["CHI","YYZ",110, 90], ["YYZ","CHI",110, 90],
  // US ↔ Mexico
  ["NYC","MEX",350,285], ["MEX","NYC",350,285],
  ["HOU","MEX",180,165], ["MEX","HOU",180,165],
  ["LAX","MEX",160,180], ["MEX","LAX",160,180],
  // Trans-Atlantic
  ["NYC","LHR",450,435], ["LHR","NYC",450,435],
  ["NYC","CDG",480,455], ["CDG","NYC",480,455],
  ["NYC","FRA",500,465], ["FRA","NYC",500,465],
  ["BOS","LHR",390,410], ["LHR","BOS",390,410],
  ["MIA","MAD",560,585], ["MAD","MIA",560,585],
  ["ATL","CDG",520,540], ["CDG","ATL",520,540],
  // Europe internal
  ["LHR","CDG",110, 80], ["CDG","LHR",110, 80],
  ["LHR","FRA",120, 95], ["FRA","LHR",120, 95],
  ["LHR","AMS", 85, 70], ["AMS","LHR", 85, 70],
  ["CDG","MAD",130,120], ["MAD","CDG",130,120],
  ["CDG","FCO",145,140], ["FCO","CDG",145,140],
  ["FRA","AMS", 65, 55], ["AMS","FRA", 65, 55],
  ["FRA","IST",180,185], ["IST","FRA",180,185],
  ["FCO","IST",160,165], ["IST","FCO",160,165],
  ["MAD","FCO",120,125], ["FCO","MAD",120,125],
  // Europe ↔ Middle East
  ["LHR","DXB",480,420], ["DXB","LHR",480,420],
  ["FRA","DXB",490,420], ["DXB","FRA",490,420],
  ["IST","DXB",250,235], ["DXB","IST",250,235],
  ["CAI","DXB",180,195], ["DXB","CAI",180,195],
  ["IST","CAI",200,165], ["CAI","IST",200,165],
  // Middle East / Asia
  ["DXB","BOM",230,195], ["BOM","DXB",230,195],
  ["DXB","DEL",240,205], ["DEL","DXB",240,205],
  ["DXB","SIN",380,420], ["SIN","DXB",380,420],
  ["BOM","DEL", 80, 95], ["DEL","BOM", 80, 95],
  ["DEL","PEK",380,360], ["PEK","DEL",380,360],
  // Asia
  ["SIN","HKG",220,230], ["HKG","SIN",220,230],
  ["SIN","NRT",460,390], ["NRT","SIN",460,390],
  ["HKG","NRT",340,280], ["NRT","HKG",340,280],
  ["HKG","PEK",180,165], ["PEK","HKG",180,165],
  ["PEK","NRT",350,210], ["NRT","PEK",350,210],
  ["NRT","SYD",680,600], ["SYD","NRT",680,600],
  ["SIN","SYD",560,480], ["SYD","SIN",560,480],
  // Long-haul
  ["NYC","NRT",850,900], ["NRT","NYC",850,900],
  ["LAX","NRT",700,720], ["NRT","LAX",700,720],
  ["LAX","SYD",820,870], ["SYD","LAX",820,870],
  ["NYC","GRU",550,600], ["GRU","NYC",550,600],
  ["MIA","GRU",480,560], ["GRU","MIA",480,560],
  ["LHR","JNB",680,720], ["JNB","LHR",680,720],
  ["DXB","JNB",420,480], ["JNB","DXB",420,480],
  ["JNB","CAI",380,390], ["CAI","JNB",380,390],
  // Pakistan Connections (International Hubs)
  ["ISB","DXB", 140, 185], ["DXB","ISB", 140, 185],
  ["LHE","DXB", 150, 195], ["DXB","LHE", 150, 195],
  ["KHI","DXB", 110, 130], ["DXB","KHI", 110, 130],
  ["ISB","LHR", 480, 520], ["LHR","ISB", 480, 520], // Direct UK
  ["LHE","LHR", 490, 540], ["LHR","LHE", 490, 540],
  // Pakistan Connections (Regional/Asia)
  ["KHI","IST", 320, 310], ["IST","KHI", 320, 310], // Turkish Airlines route
  ["ISB","PEK", 390, 330], ["PEK","ISB", 390, 330], // China route
  // Pakistan Domestic
  ["ISB","KHI",  85, 120], ["KHI","ISB",  85, 120],
  ["ISB","LHE",  45,  55], ["LHE","ISB",  45,  55],
  ["LHE","KHI",  80, 110], ["KHI","LHE",  80, 110],
];

// ─────────────────────────────────────────────────────────────
// ROUTE GRAPH  (Adjacency List)
// ─────────────────────────────────────────────────────────────
class RouteGraph {
  constructor() {
    /**
     * adj: Map<cityCode, Array<{to, price, duration}>>
     * O(1) lookup for neighbors of a node.
     */
    this.adj      = new Map();
    this.airports = new Map(); // code → airport metadata
    this._buildFromData();
  }

  _buildFromData() {
    // Register all airports
    AIRPORTS.forEach((a) => this.airports.set(a.code, a));

    // Build adjacency list
    ROUTES.forEach(([from, to, price, duration]) => {
      if (!this.adj.has(from)) this.adj.set(from, []);
      this.adj.get(from).push({ to, price, duration });
    });
  }

  /** O(1) — get neighbors of a city */
  neighbors(code) {
    return this.adj.get(code) ?? [];
  }

  /** Add a custom route dynamically */
  addEdge(from, to, price, duration) {
    if (!this.adj.has(from)) this.adj.set(from, []);
    this.adj.get(from).push({ to, price, duration });
  }

  /**
   * Dijkstra's shortest path
   * @param {string} src  - source city code
   * @param {string} dst  - destination city code
   * @param {'price'|'duration'} metric - optimize by
   * @returns {{ path: string[], total: number, legs: object[], found: boolean }}
   */
  dijkstra(src, dst, metric = "price") {
    const dist   = new Map(); // code → best cost
    const prev   = new Map(); // code → previous code
    const edges  = new Map(); // code → edge taken to get here
    const visited= new Set();

    // Simple min-heap substitute using array (good enough for ~30 nodes)
    // For large graphs, use a proper binary heap.
    const pq = []; // [{code, cost}]

    const push = (code, cost) => {
      pq.push({ code, cost });
      pq.sort((a, b) => a.cost - b.cost); // O(n log n) — fine at this scale
    };

    const pop = () => pq.shift();

    dist.set(src, 0);
    push(src, 0);

    while (pq.length > 0) {
      const { code, cost } = pop();
      if (visited.has(code)) continue;
      visited.add(code);

      if (code === dst) break;

      for (const edge of this.neighbors(code)) {
        if (visited.has(edge.to)) continue;
        const weight   = edge[metric]; // price or duration
        const newCost  = cost + weight;
        if (!dist.has(edge.to) || newCost < dist.get(edge.to)) {
          dist.set(edge.to, newCost);
          prev.set(edge.to, code);
          edges.set(edge.to, edge);
          push(edge.to, newCost);
        }
      }
    }

    if (!dist.has(dst)) return { path: [], total: Infinity, legs: [], found: false };

    // Reconstruct path
    const path = [];
    let cur = dst;
    while (cur) { path.unshift(cur); cur = prev.get(cur); }

    const legs = [];
    for (let i = 0; i < path.length - 1; i++) {
      const edge = edges.get(path[i + 1]);
      legs.push({ from: path[i], to: path[i + 1], price: edge.price, duration: edge.duration });
    }

    return { path, total: dist.get(dst), legs, found: true };
  }

  /** All airport codes */
  get allCodes() { return [...this.airports.keys()]; }

  get nodeCount() { return this.airports.size; }
  get edgeCount() {
    let n = 0;
    this.adj.forEach((v) => (n += v.length));
    return n;
  }
}

window.RouteGraph = RouteGraph;
window.AIRPORTS   = AIRPORTS;
