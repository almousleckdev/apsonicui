import { describe, expect, it } from 'vitest';
import { removeFlatBackground } from '@/lib/media/remove-background';

const SIZE = 60;
/** A square ring (a wheel) in `subject` on a flat `background`. */
function ring(background: number, subject: number) {
  const px = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y += 1)
    for (let x = 0; x < SIZE; x += 1) {
      const d = Math.max(Math.abs(x - 30), Math.abs(y - 30));
      px.fill(d >= 10 && d <= 20 ? subject : background, (y * SIZE + x) * 4, (y * SIZE + x) * 4 + 3);
      px[(y * SIZE + x) * 4 + 3] = 255;
    }
  return px;
}
const alpha = (px: Uint8ClampedArray, x: number, y: number) => px[(y * SIZE + x) * 4 + 3];

describe('removeFlatBackground', () => {
  it.each([['white', 255, 60], ['black', 0, 90]])('clears a %s background and the hole, keeps the subject', (_n, bg, fg) => {
    const px = ring(bg, fg);
    expect(removeFlatBackground(px, SIZE, SIZE)).toBe(true);
    expect(alpha(px, 0, 0)).toBe(0);
    expect(alpha(px, 30, 30)).toBe(0);
    expect(alpha(px, 30, 15)).toBe(255);
  });

  it('leaves a picture of a scene exactly as it is', () => {
    const px = ring(255, 60);
    for (let i = 0; i < SIZE * SIZE; i += 1) px[i * 4] = (i * 7) % 256;
    const before = px.slice();
    expect(removeFlatBackground(px, SIZE, SIZE)).toBe(false);
    expect(px).toEqual(before);
  });
});
