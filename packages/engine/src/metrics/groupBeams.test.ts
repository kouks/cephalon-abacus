import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { add, mod } from '@/testing/build';
import { groupSetupOf } from '@/testing/group';
import { attackOf, simulateBuild } from '@/testing/metrics';

type Place = readonly [x: number, y: number];

const DOUBLE = mod('double', [add('multishot', 1)]);

type Beaming = {
  /** The brutes' places, the target's first. */
  readonly at: readonly Place[];
  readonly beam?: object;
  readonly change?: object;
  readonly modules?: readonly { readonly id: string }[];
  readonly mode: string;
};

/** What each brute takes from one tick, with no crits or procs. */
const takenOf = ({ at, beam = {}, change = {}, modules = [], mode }: Beaming) => {
  const attack = attackOf('beam', {
    ...{ critChance: 0, statusChance: 0, fireRate: 0.01, damage: { impact: 10 } },
    shotType: 'continuous',
    beam: { rampStartPct: 1, rampTime: 0.1, decayDelay: 0, decayTime: 0, ...beam },
    flags: ['mergeMultishotHits'],
    ...change,
  });
  const placed = at.map(([x, y]) => ({ id: 'brute', x, y }));
  const group = { placed, targeting: { rule: 'value' } };
  const scenario = { duration: 0.5, mode, group };
  const fight = simulateBuild({
    ...groupSetupOf({ attacks: [attack], modules, scenario }),
    modules,
  });
  return must(fight.timeline.group, 'A group fight').enemies.map(
    ({ taken }) => taken.asTarget + taken.splash,
  );
};

const TARGET: Place = [0, 10];
const BEHIND: Place = [0, 11.5];
const BESIDE: Place = [5, 10];

describe.each(['expected', 'montecarlo'])('a beam’s sets of chains, in %s (BIBLE §18)', (mode) => {
  const [tick = 0] = takenOf({ at: [TARGET], mode });
  const expectShares = (beaming: Omit<Beaming, 'mode'>, shares: readonly number[]) => {
    const taken = takenOf({ ...beaming, mode });
    shares.forEach((share, each) => expect((taken[each] ?? 0) / tick).toBeCloseTo(share, 9));
  };

  it('start from each enemy it goes through, and reach the target: the Kuva Nukor', () => {
    const beam = { chain: { targets: 2, range: 9, share: 0.5 } };
    const at = [TARGET, BEHIND, BESIDE];
    expect(tick).toBeGreaterThan(0);
    expectShares({ at, beam }, [1, 0.5, 0.5]);
    expectShares({ at, beam, change: { punchThrough: 0.5 } }, [1.5, 1.5, 1]);
  });

  it('hop on from each enemy it goes through: the Amprex', () => {
    const beam = { chain: { targets: 3, range: 4, share: 0.5, hops: true } };
    const at: Place[] = [TARGET, BEHIND, [0, 15]];
    // From the target: 0.5 behind it, 0.25 on the last. From the one behind: 0.5 on the target.
    expectShares({ at, beam, change: { punchThrough: 0.5 } }, [1.5, 1.5, 0.25]);
  });

  it('start from none past its range', () => {
    const beam = { chain: { targets: 2, range: 9, share: 0.5 } };
    const change = { punchThrough: 0.5, range: 11 };
    expectShares({ at: [TARGET, BEHIND, BESIDE], beam, change }, [1, 0.5, 0.5]);
  });

  it('start from each enemy in its radius, without its multishot: the Torid’s form', () => {
    const beam = { radius: 2.3, chain: { targets: 2, range: 7, share: 0.5, hops: true } };
    const at: Place[] = [TARGET, [2, 10], BESIDE];
    // From the target, at 2 beams: 1, then 0.5. From the one beside it, at 1: 0.5, then 0.25.
    expectShares({ at, beam, modules: [DOUBLE] }, [2.5, 2, 0.75]);
  });

  it('strikes all in its radius at any punch-through, and goes through none', () => {
    const at: Place[] = [TARGET, [2, 10], [0, 12.4]];
    const change = { punchThrough: 5 };
    expectShares({ at, beam: { radius: 2.3 }, change }, [1, 1, 0]);
    expectShares({ at, change }, [1, 0, 1]);
  });
});
