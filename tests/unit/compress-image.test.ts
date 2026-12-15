// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach } from 'vitest';
import { shouldCompress, compressImage } from '@/lib/media/compress-image';

function makeFile(name: string, type: string, sizeBytes: number): File {
  return new File([new Uint8Array(sizeBytes)], name, { type });
}

describe('shouldCompress', () => {
  it('rejects non-image files', () => {
    expect(shouldCompress(makeFile('manual.pdf', 'application/pdf', 1_000_000))).toBe(false);
  });

  it('rejects GIFs, to preserve their animation', () => {
    expect(shouldCompress(makeFile('spin.gif', 'image/gif', 1_000_000))).toBe(false);
  });

  it('rejects images already under the size threshold', () => {
    expect(shouldCompress(makeFile('icon.png', 'image/png', 10_000))).toBe(false);
  });

  it('accepts a large JPEG', () => {
    expect(shouldCompress(makeFile('photo.jpg', 'image/jpeg', 4_000_000))).toBe(true);
  });
});

describe('compressImage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns the original file unchanged when shouldCompress is false', async () => {
    const file = makeFile('icon.png', 'image/png', 10_000);
    const result = await compressImage(file);
    expect(result).toBe(file);
  });

  it('falls back to the original file when the browser has no image-bitmap support', async () => {
    vi.stubGlobal('createImageBitmap', undefined);
    const file = makeFile('photo.jpg', 'image/jpeg', 4_000_000);
    const result = await compressImage(file);
    expect(result).toBe(file);
  });
});
