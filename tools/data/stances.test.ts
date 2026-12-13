import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import type { Stance, StanceHit } from '#data/schema/stance.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

/** The library's stances before the importer wrote every class's combos without one (ABA-332). */
const SEED_STANCES = [
  'stanceless-heavy-blade',
  'stanceless-nikana',
  'stanceless-polearm',
  'stanceless-dagger',
  'stanceless-glaive',
  'cleaving-whirlwind',
  'blind-justice',
  'bleeding-willow',
  'exalted-blade',
];

const describeHit = (hit: StanceHit) =>
  [
    `${hit.count === 1 ? '' : `${hit.count}x `}${Math.round(hit.multiplier * 100)}%`,
    ...Object.entries(hit.physical ?? {}).map(([type, times]) => `${type} x${times}`),
    ...(hit.statusMultiplier === undefined ? [] : [`status x${hit.statusMultiplier}`]),
    ...(hit.forcedProcs ?? []).map(({ status }) => `+${status}`),
    ...(hit.kind === undefined ? [] : [hit.kind]),
  ].join(' ');

const describeCombo = ({ input, name, duration, swings }: Stance['combos'][number]) =>
  [
    `${input}${name === undefined ? '' : ` ${name}`} ${duration === undefined ? '?' : `${duration} s`}`,
    ...swings.map(
      ({ hits, seconds }) =>
        `${hits.map(describeHit).join(', ')}${seconds === undefined ? '' : ` (${seconds} s)`}`,
    ),
  ].join(' | ');

const describeStance = ({ name, class: weaponClass, combos }: Stance) => [
  `${name}: ${weaponClass}`,
  ...combos.map(describeCombo),
];

describe('the seed stances', () => {
  it('have the hits of the wiki’s Module:Stances/data, and the game’s where it differs (ABA-119 to ABA-121, ABA-151)', () => {
    const seed = SEED_STANCES.map((id) => must(library.stances.get(id), `No stance ${id}`));
    expect(seed.map(describeStance)).toMatchInlineSnapshot(`
      [
        [
          "Heavy Blade (no stance): heavy-blade",
          "neutral Crowd Fall 2.25 s | 300% slash x1.25 | 400% slash x1.25 | 500% +knockdown, 100% slam",
          "forward Crowd Fall 2.25 s | 300% slash x1.25 | 400% slash x1.25 | 500% +knockdown, 100% slam",
          "block Crowd Fall 2.25 s | 300% slash x1.25 | 400% slash x1.25 | 500% +knockdown, 100% slam",
          "forward-block Crowd Fall 2.25 s | 300% slash x1.25 | 400% slash x1.25 | 500% +knockdown, 100% slam",
        ],
        [
          "Nikana (no stance): nikana",
          "neutral ? | 100% (0.482 s) | 200% (0.434 s)",
          "forward ? | 100% | 200%",
          "block ? | 100% | 200%",
          "forward-block ? | 100% | 200%",
        ],
        [
          "Polearm (no stance): polearm",
          "neutral ? | 100% (0.588 s) | 100% (0.638 s) | 2x 100% (0.438 s) | 100% (0.545 s)",
          "forward ? | 100% | 100% | 2x 100% | 100%",
          "block ? | 100% | 100% | 2x 100%",
          "forward-block ? | 100% | 100% | 2x 100% | 100%",
        ],
        [
          "Dagger (no stance): dagger",
          "neutral ? | 100% puncture x2 (0.276 s) | 300% slash x2 (0.206 s) | 100% slash x1.5 (0.404 s) | 200% +bleed (0.517 s)",
          "forward ? | 100% puncture x2 | 300% slash x2 | 100% slash x1.5 | 200% +bleed",
          "forward-block ? | 100% puncture x2 | 300% slash x2 | 100% slash x1.5 | 200% +bleed",
        ],
        [
          "Glaive (no stance): glaive",
          "neutral Ruin ? | 200% (0.68 s) | 300% (0.68 s) | 400% impact x1.1 puncture x1.1 slash x1.1 +lifted (0.806 s) | 400% (0.872 s)",
          "forward Ruin ? | 200% | 300% | 400% impact x1.1 puncture x1.1 slash x1.1 +lifted | 400%",
          "block Ruin ? | 200% | 300% | 400% impact x1.1 puncture x1.1 slash x1.1 +lifted | 400%",
          "forward-block Ruin ? | 200% | 300% | 400% impact x1.1 puncture x1.1 slash x1.1 +lifted | 400%",
        ],
        [
          "Cleaving Whirlwind: heavy-blade",
          "neutral Crowd Fall 2.25 s | 300% (0.587 s) | 400% (0.947 s) | 500% +knockdown, 100% slam (0.587 s)",
          "forward Broken Bull 5.7 s | 2x 100% spin | 2x 100% spin | 100% spin, 200% spin | 2x 200% spin | 200% spin, 200% +knockback spin | 0%",
          "block Drifting Stampede 1.9 s | 400% slash x1.25, 100% slam (0.883 s) | 500% slash x1.25 +ragdoll (0.964 s)",
          "forward-block Sundered Tusk 2.7 s | 500% slash x1.25 +knockback, 100% slam | 300% slash x1.25, 100% slash x1.25, 100% slam, 200% slash x1.25, 100% slam, 400% slash x1.25 +lifted, 100% +knockback slam",
        ],
        [
          "Blind Justice: nikana",
          "neutral Guiding Light 2.6 s | 300% slash x2 +knockback | 200% slash x2 | 2x 200% | 2x 200% | 200% +bleed, 400% +knockdown",
          "forward Zatōs Creed 3.05 s | 100% | 100% spin, 200% spin | 100% spin, 200% spin, 300% status x2 +lifted | 300%",
          "block Destined Path 1.7 s | 100%, 200% | 100%, 200%, 200% +knockback +bleed | 400% slash x2 +ragdoll",
          "forward-block Heeding Call 2.45 s | 5x 100% | 300% slash x2 +knockback | 200%, 400% +knockdown, 100% slam",
        ],
        [
          "Bleeding Willow: polearm",
          "neutral Lethal Gust 0.95 s | 100% | 2x 100%, 200%",
          "forward Lethal Gust 0.95 s | 100% | 2x 100%, 200%",
          "block Lethal Gust 0.95 s | 100% | 2x 100%, 200%",
          "forward-block Drifting Steel 3.5 s | 100% +knockback, 300% +knockback | 200% slash x1.5 | 200%, 2x 100% | 200% +bleed spin, 400% +knockdown thrust",
        ],
        [
          "Exalted Blade: exalted-weapon",
          "neutral Cutting Poise 3.2 s | 300%, 300% ranged | 300%, 100% ranged | 200%, 100% ranged | 100%, 100% ranged | 300% +knockdown, 300% ranged",
          "forward Lancing Justice 1.4 s | 100%, 100% ranged | 100%, 100% ranged | 100%, 100% ranged | 100%, 100% ranged",
          "block Equal Laceration 2.8 s | 300%, 300% ranged | 200%, 200% ranged | 300% +ragdoll, 300% ranged",
          "forward-block Virtuous Slash 2.4 s | 200%, 200% ranged | 100%, 100% ranged | 100%, 100% ranged | 200%, 200% ranged",
        ],
      ]
    `);
  });
});
