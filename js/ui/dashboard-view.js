/**
 * ============================================================
 * PHASE 4 APP  —  Route Search, Autocomplete & Dashboard
 * ============================================================
 * Wires RouteGraph, AutocompleteTrie, LRUCache to the DOM.
 * Features:
 *   - Autocomplete search inputs (keyboard nav, arrow + Enter)
 *   - Dijkstra route visualization (SVG timeline + leg cards)
 *   - Performance dashboard (cache hit rate, search time, bookings)
 *   - Dark / Light mode toggle
 * ============================================================
 */

"use strict";

// ─────────────────────────────────────────────────────────────
// Instances
// ─────────────────────────────────────────────────────────────
const routeGraph = new RouteGraph();
const acTrie     = new AutocompleteTrie();
const lruCache   = new LRUCache(20);

acTrie.loadAll(AIRPORTS);

// Expose for Phase 3 cross-reference
window.lruCache  = lruCache;
window.routeGraph = routeGraph;

// Search state
let fromCode     = null;
let toCode       = null;
let activeMetric = "price"; // "price" | "duration"
let searchTime   = 0;
let totalSearches = 0;

// ─────────────────────────────────────────────────────────────
// Autocomplete — generic factory for any input pair
// ─────────────────────────────────────────────────────────────
function setupAutocomplete(inputId, dropdownId, onSelect) {
  const input    = document.getElementById(inputId);
  const dropdown = document.getElementById(dropdownId);
  if (!input || !dropdown) return;

  let activeIdx = -1;
  let results   = [];

  function showDropdown(items) {
    results   = items;
    activeIdx = -1;
    dropdown.innerHTML = "";
    if (!items.length) { dropdown.classList.remove("open"); return; }

    items.forEach((airport, i) => {
      const item = document.createElement("div");
      item.className = "ac-item";
      item.dataset.idx = i;
      item.innerHTML = `
        <span class="ac-code">${airport.code}</span>
        <span class="ac-name">${airport.name}</span>
        <span class="ac-country">${airport.country}</span>
      `;
      item.addEventListener("mousedown", (e) => {
        e.preventDefault();
        selectItem(airport);
      });
      dropdown.appendChild(item);
    });
    dropdown.classList.add("open");
  }

  function selectItem(airport) {
    input.value = `${airport.name} (${airport.code})`;
    dropdown.classList.remove("open");
    results   = [];
    activeIdx = -1;
    onSelect(airport.code);
  }

  function highlightItem(idx) {
    dropdown.querySelectorAll(".ac-item").forEach((el, i) => {
      el.classList.toggle("active", i === idx);
    });
  }

  input.addEventListener("input", () => {
    const q = input.value.trim();
    if (q.length < 1) { dropdown.classList.remove("open"); return; }
    const items = acTrie.search(q, 6);
    showDropdown(items);
  });

  input.addEventListener("keydown", (e) => {
    if (!dropdown.classList.contains("open")) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      activeIdx = Math.min(activeIdx + 1, results.length - 1);
      highlightItem(activeIdx);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      activeIdx = Math.max(activeIdx - 1, 0);
      highlightItem(activeIdx);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeIdx >= 0) selectItem(results[activeIdx]);
    } else if (e.key === "Escape") {
      dropdown.classList.remove("open");
    }
  });

  input.addEventListener("blur", () => {
    setTimeout(() => dropdown.classList.remove("open"), 150);
  });
}

// ─────────────────────────────────────────────────────────────
// Route Search
// ─────────────────────────────────────────────────────────────
function triggerSearch() {
  if (!fromCode || !toCode) {
    p3Toast?.("Please select both From and To cities", "warn");
    return;
  }
  if (fromCode === toCode) {
    p3Toast?.("Origin and destination must differ", "warn");
    return;
  }

  const cacheKey = `${fromCode}→${toCode}:${activeMetric}`;
  totalSearches++;

  const t0  = performance.now();
  let result = lruCache.get(cacheKey);
  const hit  = result !== null;

  if (!result) {
    result = routeGraph.dijkstra(fromCode, toCode, activeMetric);
    lruCache.put(cacheKey, result);
  }

  searchTime = performance.now() - t0;
  renderRouteResult(result, hit);
  p4UpdateDashboard();
}

