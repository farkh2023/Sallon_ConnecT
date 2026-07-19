'use strict';

// Galaxy Sync stub: items require device pairing (not yet implemented).
// Future items must use a 'galaxy_' ID prefix to avoid collision with 'media_' local IDs.
const NAME = 'galaxy_sync';

function getItems() {
  return [];
}

function getStatus() {
  return {
    source: NAME,
    ok: true,
    connected: false,
    reason: 'Galaxy Sync non configure.',
    count: 0,
  };
}

module.exports = { NAME, getItems, getStatus };
