'use strict';

const indexer = require('../media-indexer');

const NAME = 'local_pc';

function getItems() {
  return indexer.getLibrary().items.map(item => ({ ...item, source: NAME }));
}

function getStatus() {
  const lib = indexer.getLibrary();
  return {
    source: NAME,
    ok: true,
    connected: true,
    count: lib.count,
    scannedAt: lib.scannedAt,
    warnings: lib.warnings,
  };
}

function rescan() {
  return indexer.rescan();
}

module.exports = { NAME, getItems, getStatus, rescan };