// ─────────────────────────────────────────────────────────────
// Route Result Renderer
// ─────────────────────────────────────────────────────────────
function renderRouteResult(result, cacheHit) {
  const $panel = document.getElementById("route-result");
  if (!$panel) return;

  if (!result.found) {
    $panel.innerHTML = `<div class="route-no-result">
      <span class="route-no-icon">🚫</span>
      <p>No route found between these cities.</p>
    </div>`;
    return;
  }

  const totalPrice    = result.legs.reduce((s, l) => s + l.price, 0);
  const totalDuration = result.legs.reduce((s, l) => s + l.duration, 0);
  const stopLabel     = result.path.length <= 2 ? "Direct" : `${result.path.length - 2} Stop${result.path.length > 3 ? "s" : ""}`;
  const cacheBadge    = cacheHit
    ? `<span class="badge badge-cache">⚡ Cache Hit</span>`
    : `<span class="badge badge-miss">🔎 Computed</span>`;

  // Route summary bar
  let html = `
    <div class="route-summary-bar">
      <div class="route-endpoints">
        <span class="route-city">${_airportName(fromCode)}</span>
        <span class="route-arrow">✈</span>
        <span class="route-city">${_airportName(toCode)}</span>
      </div>
      <div class="route-badges">
        <span class="route-stat-pill">${stopLabel}</span>
        <span class="route-stat-pill price-pill">$${totalPrice}</span>
        <span class="route-stat-pill time-pill">${_fmtDuration(totalDuration)}</span>
        ${cacheBadge}
      </div>
    </div>`;

  // SVG route map (city nodes + lines)
  html += _buildSVGRoute(result.path);

  // Leg cards
  html += `<div class="leg-cards">`;
  result.legs.forEach((leg, i) => {
    html += `
      <div class="leg-card">
        <div class="leg-num">Leg ${i + 1}</div>
        <div class="leg-route">
          <span class="leg-city">${_airportName(leg.from)}</span>
          <span class="leg-connector"><span class="leg-line"></span>✈</span>
          <span class="leg-city">${_airportName(leg.to)}</span>
        </div>
        <div class="leg-stats">
          <span>💰 $${leg.price}</span>
          <span>⏱ ${_fmtDuration(leg.duration)}</span>
        </div>
      </div>`;
  });
  html += `</div>`;

  $panel.innerHTML = html;
}

function _buildSVGRoute(path) {
  const W       = 600;
  const H       = 100;
  const n       = path.length;
  const spacing = W / (n + 1);
  const y       = H / 2;

  let svg = `<svg class="route-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">`;

  // Lines between nodes
  for (let i = 0; i < n - 1; i++) {
    const x1 = spacing * (i + 1);
    const x2 = spacing * (i + 2);
    svg += `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" class="svg-route-line"/>
            <text x="${(x1+x2)/2}" y="${y - 10}" class="svg-plane">✈</text>`;
  }

  // Nodes
  path.forEach((code, i) => {
    const x    = spacing * (i + 1);
    const info = routeGraph.airports.get(code);
    const isEnd = i === 0 || i === n - 1;
    svg += `
      <circle cx="${x}" cy="${y}" r="${isEnd ? 12 : 8}" class="svg-node ${isEnd ? "svg-node-end" : ""}"/>
      <text x="${x}" y="${y + 4}" class="svg-node-label">${code}</text>
      <text x="${x}" y="${y + 24}" class="svg-city-label">${info?.name ?? code}</text>`;
  });

  svg += `</svg>`;
  return svg;
}

// ─────────────────────────────────────────────────────────────
// LRU Cache Panel
// ─────────────────────────────────────────────────────────────
function renderCachePanel() {
  const $list = document.getElementById("cache-list");
  if (!$list) return;
  const entries = lruCache.entries();
  if (!entries.length) {
    $list.innerHTML = `<div class="cache-empty">Cache is empty</div>`;
    return;
  }
  $list.innerHTML = entries.map((e, i) => `
    <div class="cache-entry">
      <span class="cache-rank">#${i + 1}</span>
      <span class="cache-key">${e.key}</span>
      <span class="cache-badge">${e.value.path?.length - 1 ?? "?"} leg${(e.value.path?.length - 1) !== 1 ? "s" : ""}</span>
    </div>`).join("");
}

