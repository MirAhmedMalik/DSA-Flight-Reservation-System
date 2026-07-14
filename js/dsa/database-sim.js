/**
 * ============================================================
 * DATABASE SIMULATOR (localStorage)
 * ============================================================
 * Escapes "dummy data" traps by permanently persisting 
 * generated flight routes, passenger details, and seat claims.
 * Allows the browser to function as a real robust server.
 * ============================================================
 */

"use strict";

class DatabaseSim {
  constructor() {
    this.STORAGE_KEY = "AeroBook_MasterDB";
    this.memory = this._load();
  }

  _load() {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      console.error("Local DB parse failed", e);
    }
    // Default schema
    return {
      flights: null,       // persisted schedules
      passengers: {},      // { "FLIGHTID_SEATID": { name, email, passport, bookedAt } }
      history: []          // LIFO stack backing
    };
  }

  _save() {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.memory));
  }

  // ------------------------------------
  // FLIGHT SCHEDULES (Avoid re-generating randomly)
  // ------------------------------------
  getFlights() {
    return this.memory.flights;
  }

  saveFlights(flightsArray) {
    this.memory.flights = flightsArray;
    this._save();
  }

  // ------------------------------------
  // PASSENGER / TRAVELER DATA
  // ------------------------------------
  bookPassenger(flightId, seatId, travelerData) {
    const key = `${flightId}_${seatId}`;
    travelerData.bookedAt = Date.now();
    this.memory.passengers[key] = travelerData;
    this._save();
  }

  getPassenger(flightId, seatId) {
    const key = `${flightId}_${seatId}`;
    return this.memory.passengers[key] || null;
  }

  cancelPassenger(flightId, seatId) {
    const key = `${flightId}_${seatId}`;
    delete this.memory.passengers[key];
    this._save();
  }

  // ------------------------------------
  // HISTORY LIFO STACK PERSISTENCE
  // ------------------------------------
  getHistory() {
    return this.memory.history || [];
  }

  saveHistory(stackArray) {
    this.memory.history = stackArray;
    this._save();
  }
}

// Instantiate Global DB
window.DB = new DatabaseSim();
