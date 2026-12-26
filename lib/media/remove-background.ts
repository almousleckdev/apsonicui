/**
 * Removes a plain background (studio white, black, any single flat colour) from a product picture, in place.
 *
 * Works outwards-in: only pixels of the background colour that are connected to the picture's edge are cleared, plus
 * enclosed gaps of the very same colour (between spokes, under a mudguard). Black tyres on black or white paint on
 * white survive because a photographed surface is never as flat as the background around it.
 *
 * Returns false, leaving the pixels untouched, when there is no plain background to remove, such as a photo of a scene.
 */
export function removeFlatBackground(rgba: Uint8ClampedArray, width: number, height: number): boolean {
  const total = width * height;
  if (width < 8 || height < 8) return false;

  const border: number[] = [];
  for (let x = 0; x < width; x += 1) border.push(x, (height - 1) * width + x);
  for (let y = 1; y < height - 1; y += 1) border.push(y * width, y * width + width - 1);

  const median = (channel: number) => {
    const values = border.map((i) => rgba[i * 4 + channel]).sort((a, b) => a - b);
    return values[values.length >> 1];
  };
  const bg = [median(0), median(1), median(2)];
  const distance = (i: number) =>
    Math.max(Math.abs(rgba[i * 4] - bg[0]), Math.abs(rgba[i * 4 + 1] - bg[1]), Math.abs(rgba[i * 4 + 2] - bg[2]));

  // The subject may touch the edge in places, but most of the edge has to be one colour.
  const near = border.map(distance).filter((d) => d <= MAX_NOISE).sort((a, b) => a - b);
  if (near.length < border.length * MIN_FLAT_EDGE) return false;
  const noise = near[Math.floor(near.length * 0.95)];
  // Black plastic and tyres melt into a black background far more easily than anything melts into white, so be stricter.
  const dark = Math.max(...bg) < 90;
  const tolerance = Math.min(MAX_NOISE, noise + (dark ? 2 : 4));
  const enclosedTolerance = Math.min(MAX_NOISE, noise + (dark ? 0 : 1));

  // 0 = keep, 1 = background, 2 = looked at and kept
  const state = new Uint8Array(total);
  const stack = new Int32Array(total);

  const flood = (start: number, limit: number, mark: number): number => {
    let size = 0;
    let found = 0;
    state[start] = mark;
    stack[size++] = start;
    while (size > 0) {
      const i = stack[--size];
      found += 1;
      const x = i % width;
      const visit = (n: number) => {
        if (state[n] === 0 && distance(n) <= limit) {
          state[n] = mark;
          stack[size++] = n;
        }
      };
      if (x > 0) visit(i - 1);
      if (x < width - 1) visit(i + 1);
      if (i >= width) visit(i - width);
      if (i < total - width) visit(i + width);
    }
    return found;
  };

  const relabel = (start: number, from: number, to: number) => {
    let size = 0;
    state[start] = to;
    stack[size++] = start;
    while (size > 0) {
      const p = stack[--size];
      const x = p % width;
      for (const n of [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p - width, p + width]) {
        if (n >= 0 && n < total && state[n] === from) {
          state[n] = to;
          stack[size++] = n;
        }
      }
    }
  };

  let cleared = 0;
  for (const i of border) if (state[i] === 0 && distance(i) <= tolerance) cleared += flood(i, tolerance, 1);

  const minGap = Math.max(12, Math.round(total * (dark ? MIN_GAP_SHARE_DARK : MIN_GAP_SHARE)));
  for (let i = 0; i < total; i += 1) {
    if (state[i] !== 0 || distance(i) > enclosedTolerance) continue;
    const found = flood(i, enclosedTolerance, 3);
    const isGap = found >= minGap;
    relabel(i, 3, isGap ? 1 : 2);
    if (isGap) cleared += found;
  }

  const share = cleared / total;
  if (share < 0.03 || share > 0.985) return false;

  // Loose specks around the subject would also stop the empty border from being trimmed.
  for (let i = 0; i < total; i += 1) if (state[i] === 2) state[i] = 0;
  const maxSpeck = Math.max(4, Math.round(total * MAX_SPECK_SHARE));
  for (let i = 0; i < total; i += 1) {
    if (state[i] !== 0) continue;
    if (flood(i, Infinity, 3) <= maxSpeck) relabel(i, 3, 1);
  }

  if (Math.min(...bg) > 200) fadeFloorShadow(rgba, state, stack, width, height, bg);

  // The outline: these pixels are a blend of subject and background. Fade them and take the background colour out,
  // so no white or black rim is left around the subject.
  const alpha = new Float32Array(total).fill(1);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = y * width + x;
      if (state[i] === 1) {
        alpha[i] = 0;
        continue;
      }
      if (state[i] === SHADOW) continue;
      const touches =
        (x > 0 && state[i - 1] === 1) || (x < width - 1 && state[i + 1] === 1) ||
        (y > 0 && state[i - width] === 1) || (y < height - 1 && state[i + width] === 1);
      if (touches) alpha[i] = Math.min(1, Math.max(0.15, (distance(i) - noise) / OUTLINE_CONTRAST));
    }
  }
  for (let i = 0; i < total; i += 1) {
    const a = alpha[i];
    if (a === 1) continue;
    for (let c = 0; c < 3; c += 1) rgba[i * 4 + c] = a === 0 ? 0 : (rgba[i * 4 + c] - (1 - a) * bg[c]) / a;
    rgba[i * 4 + 3] = Math.round(a * 255);
  }
  return true;
}

