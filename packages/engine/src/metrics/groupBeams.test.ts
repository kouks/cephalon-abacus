import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { add, mod } from '@/testing/build';
import { groupSetupOf } from '@/testing/group';
import { attackOf, simulateBuild } from '@/testing/metrics';

type Place = readonly [x: number, y: number];

const DOUBLE = mod('double', [add('multishot', 1)]);
const WIDE = mod('wide', [add('aoeRadius', 0.5)]);

type Beaming = {
  /** The brutes' places, the target's first. */
  readonly at: readonly Place[];
  readonly beam?: object;
  readonly locksOn?: object;
  readonly change?: object;
  readonly modules?: readonly { readonly id: string }[];
  readonly mode: string;
};

/** What each brute takes from one tick, with no crits or procs. */
const takenOf = ({ at, beam = {}, locksOn, change = {}, modules = [], mode }: Beaming) => {
  const attack = attackOf('beam', {
    ...{ critChance: 0, statusChance: 0, fireRate: 0.01, damage: { impact: 10 } },
    shotType: 'continuous',
    beam: { rampStartPct: 1, rampTime: 0.1, decayDelay: 0, decayTime: 0, ...beam },
    flags: ['mergeMultishotHits'],
    ...(locksOn && { locksOn }),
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

  it('strikes all in its radius, and goes through none at any punch-through: the Torid’s form', () => {
    const at: Place[] = [TARGET, [2, 10], [0, 12.4]];
    const change = { punchThrough: 5 };
    const none = { ...change, throughBodies: 'none' };
    expectShares({ at, beam: { radius: 2.3 }, change: none }, [1, 1, 0]);
    expectShares({ at, change }, [1, 0, 1]);
  });

  it('goes through every body in its range at no punch-through: the Phantasma', () => {
    const at: Place[] = [TARGET, BEHIND, [0, 13], [0, 14.5], BESIDE];
    const change = { throughBodies: 'all', range: 14 };
    expectShares({ at, change }, [1, 1, 1, 0, 0]);
  });

  it('bursts around the last enemy it hits, once on each: the Glaxion Vandal', () => {
    const at: Place[] = [TARGET, BEHIND, [1, 13], [-2, 10]];
    const beam = { radius: 2 };
    const modules = [DOUBLE];
    // Alone at the target, 2 m reach the one behind it and the one beside it, at one beam of the two.
    expectShares({ at, beam, modules }, [2, 1, 0, 1]);
    // Through the target, they are the one behind it's: the beam's two there, one past it.
    expectShares({ at, beam, modules, change: { punchThrough: 0.5 } }, [2, 2, 1, 0]);
    // A beam that doesn't get to the one behind still bursts on the target.
    const short = { punchThrough: 0.5, range: 11 };
    expectShares({ at, beam, modules, change: short }, [2, 1, 0, 1]);
  });

  it('bursts as wide as radius mods make it', () => {
    const at: Place[] = [TARGET, [2.9, 10]];
    expectShares({ at, beam: { radius: 2 } }, [1, 0]);
    expectShares({ at, beam: { radius: 2 }, modules: [WIDE] }, [1, 1]);
  });
});

describe.each(['expected', 'montecarlo'])('a beam for each enemy near its aim, in %s', (mode) => {
  const [tick = 0] = takenOf({ at: [TARGET], mode });
  const locksOn = { targets: 2, angle: 10 };
  const sharesOf = (beaming: Omit<Beaming, 'mode'>) =>
    takenOf({ locksOn, ...beaming, mode }).map((taken) => Math.round((taken / tick) * 1e6) / 1e6);

  it('goes to the two nearest it, within its angle: the Boar’s form (ABA-588)', () => {
    expect(sharesOf({ at: [TARGET, [1, 10], [-1.5, 10], [2.5, 10]] })).toEqual([1, 1, 1, 0]);
    expect(sharesOf({ at: [TARGET, [1.5, 10], [-1, 10], [0.5, 10]] })).toEqual([1, 0, 1, 1]);
    expect(sharesOf({ at: [TARGET, [1, 10], [2.5, 10]] })).toEqual([1, 1, 0]);
  });

  it('is one beam at one enemy, and reaches none past its range or behind its target', () => {
    expect(sharesOf({ at: [TARGET] })).toEqual([1]);
    expect(sharesOf({ at: [TARGET, BEHIND, [1, 12]], change: { range: 11 } })).toEqual([1, 0, 0]);
    expect(sharesOf({ at: [TARGET, BEHIND] })).toEqual([1, 0]);
    expect(sharesOf({ at: [TARGET, [1, 11.5]] })).toEqual([1, 1]);
    const far: Place[] = [TARGET, [0.5, 12], [1, 10], [-1, 10]];
    expect(sharesOf({ at: far, change: { range: 11 } })).toEqual([1, 0, 1, 1]);
  });

  it('goes through its enemy and chains from it as the first does', () => {
    const at: Place[] = [TARGET, [1, 10], [1.2, 12]];
    const one = { targets: 1, angle: 10 };
    expect(sharesOf({ at, locksOn: one })).toEqual([1, 1, 0]);
    expect(sharesOf({ at, locksOn: one, change: { punchThrough: 0.5 } })).toEqual([1, 1, 1]);
    const chain = { targets: 1, range: 1.2, share: 0.5 };
    expect(sharesOf({ at: [TARGET, [1, 10]], beam: { chain } })).toEqual([1.5, 1.5]);
  });
});
