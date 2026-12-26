const DEFAULT_MAX_DIMENSION = 1920;
const DEFAULT_QUALITY = 0.82;
/** Product cut-outs and pictures with lettering show compression sooner than photos do. */
const WEBP_QUALITY = 0.9;
/** Files already under this size aren't worth the extra client-side work. */
const MIN_BYTES_TO_COMPRESS = 400 * 1024;

const EXTENSIONS: Record<string, string> = { 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/png': '.png' };

export interface CompressImageOptions {
  maxDimension?: number;
  quality?: number;
  /**
   * Cuts off the empty (transparent) space around the subject. Product pictures are shown fitted to a box, so a
   * file with empty space around the bike would make it look smaller than the next one.
   */
  trimTransparent?: boolean;
}

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Alpha up to this (of 255) counts as empty: the last, invisible traces of a soft shadow. */
const EMPTY_ALPHA = 8;

/** The part of an RGBA picture that holds something visible, or null when it is entirely empty. */
export function visibleBounds(rgba: Uint8ClampedArray, width: number, height: number): Bounds | null {
  let left = width;
  let right = -1;
  let top = height;
  let bottom = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (rgba[(y * width + x) * 4 + 3] <= EMPTY_ALPHA) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      bottom = y;
    }
  }
  return right < 0 ? null : { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

/** A copy of the canvas without its empty border, or null when there is none to remove. */
function trimCanvas(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D): HTMLCanvasElement | null {
  const { width, height } = canvas;
  const bounds = visibleBounds(ctx.getImageData(0, 0, width, height).data, width, height);
  if (!bounds || (bounds.width === width && bounds.height === height)) return null;
  const trimmed = document.createElement('canvas');
  trimmed.width = bounds.width;
  trimmed.height = bounds.height;
  const target = trimmed.getContext('2d');
  if (!target) return null;
  target.drawImage(canvas, bounds.x, bounds.y, bounds.width, bounds.height, 0, 0, bounds.width, bounds.height);
  return trimmed;
}

/** True for a file compressImage will attempt to shrink. GIFs are skipped to preserve animation. */
export function shouldCompress(file: File, minBytes = MIN_BYTES_TO_COMPRESS): boolean {
  if (!file.type.startsWith('image/')) return false;
  if (file.type === 'image/gif') return false;
  return file.size >= minBytes;
}

/**
 * Downscales and re-encodes an oversized photo client-side before upload, so a multi-megabyte
 * phone picture doesn't take minutes to reach the server over a real-world connection. Falls back
 * to the original file untouched whenever compression doesn't apply, isn't supported, or fails.
 */
export async function compressImage(file: File, options: CompressImageOptions = {}): Promise<File> {
  // Only these can be transparent; a JPEG never has an empty border to cut.
  const canTrim = Boolean(options.trimTransparent) && (file.type === 'image/png' || file.type === 'image/webp');
  if (!canTrim && !shouldCompress(file)) return file;
  if (typeof createImageBitmap !== 'function') return file;

  const maxDimension = options.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const quality = options.quality ?? DEFAULT_QUALITY;

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);

    const trimmed = canTrim ? trimCanvas(canvas, ctx) : null;
    if (!trimmed && !shouldCompress(file)) return file;
    const output = trimmed ?? canvas;

    // JPEG has no alpha channel: re-encoding a transparent PNG as JPEG here would silently flatten
    // its removed background onto solid black before the file ever leaves the browser. Anything
    // that isn't already an opaque JPEG becomes WebP, which keeps transparency at a fraction of PNG's size.
    const isJpeg = file.type === 'image/jpeg';

    const blob = await new Promise<Blob | null>((resolve) =>
      output.toBlob(resolve, isJpeg ? 'image/jpeg' : 'image/webp', isJpeg ? quality : WEBP_QUALITY)
    );
    if (!blob || (!trimmed && blob.size >= file.size)) return file;

    // A browser that cannot write WebP (older Safari) hands back a PNG instead, so name the file by what it is.
    const extension = EXTENSIONS[blob.type];
    if (!extension) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + extension, { type: blob.type });
  } catch {
    return file;
  }
}