/**
 * The soft shadow under the wheels on a white studio floor: would stay behind as a white smear. Turned into
 * see-through black, which looks the same on white and right on any other colour.
 */
function fadeFloorShadow(
  rgba: Uint8ClampedArray, state: Uint8Array, stack: Int32Array, width: number, height: number, bg: number[],
) {
  let top = height;
  let bottom = 0;
  for (let i = 0; i < state.length; i += 1) {
    if (state[i] === 1) continue;
    const y = Math.floor(i / width);
    if (y < top) top = y;
    if (y > bottom) bottom = y;
  }
  const floor = Math.round(bottom - (bottom - top) * 0.2) * width;
  const light = (i: number) => (rgba[i * 4] + rgba[i * 4 + 1] + rgba[i * 4 + 2]) / 3;
  const isGrey = (i: number) => {
    const [r, g, b] = [rgba[i * 4] - bg[0], rgba[i * 4 + 1] - bg[1], rgba[i * 4 + 2] - bg[2]];
    return Math.max(r, g, b) - Math.min(r, g, b) <= 14 && light(i) >= 110;
  };
  let size = 0;
  for (let i = floor; i < state.length; i += 1) if (state[i] === 1) stack[size++] = i;
  while (size > 0) {
    const p = stack[--size];
    const x = p % width;
    for (const n of [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p - width, p + width]) {
      if (n < floor || n >= state.length || state[n] === 1 || state[n] === SHADOW) continue;
      if (!isGrey(n) || Math.abs(light(n) - light(p)) > 9) continue;
      state[n] = SHADOW;
      stack[size++] = n;
    }
  }
  const white = (bg[0] + bg[1] + bg[2]) / 3;
  for (let i = floor; i < state.length; i += 1) {
    if (state[i] !== SHADOW) continue;
    const a = Math.min(1, Math.max(0, 1 - light(i) / white));
    rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = 0;
    rgba[i * 4 + 3] = Math.round(a * 255);
  }
}

const SHADOW = 4;
/** How far a background pixel may be from the background colour (JPEG noise, a faint gradient). */
const MAX_NOISE = 24;
const MIN_FLAT_EDGE = 0.8;
/** Smallest enclosed area, as a share of the picture, taken for a gap rather than a dark or bright spot. */
const MIN_GAP_SHARE = 0.00015;
const MIN_GAP_SHARE_DARK = 0.0006;
/** Loose specks smaller than this share of the picture are compression dirt, not part of the subject. */
const MAX_SPECK_SHARE = 0.0002;
const OUTLINE_CONTRAST = 60;
