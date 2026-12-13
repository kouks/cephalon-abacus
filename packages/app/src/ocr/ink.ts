/**
 * How bright a pixel's brightest channel is where it is text: a card's white stats, gold or purple
 * names and orange arcanes are, its art and the screen behind it mostly aren't (ABA-110).
 */
const INK = 200;

/** Draws text black on white, in place, as Tesseract reads best: the text is the brightest there. */
export const inkOf = (pixels: Uint8ClampedArray) => {
  for (let at = 0; at < pixels.length; at += 4) {
    const brightest = Math.max(pixels[at] ?? 0, pixels[at + 1] ?? 0, pixels[at + 2] ?? 0);
    pixels.fill(brightest > INK ? 0 : 255, at, at + 3);
    pixels[at + 3] = 255;
  }
};

/** At most twice as large, while it stays this wide: small text reads better large. */
const WIDEST = 4000;

/** How much to scale an image up before reading it. */
export const scaleOf = (width: number) => Math.min(2, Math.max(1, WIDEST / width));
