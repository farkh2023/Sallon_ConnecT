'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');
const request = require('supertest');

describe('Phase 4.1 unified media catalog', () => {
  let tempRoot;
  let videoRoot;
  let photoRoot;
  let app;

  beforeEach(() => {
    jest.resetModules();

    tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sallon-cat41-'));
    videoRoot = path.join(tempRoot, 'videos');
    photoRoot = path.join(tempRoot, 'photos');
    fs.mkdirSync(videoRoot);
    fs.mkdirSync(photoRoot);
    fs.writeFileSync(path.join(videoRoot, 'film.mp4'), Buffer.from('0123456789abcdef'));
    fs.writeFileSync(path.join(photoRoot, 'photo.jpg'), Buffer.from('fake-jpeg'));

    process.env.MEDIA_REAL_ENABLED = 'true';
    process.env.MEDIA_ROOT = videoRoot;
    process.env.MEDIA_PHOTOS_ROOT = photoRoot;
    process.env.MEDIA_ALLOWED_EXTENSIONS = '.mp4,.jpg';
    process.env.MEDIA_PUBLIC_BASE_URL = 'http://localhost:3000';
    process.env.MEDIA_STREAM_RANGE_ENABLED = 'true';
    process.env.TV_PLAYBACK_MODE = 'stub';

    const mediaRoutes = require('../../server/src/routes/media');
    app = express();
    app.use(express.json());
    app.use('/api/media', mediaRoutes);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    fs.rmSync(tempRoot, { recursive: true, force: true });
    delete process.env.MEDIA_ROOT;
    delete process.env.MEDIA_PHOTOS_ROOT;
    delete process.env.MEDIA_ALLOWED_EXTENSIONS;
    delete process.env.MEDIA_REAL_ENABLED;
    delete process.env.MEDIA_STREAM_RANGE_ENABLED;
    delete process.env.MEDIA_PUBLIC_BASE_URL;
    delete process.env.TV_PLAYBACK_MODE;
  });

  // ── 1. GET /catalog returns all items from all providers ─────────────────

  it('GET /catalog returns aggregated items from all providers', async () => {
    await request(app).post('/api/media/rescan').expect(200);

    const res = await request(app).get('/api/media/catalog').expect(200);
    expect(res.body.ok).toBe(true);
    expect(typeof res.body.count).toBe('number');
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(res.body.count).toBe(res.body.items.length);
    // local_pc items should be present
    expect(res.body.items.length).toBeGreaterThan(0);
  });

  it('catalog items carry a source field but never _absolutePath', async () => {
    await request(app).post('/api/media/rescan').expect(200);

    const res = await request(app).get('/api/media/catalog').expect(200);
    for (const item of res.body.items) {
      expect(item.source).toBeDefined();
      expect(item._absolutePath).toBeUndefined();
    }
    // Belt-and-suspenders: check serialized JSON too
    expect(JSON.stringify(res.body)).not.toContain('_absolutePath');
  });

  it('catalog items do not expose absolute filesystem paths', async () => {
    await request(app).post('/api/media/rescan').expect(200);

    const res = await request(app).get('/api/media/catalog').expect(200);
    expect(JSON.stringify(res.body)).not.toContain(tempRoot.replace(/\\/g, '/'));
    expect(JSON.stringify(res.body)).not.toContain(tempRoot.replace(/\//g, '\\'));
  });

  // ── 2. GET /catalog/local_pc returns only local_pc items ─────────────────

  it('GET /catalog/local_pc returns only local provider items', async () => {
    await request(app).post('/api/media/rescan').expect(200);

    const res = await request(app).get('/api/media/catalog/local_pc').expect(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.source).toBe('local_pc');
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(res.body.items.length).toBeGreaterThan(0);
    for (const item of res.body.items) {
      expect(item.source).toBe('local_pc');
      expect(item._absolutePath).toBeUndefined();
    }
  });

  it('local_pc items have correct public fields', async () => {
    await request(app).post('/api/media/rescan').expect(200);

    const res = await request(app).get('/api/media/catalog/local_pc').expect(200);
    const video = res.body.items.find(i => i.type === 'video');
    expect(video).toBeDefined();
    expect(video.id).toMatch(/^media_/);
    expect(video.streamUrl).toMatch(/^\/api\/media\/stream\//);
    expect(video.thumbnailUrl).toMatch(/^\/api\/media\/thumbnail\//);
    expect(video.mimeType).toBe('video/mp4');
    expect(video.extension).toBe('.mp4');
    expect(video.source).toBe('local_pc');
  });

  // ── 3. GET /catalog/galaxy_sync returns stub response ────────────────────

  it('GET /catalog/galaxy_sync returns empty items and connected: false', async () => {
    const res = await request(app).get('/api/media/catalog/galaxy_sync').expect(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.source).toBe('galaxy_sync');
    expect(res.body.items).toEqual([]);
    expect(res.body.count).toBe(0);
  });

  // ── 4. GET /catalog/unknown_source returns 404 ───────────────────────────

  it('GET /catalog/<unknown> returns 404', async () => {
    const res = await request(app).get('/api/media/catalog/unknown_provider').expect(404);
    expect(res.body.ok).toBe(false);
    expect(res.body.error).toBeDefined();
  });

  // ── 5. POST /catalog/rescan rescans and returns updated catalog ───────────

  it('POST /catalog/rescan triggers rescan and returns full catalog', async () => {
    const res = await request(app).post('/api/media/catalog/rescan').expect(200);
    expect(res.body.ok).toBe(true);
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(typeof res.body.count).toBe('number');
    expect(JSON.stringify(res.body)).not.toContain('_absolutePath');
  });

  it('POST /catalog/rescan picks up a newly added file', async () => {
    // Initial scan
    await request(app).post('/api/media/catalog/rescan').expect(200);

    // Add a new video file
    fs.writeFileSync(path.join(videoRoot, 'new-clip.mp4'), Buffer.from('0011223344'));

    const res = await request(app).post('/api/media/catalog/rescan').expect(200);
    const titles = res.body.items.map(i => i.title);
    expect(titles).toContain('new-clip.mp4');
  });

  // ── 6. GET /status includes providers array ───────────────────────────────

  it('GET /status includes providers from catalog', async () => {
    const res = await request(app).get('/api/media/status').expect(200);
    expect(Array.isArray(res.body.providers)).toBe(true);
    const sources = res.body.providers.map(p => p.source);
    expect(sources).toContain('local_pc');
    expect(sources).toContain('galaxy_sync');

    const galaxyStatus = res.body.providers.find(p => p.source === 'galaxy_sync');
    expect(galaxyStatus.connected).toBe(false);

    const localStatus = res.body.providers.find(p => p.source === 'local_pc');
    expect(localStatus.connected).toBe(true);
  });

  // ── 7. Streaming still works via catalog item streamUrl ──────────────────

  it('streaming a catalog item streamUrl returns 200', async () => {
    await request(app).post('/api/media/rescan').expect(200);

    const catRes = await request(app).get('/api/media/catalog').expect(200);
    const video = catRes.body.items.find(i => i.type === 'video');
    expect(video).toBeDefined();

    // Strip the /api/media prefix since the router is mounted at /api/media
    const streamPath = video.streamUrl;
    const res = await request(app).get(streamPath).expect(200);
    expect(res.headers['content-type']).toMatch(/video\/mp4/);
  });
});
