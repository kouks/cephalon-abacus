/** WCAG 2.2 contrast between two `#RRGGBB` colours (ABA-175). */

const channel = (value: number) => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

/** Relative luminance, 0 for black to 1 for white. */
export const luminance = (hex: string): number => {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`Expected #RRGGBB, got ${hex}`);
  const [r, g, b] = [1, 3, 5].map((at) => channel(Number.parseInt(hex.slice(at, at + 2), 16)));
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
};

/** The contrast ratio, from 1 to 21. */
export const contrast = (a: string, b: string): number => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
};

/** Text needs 4.5:1; large text, and the edges of controls and graphics, 3:1. */
export const AA = { text: 4.5, graphic: 3 } as const;

const RGBA = /^rgba\((\d+),(\d+),(\d+),([\d.]+)\)$/;

/** A translucent `rgba(r,g,b,a)` laid over a `#RRGGBB` colour, as the eye sees the two. */
export const over = (rgba: string, under: string): string => {
  const parts = RGBA.exec(rgba);
  if (parts === null) throw new Error(`Expected rgba(r,g,b,a), got ${rgba}`);
  const alpha = Number(parts[4]);
  const mixed = [1, 2, 3].map((at) => {
    const below = Number.parseInt(under.slice(at * 2 - 1, at * 2 + 1), 16);
    return Math.round(Number(parts[at]) * alpha + below * (1 - alpha));
  });
  return `#${mixed.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
};
