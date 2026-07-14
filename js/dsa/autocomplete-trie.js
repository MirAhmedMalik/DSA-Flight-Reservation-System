/**
 * ============================================================
 * AUTOCOMPLETE TRIE  —  Phase 4 DSA
 * ============================================================
 * Standard Trie (prefix tree) for instant city/airport search.
 * Insert: O(m), Search: O(m), Autocomplete: O(m + k)
 * where m = query length, k = number of results returned.
 *
 * CV note: "Trie-based O(m) autocomplete for 30-city airport graph"
 * ============================================================
 */

"use strict";

class TrieNode {
  constructor() {
    this.children = {}; // char → TrieNode
    this.isEnd    = false;
    this.airports = []; // airports that match at this node (for fast retrieval)
  }
}

class AutocompleteTrie {
  constructor() {
    this.root = new TrieNode();
  }

  /**
   * Insert both the city name and the code, both lowercased.
   * @param {object} airport — { code, name, country }
   */
  insert(airport) {
    const tokens = [
      airport.code.toLowerCase(),
      airport.name.toLowerCase(),
      airport.country.toLowerCase(),
    ];

    tokens.forEach((token) => this._insertToken(token, airport));
  }

  _insertToken(token, airport) {
    let node = this.root;
    for (const ch of token) {
      if (!node.children[ch]) node.children[ch] = new TrieNode();
      node = node.children[ch];
      // Store airport ref at every prefix node for fast suggestions
      if (!node.airports.some((a) => a.code === airport.code)) {
        node.airports.push(airport);
      }
    }
    node.isEnd = true;
  }

  /**
   * Return up to `limit` airports matching the prefix.
   * O(m) to reach the prefix node + O(k) to collect results.
   */
  search(prefix, limit = 6) {
    if (!prefix) return [];
    let node = this.root;
    for (const ch of prefix.toLowerCase()) {
      if (!node.children[ch]) return [];
      node = node.children[ch];
    }
    // Deduplicate by code, then slice
    const seen    = new Set();
    const results = [];
    for (const airport of node.airports) {
      if (!seen.has(airport.code)) {
        seen.add(airport.code);
        results.push(airport);
        if (results.length >= limit) break;
      }
    }
    return results;
  }

  /** Load all airports from the graph dataset */
  loadAll(airports) {
    airports.forEach((a) => this.insert(a));
  }
}

window.AutocompleteTrie = AutocompleteTrie;
