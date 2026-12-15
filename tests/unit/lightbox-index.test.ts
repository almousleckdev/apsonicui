import { describe, expect, it } from 'vitest';
import { lightboxIndexFor } from '@/lib/service/lightbox-index';

/**
 * Manual thumbnails cycle through the gallery images by index (idx % images.length), so the
 * lightbox opened from a thumbnail must resolve to that same cycled index, not the raw manual
 * index, and must never open over an empty gallery (division by zero / undefined image).
 */
describe('lightboxIndexFor', () => {
  it('returns null when there are no gallery images to show', () => {
    expect(lightboxIndexFor(0, 0)).toBeNull();
  });

  it('wraps a manual index past the end of a shorter image list, same as the thumbnail cycling', () => {
    expect(lightboxIndexFor(5, 3)).toBe(2);
  });

  it('passes through an index already within range', () => {
    expect(lightboxIndexFor(2, 5)).toBe(2);
  });
});
