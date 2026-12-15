/**
 * Manual thumbnails cycle through the gallery images by index (idx % images.length), so the
 * lightbox opened from a thumbnail click must resolve to that same cycled index, not the raw
 * manual index — and must never open over an empty gallery.
 */
export function lightboxIndexFor(manualIndex: number, imagesLength: number): number | null {
  if (imagesLength === 0) return null;
  return manualIndex % imagesLength;
}
