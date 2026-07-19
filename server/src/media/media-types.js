'use strict';

const VIDEO_MIME_TYPES = {
  '.mp4': 'video/mp4',
  '.mkv': 'video/x-matroska',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.avi': 'video/x-msvideo',
};

const IMAGE_MIME_TYPES = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.bmp': 'image/bmp',
};

function getMediaType(extension) {
  const ext = String(extension || '').toLowerCase();
  if (VIDEO_MIME_TYPES[ext]) return 'video';
  if (IMAGE_MIME_TYPES[ext]) return 'image';
  return null;
}

function getMimeType(extension) {
  const ext = String(extension || '').toLowerCase();
  return VIDEO_MIME_TYPES[ext] || IMAGE_MIME_TYPES[ext] || 'application/octet-stream';
}

module.exports = { getMediaType, getMimeType };
