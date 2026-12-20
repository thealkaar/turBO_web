import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_DIR = path.resolve(__dirname, '../../data/uploads');

const ALLOWED_MIME = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/heic': 'heic',
};

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB

export function ensureUploadsDir() {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

export function saveBase64Image({ dataUrl, base64, mimeType, originalName }) {
  ensureUploadsDir();

  let resolvedMime = mimeType;
  let rawBase64 = base64;

  if (typeof dataUrl === 'string' && dataUrl.startsWith('data:')) {
    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) {
      throw new Error('Invalid image data URL.');
    }
    resolvedMime = match[1].toLowerCase();
    rawBase64 = match[2];
  }

  if (!resolvedMime || !ALLOWED_MIME[resolvedMime.toLowerCase()]) {
    throw new Error('Unsupported image format. Allowed: JPG, PNG, WEBP, GIF, HEIC.');
  }

  if (!rawBase64 || typeof rawBase64 !== 'string') {
    throw new Error('Image data is required.');
  }

  const buffer = Buffer.from(rawBase64, 'base64');
  if (buffer.length === 0) {
    throw new Error('Uploaded image is empty.');
  }
  if (buffer.length > MAX_BYTES) {
    throw new Error('Image exceeds maximum allowed size of 8 MB.');
  }

  const ext = ALLOWED_MIME[resolvedMime.toLowerCase()];
  const filename = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const filePath = path.join(UPLOADS_DIR, filename);

  fs.writeFileSync(filePath, buffer);

  return {
    id: filename,
    filename,
    url: `/api/uploads/${filename}`,
    mimeType: resolvedMime.toLowerCase(),
    size: buffer.length,
    name: typeof originalName === 'string' ? originalName.slice(0, 120) : filename,
    uploadedAt: new Date().toISOString(),
  };
}

export function resolveUploadPath(filename) {
  if (!filename || typeof filename !== 'string') return null;
  const safe = path.basename(filename);
  if (safe !== filename || !/^[a-zA-Z0-9._-]+$/.test(safe)) return null;
  const full = path.join(UPLOADS_DIR, safe);
  if (!full.startsWith(UPLOADS_DIR)) return null;
  return fs.existsSync(full) ? full : null;
}
