// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach } from 'vitest';
import { shouldCompress, compressImage, visibleBounds, hasClearEdge, hasSolidBackground } from '@/lib/media/compress-image';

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

  /**
   * Regression test: canvas.toBlob(..., 'image/jpeg') has no alpha channel, so re-encoding a
   * transparent PNG as JPEG silently flattens its removed background onto solid black. Anything
   * that isn't already an opaque JPEG must keep an alpha channel through this step.
   */
  function stubCanvas(outputBytes: number) {
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn().mockResolvedValue({ width: 4000, height: 3000, close: () => {} })
    );
    const getContext = vi.fn().mockReturnValue({ drawImage: vi.fn() });
    const toBlob = vi.fn((cb: (b: Blob | null) => void, type: string) => {
      cb(new Blob([new Uint8Array(outputBytes)], { type }));
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(getContext);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(toBlob as never);
    return toBlob;
  }

  it('re-encodes a large PNG as WebP, not JPEG, so transparency survives', async () => {
    const toBlob = stubCanvas(1_000_000);
    const file = makeFile('color-variant.png', 'image/png', 4_000_000);

    const result = await compressImage(file);

    expect(toBlob.mock.calls[0][1]).toBe('image/webp');
    expect(result.type).toBe('image/webp');
    expect(result.name).toBe('color-variant.webp');
  });

  it('names the file by what the browser really produced when it cannot write WebP', async () => {
    const toBlob = stubCanvas(1_000_000);
    toBlob.mockImplementation((cb: (b: Blob | null) => void) => cb(new Blob([new Uint8Array(1_000_000)], { type: 'image/png' })));

    const result = await compressImage(makeFile('color-variant.png', 'image/png', 4_000_000));

    expect(result.type).toBe('image/png');
    expect(result.name).toBe('color-variant.png');
  });

  it('still re-encodes a large opaque JPEG as JPEG', async () => {
    const toBlob = stubCanvas(1_000_000);
    const file = makeFile('photo.jpg', 'image/jpeg', 4_000_000);

    const result = await compressImage(file);

    expect(toBlob.mock.calls[0][1]).toBe('image/jpeg');
    expect(result.type).toBe('image/jpeg');
    expect(result.name).toBe('photo.jpg');
  });
});

describe('visibleBounds', () => {
  const picture = (width: number, height: number, opaque: Array<[number, number, number]>) => {
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (const [x, y, alpha] of opaque) rgba[(y * width + x) * 4 + 3] = alpha;
    return rgba;
  };

  it('finds the subject inside its empty border', () =>
    expect(visibleBounds(picture(10, 8, [[2, 3, 255], [6, 5, 255]]), 10, 8)).toEqual({ x: 2, y: 3, width: 5, height: 3 }));
  it('ignores invisible traces of a shadow', () =>
    expect(visibleBounds(picture(10, 8, [[0, 7, 4], [4, 4, 200]]), 10, 8)).toEqual({ x: 4, y: 4, width: 1, height: 1 }));
  it('returns null for an empty picture', () => expect(visibleBounds(picture(3, 3, []), 3, 3)).toBeNull());
});

describe('solid background warning', () => {
  it('tells a cut-out from a filled picture by its edge', () => {
    const filled = new Uint8ClampedArray(4 * 4 * 4).fill(255);
    expect(hasClearEdge(filled, 4, 4)).toBe(false);
    const cutOut = filled.slice();
    cutOut[3] = 0;
    expect(hasClearEdge(cutOut, 4, 4)).toBe(true);
  });
  it('always flags a JPEG, which cannot be transparent', async () =>
    expect(await hasSolidBackground(makeFile('bike.jpeg', 'image/jpeg', 80_000))).toBe(true));
});