// ─────────────────────────────────────────────────────────────
// Performance Dashboard
// ─────────────────────────────────────────────────────────────
function p4UpdateDashboard() {
  _animCount("dash-cache-rate",   parseFloat(lruCache.hitRate));
  _animCount("dash-cache-hits",   lruCache.hits,   0);
  _animCount("dash-cache-misses", lruCache.misses, 0);
  _animCount("dash-cache-size",   lruCache.size,   0);
  _animCount("dash-searches",     lruCache.totalRequests, 0);
  _animCount("dash-search-time",  parseFloat(searchTime.toFixed(2)), 1);
  _animCount("dash-nodes",        routeGraph.nodeCount, 0);
  _animCount("dash-edges",        routeGraph.edgeCount, 0);
  _animCount("dash-trie-words",   AIRPORTS.length * 3, 0); // code+name+country

  // Phase 3 cross-data
  _animCount("dash-bookings",     window.bookStack?.size ?? 0, 0);
  _animCount("dash-locked",       window.lockMgr?.locks?.size ?? 0, 0);
  _animCount("dash-waitlisted",   window.waitlistQ?.totalSize ?? 0, 0);

  renderCachePanel();
}
window.__p4UpdateDashboard = p4UpdateDashboard;

// Animated count-up
function _animCount(id, target, decimals = 0) {
  const el = document.getElementById(id);
  if (!el) return;
  const start   = parseFloat(el.textContent) || 0;
  const diff    = target - start;
  const dur     = 400;
  const steps   = 20;
  let   step    = 0;
  const interval = setInterval(() => {
    step++;
    const val = start + diff * (step / steps);
    el.textContent = decimals > 0 ? val.toFixed(decimals) : Math.round(val);
    if (step >= steps) { clearInterval(interval); el.textContent = decimals > 0 ? target.toFixed(decimals) : target; }
  }, dur / steps);
}

// ─────────────────────────────────────────────────────────────
// Dark / Light Mode Toggle
// ─────────────────────────────────────────────────────────────
let isDark = true;

function setupThemeToggle() {
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;
  btn.addEventListener("click", () => {
    isDark = !isDark;
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
    btn.textContent = isDark ? "☀️ Light" : "🌙 Dark";
  });
}

// ─────────────────────────────────────────────────────────────
// Tab navigation (shared tabs for all phases)
// ─────────────────────────────────────────────────────────────
function setupTabs() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-pane").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      const pane = document.getElementById(btn.dataset.tab);
      if (pane) pane.classList.add("active");

      // Refresh on tab switch
      if (btn.dataset.tab === "tab-history")    window.p3UpdateHistoryTab?.();
      if (btn.dataset.tab === "tab-waitlist")   window.p3UpdateWaitlistTab?.();
      if (btn.dataset.tab === "tab-routes")     p4UpdateDashboard();
      if (btn.dataset.tab === "tab-dashboard")  p4UpdateDashboard();
    });
  });
}

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────
function _airportName(code) {
  const a = routeGraph.airports.get(code);
  return a ? `${a.name} (${code})` : code;
}

function _fmtDuration(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

// ─────────────────────────────────────────────────────────────
// Boot
// ─────────────────────────────────────────────────────────────
window.phase4Boot = function () {
  // Autocomplete
  setupAutocomplete("input-from", "dropdown-from", (code) => { fromCode = code; });
  setupAutocomplete("input-to",   "dropdown-to",   (code) => { toCode   = code; });

  // Search button
  document.getElementById("btn-search")?.addEventListener("click", triggerSearch);

  // Metric toggle
  document.querySelectorAll(".metric-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".metric-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeMetric = btn.dataset.metric;
    });
  });

  // Dark mode
  setupThemeToggle();

  // Tabs
  setupTabs();

  // Initial dashboard
  p4UpdateDashboard();
};
