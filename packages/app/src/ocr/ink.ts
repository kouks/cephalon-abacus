/**
 * Half the width of text's widest stroke, in the prepared image's pixels: what is brighter than its
 * surroundings over less than twice this is text; a card's frame, its art's crystals and glow, are
 * bright over wider areas (ABA-372).
 */
const STROKE = 12;

/** A pixel is ink where it rises above its surroundings by this share of what the most do. */
const RISE = 0.45;

/** The share of pixels that rise the most, whose rise sets the scale, so a few hot pixels don't. */
const TOP = 0.005;

/** How many values a stroke's surroundings span along a line. */
const SPAN = 2 * STROKE + 1;

const valueAt = (values: Float32Array, at: number) => values[at] ?? -Infinity;

type Buffers = {
  readonly padded: Float32Array;
  readonly ahead: Float32Array;
  readonly behind: Float32Array;
};

/** A line's working space, reused line after line, padded a stroke each side with nothing. */
const buffersOf = (length: number): Buffers => {
  const size = Math.ceil((length + 2 * STROKE) / SPAN) * SPAN;
  const padded = new Float32Array(size).fill(-Infinity);
  return { padded, ahead: new Float32Array(size), behind: new Float32Array(size) };
};

/**
 * Each value of a line, into `out`, replaced by the most within `STROKE` of it, in three passes
 * however wide that is (van Herk/Gil-Werman): the most from each block's start, and to its end.
 */
const spreadLine = (line: Float32Array, out: Float32Array, { padded, ahead, behind }: Buffers) => {
  padded.set(line, STROKE);
  for (let at = 0; at < padded.length; at++)
    ahead[at] =
      at % SPAN === 0 ? valueAt(padded, at) : Math.max(valueAt(ahead, at - 1), valueAt(padded, at));
  for (let at = padded.length - 1; at >= 0; at--)
    behind[at] =
      at % SPAN === SPAN - 1
        ? valueAt(padded, at)
        : Math.max(valueAt(behind, at + 1), valueAt(padded, at));
  for (let at = 0; at < line.length; at++)
    out[at] = Math.max(valueAt(behind, at), valueAt(ahead, at + 2 * STROKE));
};

/** Each value replaced by the most in the square of side `SPAN` around it: rows, then columns. */
const spread = (values: Float32Array, width: number) => {
  const height = values.length / width;
  const out = new Float32Array(values.length);
  const rows = buffersOf(width);
  for (let y = 0; y < height; y++) {
    const [from, to] = [y * width, (y + 1) * width];
    spreadLine(values.subarray(from, to), out.subarray(from, to), rows);
  }
  const [column, spreadColumn, columns] = [
    new Float32Array(height),
    new Float32Array(height),
    buffersOf(height),
  ];
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) column[y] = valueAt(out, y * width + x);
    spreadLine(column, spreadColumn, columns);
    for (let y = 0; y < height; y++) out[y * width + x] = valueAt(spreadColumn, y);
  }
  return out;
};

const negated = (values: Float32Array) => values.map((value) => -value);

/** How far each pixel's brightest channel rises above its surroundings: a white top-hat. */
const risesOf = (pixels: Uint8ClampedArray, width: number) => {
  const tone = new Float32Array(pixels.length / 4);
  for (let at = 0; at < tone.length; at++)
    tone[at] = Math.max(pixels[at * 4] ?? 0, pixels[at * 4 + 1] ?? 0, pixels[at * 4 + 2] ?? 0);
  // The least around each pixel, then the most of that around it (an opening): what's behind a stroke.
  const behind = spread(negated(spread(negated(tone), width)), width);
  return tone.map((value, at) => value - valueAt(behind, at));
};

/** The rise that the `TOP` share of pixels reach, or more. */
const topOf = (rises: Float32Array) => {
  const counts = new Uint32Array(256);
  for (const rise of rises) counts[Math.round(rise)] = (counts[Math.round(rise)] ?? 0) + 1;
  let [top, seen] = [255, counts[255] ?? 0];
  while (top > 0 && seen < rises.length * TOP) {
    top--;
    seen += counts[top] ?? 0;
  }
  return top;
};

/**
 * Draws text black on white, in place, as Tesseract reads best (ABA-372). Text is a thin stroke
 * brighter than what's around it, whatever its colour (white, a riven's purple, an arcane's orange)
 * and however bright the screen; a card's frame and art are bright over wider areas, and drop out.
 */
export const inkOf = (pixels: Uint8ClampedArray, width: number) => {
  const rises = risesOf(pixels, width);
  const ink = RISE * topOf(rises);
  for (let at = 0; at < rises.length; at++) {
    pixels.fill((rises[at] ?? 0) > ink ? 0 : 255, at * 4, at * 4 + 3);
    pixels[at * 4 + 3] = 255;
  }
};

/**
 * The sizes Tesseract reads best, its capitals about 30 px high (ABA-354): the arsenal this wide, a
 * riven's card, cropped, this wide. Smaller, it loses digits; larger, it reads the card's art.
 */
const ARSENAL_WIDTH = 4000;
const CARD_WIDTH = 750;
const MOST = 2.2;

/** How much to scale an image up before reading it: one taller than wide is a card. */
export const scaleOf = (width: number, height: number) =>
  Math.min(MOST, Math.max(1, (height > width ? CARD_WIDTH : ARSENAL_WIDTH) / width));
