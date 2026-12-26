import { removeFlatBackground } from './remove-background';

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
  /** Clears a plain background (white, black, any flat colour), so a JPG works as well as a transparent PNG. */
  removeBackground?: boolean;
  /** With removeBackground: 'clear' was transparent already, 'removed' was cleared, 'kept' is a scene left as it is. */
  onBackground?: (result: BackgroundResult) => void;
}

export type BackgroundResult = 'clear' | 'removed' | 'kept';

/** The browser cannot open this kind of picture, and neither can the website. */
export class UnsupportedImageError extends Error {
  constructor() {
    super('This picture type cannot be opened by the browser. Please save it as JPG, PNG or WebP.');
    this.name = 'UnsupportedImageError';
  }
}

/** What the server stores and every browser shows. Anything else is converted first. */
const WEB_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const OTHER_IMAGE_NAME = /\.(avif|bmp|heic|heif|ico|jfif|svg|tiff?)$/i;

const isImage = (file: File) => file.type.startsWith('image/') || (!file.type && OTHER_IMAGE_NAME.test(file.name));

/** Opens any picture this browser knows. SVG only loads through an <img>, where its scripts cannot run. */
async function decode(file: File): Promise<{ source: CanvasImageSource; width: number; height: number }> {
  try {
    const bitmap = await createImageBitmap(file);
    return { source: bitmap, width: bitmap.width, height: bitmap.height };
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return { source: img, width: img.naturalWidth || 1200, height: img.naturalHeight || 1200 };
    } finally {
      URL.revokeObjectURL(url);
    }
  }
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

/** Whether any pixel on the outer edge is see-through, as it is around a cut-out subject. */
export function hasClearEdge(rgba: Uint8ClampedArray, width: number, height: number): boolean {
  const clear = (x: number, y: number) => rgba[(y * width + x) * 4 + 3] <= EMPTY_ALPHA;
  for (let x = 0; x < width; x += 1) if (clear(x, 0) || clear(x, height - 1)) return true;
  for (let y = 0; y < height; y += 1) if (clear(0, y) || clear(width - 1, y)) return true;
  return false;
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
  if (!isImage(file)) return file;
  const mustConvert = !WEB_TYPES.has(file.type);
  const cutOut = Boolean(options.removeBackground);
  const trim = Boolean(options.trimTransparent);
  if (!mustConvert && !cutOut && !trim && !shouldCompress(file)) return file;
  if (typeof createImageBitmap !== 'function') return file;

  const maxDimension = options.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const quality = options.quality ?? DEFAULT_QUALITY;

  try {
    const picture = await decode(file);
    const scale = Math.min(1, maxDimension / Math.max(picture.width, picture.height));
    const width = Math.round(picture.width * scale);
    const height = Math.round(picture.height * scale);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(picture.source, 0, 0, width, height);

    let removed = false;
    if (cutOut) {
      const pixels = ctx.getImageData(0, 0, width, height);
      const clear = hasClearEdge(pixels.data, width, height);
      if (!clear && removeFlatBackground(pixels.data, width, height)) {
        ctx.putImageData(pixels, 0, 0);
        removed = true;
      }
      options.onBackground?.(clear ? 'clear' : removed ? 'removed' : 'kept');
    }

    const trimmed = trim ? trimCanvas(canvas, ctx) : null;
    const changed = removed || Boolean(trimmed) || mustConvert;
    if (!changed && !shouldCompress(file)) return file;
    const output = trimmed ?? canvas;

    // JPEG has no alpha channel: re-encoding a transparent PNG as JPEG here would silently flatten
    // its removed background onto solid black before the file ever leaves the browser. Anything
    // that isn't already an opaque JPEG becomes WebP, which keeps transparency at a fraction of PNG's size.
    const asJpeg = file.type === 'image/jpeg' && !removed;

    const blob = await new Promise<Blob | null>((resolve) =>
      output.toBlob(resolve, asJpeg ? 'image/jpeg' : 'image/webp', asJpeg ? quality : WEBP_QUALITY)
    );
    if (!blob || (!changed && blob.size >= file.size)) return file;

    // A browser that cannot write WebP (older Safari) hands back a PNG instead, so name the file by what it is.
    const extension = EXTENSIONS[blob.type];
    if (!extension) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + extension, { type: blob.type });
  } catch {
    if (mustConvert) throw new UnsupportedImageError();
    return file;
  }
}
