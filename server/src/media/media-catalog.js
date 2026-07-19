'use strict';

const localPc = require('./providers/local-pc-provider');
const galaxySync = require('./providers/galaxy-sync-provider');

const PROVIDERS = [localPc, galaxySync];

function findProvider(name) {
  return PROVIDERS.find(p => p.NAME === name) || null;
}

function getAll() {
  const items = [];
  for (const provider of PROVIDERS) {
    items.push(...provider.getItems());
  }
  return { ok: true, count: items.length, items };
}

function getBySource(name) {
  const provider = findProvider(name);
  if (!provider) return null;
  const items = provider.getItems();
  return { ok: true, source: name, count: items.length, items };
}

function rescan() {
  for (const provider of PROVIDERS) {
    if (typeof provider.rescan === 'function') provider.rescan();
  }
  return getAll();
}

function getProviderStatuses() {
  return PROVIDERS.map(p => p.getStatus());
}

module.exports = { getAll, getBySource, rescan, getProviderStatuses };
