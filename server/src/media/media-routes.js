'use strict';

const express = require('express');
const config = require('../services/config');
const indexer = require('./media-indexer');
const streamer = require('./media-streamer');
const catalog = require('./media-catalog');

const router = express.Router();

router.get('/library', (_req, res) => res.json(indexer.getLibrary()));
router.get('/photos', (_req, res) => res.json(indexer.getByType('image')));
router.get('/videos', (_req, res) => res.json(indexer.getByType('video')));
router.get('/stream/:mediaId', streamer.stream);
router.get('/thumbnail/:mediaId', streamer.thumbnail);
router.post('/rescan', (_req, res) => res.json(indexer.rescan()));

router.get('/catalog', (_req, res) => res.json(catalog.getAll()));
router.post('/catalog/rescan', (_req, res) => res.json(catalog.rescan()));
router.get('/catalog/:source', (req, res) => {
  const result = catalog.getBySource(req.params.source);
  if (!result) return res.status(404).json({ ok: false, error: 'Source inconnue.' });
  return res.json(result);
});

function getStatus() {
  return {
    ok: true,
    realMediaEnabled: config.realMedia.enabled,
    roots: {
      videosConfigured: Boolean(config.realMedia.videoRoot),
      photosConfigured: Boolean(config.realMedia.photoRoot),
    },
    features: {
      rangeStreaming: config.realMedia.rangeStreaming,
      thumbnails: config.realMedia.thumbnails,
      cast: config.tv.castEnabled,
      samsungTv: config.tv.samsungEnabled,
      dlna: config.dlna.enabled,
    },
    providers: catalog.getProviderStatuses(),
  };
}

module.exports = { router, getStatus };
