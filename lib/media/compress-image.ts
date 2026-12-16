const DEFAULT_MAX_DIMENSION = 1920;
const DEFAULT_QUALITY = 0.82;
/** Files already under this size aren't worth the extra client-side work. */
const MIN_BYTES_TO_COMPRESS = 400 * 1024;

export interface CompressImageOptions {
  maxDimension?: number;
  quality?: number;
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
  if (!shouldCompress(file)) return file;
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

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (!blob || blob.size >= file.size) return file;

    const name = file.name.replace(/\.[^.]+$/, '') + '.jpg';
    return new File([blob], name, { type: 'image/jpeg' });
  } catch {
    return file;
  }
}
