import { describe, expect, it } from 'vitest';

import { add, mod } from '@/testing/build';
import { attackOf, simulateBuild } from '@/testing/metrics';

type Fight = {
  readonly fireRate: number;
  readonly duration: number;
  readonly multishot?: number;
  readonly modules?: readonly { readonly id: string }[];
};

/** The test rifle with 100 Blast, sure to proc it with every pellet, at the neutral dummy. */
const fightWith = ({ fireRate, duration, multishot = 1, modules = [] }: Fight) =>
  simulateBuild({
    attacks: [attackOf('normal', { damage: { blast: 100 }, statusChance: 1, fireRate, multishot })],
    modules,
    scenario: { duration },
  });

/** When each Blast stack went off, and what it dealt. */
const blastsOf = ({ ticks }: ReturnType<typeof fightWith>) =>
  ticks
    .filter(({ status }) => status === 'detonate')
    .map(({ t, share, damage }) => [t, share, Math.round(damage * 1000) / 1000]);

describe('Blast in a fight: fuses (the wiki’s Blast page, ABA-29)', () => {
  it('goes off once, 1.5 s after its proc, for 30% of its seed', () => {
    expect(blastsOf(fightWith({ fireRate: 0.01, duration: 5 }))).toEqual([[1.5, 1, 30]]);
  });

  it('goes off later with status duration: 3 s with +100%', () => {
    const lasting = mod('lasting', [add('status.duration', 1)]);
    const blasts = blastsOf(fightWith({ fireRate: 0.01, duration: 5, modules: [lasting] }));
    expect(blasts).toEqual([[3, 1, 30]]);
  });

  it('goes off all at once at 10 stacks, and not again when the fuses run out', () => {
    const blasts = blastsOf(fightWith({ fireRate: 0.01, duration: 5, multishot: 10 }));
    expect(blasts).toEqual(Array.from({ length: 10 }, () => [0, 1, 30]));
  });

  it('goes off before a shot at the same moment, which would clear a stack that has just ended', () => {
    const times = blastsOf(fightWith({ fireRate: 1 / 1.5, duration: 4 })).map(([t]) => t);
    expect(times).toEqual([1.5, 3]);
  });
});
