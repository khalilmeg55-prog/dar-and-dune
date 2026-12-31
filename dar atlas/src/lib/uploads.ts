import 'server-only';
import { mkdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { getStore } from '@netlify/blobs';

const MAX_SIZE = 5 * 1024 * 1024;
const BLOB_STORE = 'uploads';

const ALLOWED: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif'
};

const CONTENT_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif'
};

const BLOB_NAME = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|gif|avif)$/i;
const SAFE_IMAGE_PATH = /^[A-Za-z0-9._/-]+\.(jpg|jpeg|png|webp|gif|avif)$/i;

export type UploadResult = { url: string } | { error: 'type' | 'size' | 'failed' };

/**
 * En production sur Netlify, le contexte Blobs est injecte dans les fonctions
 * (NETLIFY_BLOBS_CONTEXT). En local, on ecrit dans public/uploads.
 */
export function uploadsUseBlobs(): boolean {
  return Boolean(process.env.NETLIFY_BLOBS_CONTEXT || process.env.UPLOADS_DRIVER === 'blobs');
}

export function isStoredImageUrl(url: string): boolean {
  if (url.startsWith('/images/')) return SAFE_IMAGE_PATH.test(url.slice('/images/'.length)) && !url.includes('..');
  if (url.startsWith('/api/uploads/')) return BLOB_NAME.test(url.slice('/api/uploads/'.length));
  if (url.startsWith('/uploads/')) {
    const name = url.slice('/uploads/'.length);
    return BLOB_NAME.test(name) || /^[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp|gif|avif)$/i.test(name);
  }
  return false;
}

export async function saveUpload(file: File): Promise<UploadResult> {
  const ext = ALLOWED[file.type];
  if (!ext) return { error: 'type' };
  if (file.size > MAX_SIZE) return { error: 'size' };

  const name = `${randomUUID()}.${ext}`;
  const bytes = await file.arrayBuffer();

  if (uploadsUseBlobs()) {
    try {
      const store = getStore(BLOB_STORE);
      await store.set(name, bytes, { metadata: { contentType: file.type } });
      return { url: `/api/uploads/${name}` };
    } catch (error) {
      console.error('Netlify Blobs upload failed', error);
      return { error: 'failed' };
    }
  }

  try {
    const dir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), Buffer.from(bytes));
    return { url: `/uploads/${name}` };
  } catch (error) {
    console.error('Filesystem upload failed', error);
    return { error: 'failed' };
  }
}

export function isValidUploadName(name: string): boolean {
  return BLOB_NAME.test(name);
}

export function uploadContentType(name: string): string | null {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  return CONTENT_TYPES[ext] ?? null;
}

export async function readUpload(
  name: string
): Promise<{ data: ArrayBuffer; contentType: string } | null> {
  if (!uploadsUseBlobs() || !isValidUploadName(name)) return null;

  const store = getStore(BLOB_STORE);
  const entry = await store.getWithMetadata(name, { type: 'arrayBuffer' });
  if (!entry || !entry.data) return null;

  const meta = (entry.metadata ?? {}) as { contentType?: string };
  const buffer = entry.data as unknown as ArrayBuffer;
  return {
    data: buffer,
    contentType: meta.contentType || uploadContentType(name) || 'application/octet-stream'
  };
}
