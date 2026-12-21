import { describe, expect, it } from 'vitest';

import { AA, contrast, luminance, over } from './contrast';
import { DARK } from './palette';
import { PENDING_FADE } from './tokens';

const { surface, text, accent, feedback, line, crit, status, build, rarity } = DARK;

type Pair = { readonly what: string; readonly fore: string; readonly back: string };

const on = (fores: Record<string, string>, backs: Record<string, string>, prefix: string) =>
  Object.entries(fores).flatMap(([f, fore]) =>
    Object.entries(backs).map(([b, back]) => ({ what: `${prefix}.${f} on ${b}`, fore, back })),
  );

/** A colour faded over what is under it: to `PENDING_FADE`, as a gain being worked out is. */
const faded = (hex: string, under: string, opacity = PENDING_FADE) => {
  const rgb = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
  return over(`rgba(${rgb.join(',')},${String(opacity)})`, under);
};

/** The tutorial's glow where it is densest, its two layers over each other (`Ring.css.ts`). */
const glowOn = (under: string) => faded(accent.base, faded(accent.base, under, 0.32), 0.16);

/** A mod card's gain pill, its words and all, faded over the card while its gains are fought. */
const pendingOn = (name: string, r: (typeof rarity)[keyof typeof rarity]) =>
  Object.entries({ from: r.from, to: r.to }).flatMap(([card, back]) =>
    on(
      { sub: faded(r.sub, back), gain: faded(r.gain, back) },
      { [card]: faded(over(r.chip, back), back) },
      `${name} pending`,
    ),
  );

const grounds = { ground: surface.ground, panel: surface.panel };
const onSurfaces = { primary: text.primary, secondary: text.secondary, muted: text.muted };

const TEXT: readonly Pair[] = [
  ...on(onSurfaces, surface, 'text'),
  ...on(
    { text: accent.text, hover: accent.hover },
    { ...grounds, selected: surface.selected },
    'accent',
  ),
  { what: 'accent.onWash on wash', fore: accent.onWash, back: accent.wash },
  { what: 'accent.text on wash (a chosen card’s label)', fore: accent.text, back: accent.wash },
  { what: 'accent.on on base', fore: accent.on, back: accent.base },
  { what: 'text.inverse on primary', fore: text.inverse, back: text.primary },
  {
    what: 'text.inverse on secondary (a hovered primary button)',
    fore: text.inverse,
    back: text.secondary,
  },
  { what: 'text.inverse on danger (a danger button)', fore: text.inverse, back: feedback.danger },
  {
    what: 'text.inverse on warning (an out-of-date tag)',
    fore: text.inverse,
    back: feedback.warning,
  },
  ...on(feedback, grounds, 'feedback'),
  // What deletes, in a menu on the raised ground, and on its own ground while focused (ABA-501).
  ...on(
    { danger: feedback.danger },
    { raised: surface.raised, danger: surface.danger },
    'feedback',
  ),
  ...Object.entries(rarity).flatMap(([name, r]) =>
    on({ ink: r.ink, sub: r.sub, gain: r.gain }, { from: r.from, to: r.to }, name),
  ),
  ...Object.entries(rarity).flatMap(([name, r]) => pendingOn(name, r)),
  // An arcane's card is the app's panel, its hexagon raised on it (ABA-237).
  ...Object.entries(rarity).flatMap(([name, r]) =>
    on({ onPanel: r.onPanel }, { panel: surface.panel, raised: surface.raised }, name),
  ),
  // A raised drain sits on its chip, which darkens or lightens the card under it.
  ...Object.entries(rarity).flatMap(([name, r]) =>
    on({ loss: r.loss }, { from: over(r.chip, r.from), to: over(r.chip, r.to) }, `${name} chip`),
  ),
];

const GRAPHIC: readonly Pair[] = [
  ...on(
    { control: line.control, focus: accent.base },
    { ...grounds, raised: surface.raised },
    'line',
  ),
  // The tutorial's ring, in its own glow (ABA-648).
  ...on(
    { ring: accent.base },
    {
      ground: glowOn(surface.ground),
      panel: glowOn(surface.panel),
      raised: glowOn(surface.raised),
    },
    'tutorial',
  ),
  ...on(crit, grounds, 'crit'),
  ...on(status, grounds, 'status'),
  // A compared build's column head, lines, rods and legend keys, on the sheet and its group rows.
  ...on(build, { ...grounds, raised: surface.raised }, 'build'),
  ...Object.entries(rarity).flatMap(([name, r]) =>
    on({ accent: r.accent }, { from: r.from, to: r.to }, name),
  ),
];

describe('contrast', () => {
  it('is 21:1 from black to white, and 1:1 to itself', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrast('#5CC8E8', '#5CC8E8')).toBe(1);
    expect(luminance('#FFFFFF')).toBeCloseTo(1, 10);
  });

  it('refuses a colour it cannot read', () => {
    expect(() => luminance('rgb(0,0,0)')).toThrow('Expected #RRGGBB');
    expect(() => over('#000000', '#FFFFFF')).toThrow('Expected rgba');
  });

  it('lays a translucent colour over another', () => {
    expect(over('rgba(0,0,0,0.5)', '#FFFFFF')).toBe('#808080');
    expect(over('rgba(255,255,255,0.45)', '#000000')).toBe('#737373');
  });
});

describe('the dark theme', () => {
  it.each(TEXT)('$what is readable text', ({ fore, back }) => {
    expect(contrast(fore, back)).toBeGreaterThanOrEqual(AA.text);
  });

  it.each(GRAPHIC)('$what stands out as a graphic', ({ fore, back }) => {
    expect(contrast(fore, back)).toBeGreaterThanOrEqual(AA.graphic);
  });

  it('tells each crit tier from the next by lightness, not hue alone', () => {
    const tiers = Object.values(crit);
    const steps = tiers.slice(1).map((tier, i) => contrast(tier, tiers[i] ?? tier));
    for (const step of steps) expect(step).toBeGreaterThanOrEqual(1.15);
  });
});
