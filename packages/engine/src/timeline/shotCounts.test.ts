import { describe, expect, it } from 'vitest';

import { add, mod } from '@/testing/build';
import { attackOf, BLAST, GRENADE, simulateBuild } from '@/testing/metrics';

/** Shotgun Chipflip at rank 5: +150% critical chance on 3 weak point hits, damage on 3 others. */
const buff = (bucket: string, trigger: string) =>
  add(bucket, 1.5, {
    condition: {
      trigger,
      target: 'self',
      stacks: { max: 1, perTrigger: 1, decay: 'all', duration: 5 },
    },
  });
const CHIPFLIP = {
  ...mod('shotgun-chipflip', [
    buff('crit.chance', 'onThreeWeakPointHits'),
    buff('crit.damage', 'onThreeOtherHits'),
  ]),
  kind: 'arcane',
};

type Setup = {
  readonly attack?: object;
  readonly attacks?: readonly object[];
  readonly head?: number;
  readonly module?: object;
};

/** How much of Heads I Win, then of Tails You Lose, the first shot of a fight gave. */
const given = ({ attack = {}, attacks, head = 0, module = {} }: Setup) => {
  const { trace } = simulateBuild({
    modules: [{ ...CHIPFLIP, ...module }],
    attacks: attacks ?? [attackOf('normal', { shotType: 'hitscan', ...attack })],
    scenario: { duration: 0.2, aim: { head, body: 1 - head } },
  });
  const { switches = [] } = trace.at(-1) ?? {};
  return switches.map(({ stacks }) => stacks);
};

describe('Shotgun Chipflip in a fight (the wiki’s page, ABA-536)', () => {
  it('gives critical chance for 3 pellets on weak points, critical damage for 3 elsewhere', () => {
    expect(given({ attack: { multishot: 3 }, head: 1 })).toEqual([1, 0]);
    expect(given({ attack: { multishot: 3 } })).toEqual([0, 1]);
  });

  it('gives nothing for 2 pellets', () => {
    expect(given({ attack: { multishot: 2 }, head: 1 })).toEqual([0, 0]);
  });

  it('gives each as likely as 3 of the pellets land there: 5 in 16 for 4 at half on the head', () => {
    expect(given({ attack: { multishot: 4 }, head: 0.5 })).toEqual([0.3125, 0.3125]);
  });

  it('gives both with one shot, 3 of 12 pellets on each', () => {
    const [heads = 0, tails = 0] = given({ attack: { multishot: 12 }, head: 0.5 });
    expect(heads).toBeCloseTo(1 - (1 + 12 + 66) / 4096, 10);
    expect(tails).toBeCloseTo(heads, 10);
  });

  it('counts a beam’s merged pellets as enough', () => {
    const beam = { rampStartPct: 1, rampTime: 0.1, decayDelay: 0, decayTime: 0 };
    const held = { trigger: 'held', shotType: 'continuous', beam, multishot: 2 };
    expect(given({ attack: { ...held, flags: ['mergeMultishotHits'] } })).toEqual([0, 1]);
  });

  it('counts a direct hit and the explosion it sets off as two', () => {
    const exploding = (multishot: number) =>
      given({ attacks: [{ ...GRENADE, shotType: 'projectile', multishot }, BLAST] });
    expect(exploding(1)).toEqual([0, 0]);
    expect(exploding(2)).toEqual([0, 1]);
  });

  it('doesn’t count the extra hits a module makes', () => {
    const lash = { id: 'extra', pct: 0.3, damageType: 'toxin', procRule: 'never' };
    const spawns = [{ ...lash, critRule: 'never', factionRule: 'again' }];
    expect(given({ attack: { multishot: 2 }, module: { spawns } })).toEqual([0, 0]);
  });
});
