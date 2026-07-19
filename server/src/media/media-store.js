'use strict';

let items = [];
let warnings = [];
let scanned = false;
let scannedAt = null;

function replace(newItems, newWarnings) {
  items = Array.isArray(newItems) ? newItems : [];
  warnings = Array.isArray(newWarnings) ? newWarnings : [];
  scanned = true;
  scannedAt = new Date().toISOString();
}

function getSnapshot() {
  return { scanned, scannedAt, warnings };
}

function getInternalItems() {
  return items;
}

function getById(mediaId) {
  return items.find(item => item.id === mediaId) || null;
}

module.exports = { replace, getSnapshot, getInternalItems, getById };
