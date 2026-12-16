import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import type { HitTrace } from '@/trace/hitTrace';
import { add, mod } from '@/testing/build';
import { attackOf, measureBuild, simulateBuild } from '@/testing/metrics';

/** A melee weapon whose combo lasts 5 s. */
const MELEE = { range: 2.9, comboDuration: 5, followThrough: 0.6, stanceClass: 'heavy-blade' };

/** Two swings a second, and a heavy attack that winds up for 0.5 s and takes a second after. */
const SWING = attackOf('normal', { fireRate: 2, ammoCost: 0, statusChance: 0 });
const HEAVY = attackOf('heavy', {
  damage: { impact: 90, puncture: 90, slash: 120 },
  trigger: 'charge',
  chargeTime: 0.5,
  afterCharge: 'fireDelay',
  fireRate: 1,
  ammoCost: 0,
  statusChance: 0,
  flags: ['heavy'],
});

/** A dagger's heavy attack: two hits, the first setting off the second, each a heavy one. */
const TWO_HITS = [
  { ...HEAVY, linkedAttacks: ['heavy-second'] },
  { ...HEAVY, id: 'heavy-second', name: 'heavy-second' },
];

const ENABLED = add('tennokai.enabled', 1, { op: 'ADD' });
/** Discipline's Merit: an opportunity each 4 swings that land. */
const MERIT = add('tennokai.every', 4, { op: 'ADD' });
/** Master's Edge: +60% on Tennokai attacks alone, with Pressure Point. */
const EDGE = add('damage.base', 0.6, {
  op: 'STACKING_MULTIPLY',
  filter: { attackTags: ['tennokai'] },
});

type Setup = {
  readonly heavy?: readonly object[];
  readonly effects?: readonly object[];
  readonly build?: object;
  readonly duration?: number;
  readonly oneAtATime?: boolean;
};

const setupOf = ({ heavy = [HEAVY], effects = [ENABLED, MERIT], build = {}, ...rest }: Setup) => ({
  attacks: [SWING, ...heavy],
  weaponChange: { melee: MELEE },
  modules: [mod('build', effects)],
  build,
  scenario: { duration: rest.duration ?? 20 },
  assumptions: { heavyKeepsWholeCount: false, tennokaiOneAtATime: rest.oneAtATime ?? false },
});

const isHeavy = ({ factors }: HitTrace) => factors.some(({ name }) => name === 'combo');

const dealt = ({ perType }: HitTrace) => [...perType.values()].reduce((sum, each) => sum + each, 0);

/** When each heavy attack of a fight landed. */
const heaviesOf = (setup: Setup) =>
  simulateBuild(setupOf(setup))
    .trace.filter(isHeavy)
    .map(({ t }) => t);

const ON_OPPORTUNITY = { heavyOnOpportunity: true };

describe('Tennokai in a fight (BIBLE §12)', () => {
  it('opens an opportunity each 4 swings with Discipline’s Merit, for a heavy attack on it', () => {
    // Swings at 0 to 1.5 s, the heavy attack's wind-up to 2.5 s, and its second; four more.
    expect(heaviesOf({ build: ON_OPPORTUNITY, duration: 6.2 })).toEqual([2.5, 6]);
  });

  it('keeps the count: it only climbs, from 20 at 2x', () => {
    const { trace } = simulateBuild(setupOf({ build: { ...ON_OPPORTUNITY, combo: 20 } }));
    const combos = trace.map(({ combo = 0 }) => combo);
    expect(trace.filter(isHeavy).length).toBeGreaterThan(3);
    expect(combos[0]).toBe(2);
    expect(combos).toEqual(combos.toSorted((a, b) => a - b));
  });

  it('keeps the count with a heavy attack of two hits, each hit a Tennokai one', () => {
    const effects = [ENABLED, MERIT, EDGE];
    const setup = { heavy: TWO_HITS, effects, build: { ...ON_OPPORTUNITY, combo: 20 } };
    const { trace } = simulateBuild(setupOf(setup));
    const combos = trace.map(({ combo = 0 }) => combo);
    expect(trace.filter(isHeavy).length).toBeGreaterThan(6);
    expect(combos).toEqual(combos.toSorted((a, b) => a - b));
  });

  it('opens one with the 15% chance, in expected value each 1 / 0.15 swings: the 7th', () => {
    const effects = [ENABLED];
    expect(heaviesOf({ effects, build: ON_OPPORTUNITY, duration: 4.2 })).toEqual([4]);
  });

  it('with Dreamer’s Wrath’s +50%, at 15% × 1.5 = 22.5%: the 5th', () => {
    const effects = [ENABLED, add('tennokai.chance', 0.5, { op: 'STACKING_MULTIPLY' })];
    expect(heaviesOf({ effects, build: ON_OPPORTUNITY, duration: 3.2 })).toEqual([3]);
  });

  it('swings none without a heavy rule or `heavyOnOpportunity`', () => {
    expect(heaviesOf({ duration: 6.2 })).toEqual([]);
  });

  it('makes a rotation’s heavy attack a Tennokai one, which its own follows at the count kept', () => {
    const effects = [ENABLED, MERIT, EDGE];
    const { trace } = simulateBuild(setupOf({ effects, build: { heavyAt: 2 }, duration: 12.2 }));
    const heavies = trace.filter(isHeavy);
    expect(heavies.map(({ combo }) => combo)).toEqual([2, 2]);
    const [tennokai, own] = heavies.map(dealt);
    expect(tennokai).toBeCloseTo(1.6 * (own ?? 0), 9);
  });

  it('counts the swings in one toward the next (T-132), and none with `tennokaiOneAtATime`', () => {
    // Each 3 swings, a 2 s window: the 18th swing's is up at the heavy attack only where it opens.
    const build = { heavyAt: 2 };
    const effects = [ENABLED, add('tennokai.every', 3, { op: 'ADD' })];
    expect(heaviesOf({ effects, build, duration: 12.2 })).toEqual([10.5, 12]);
    expect(heaviesOf({ effects, build, duration: 12.2, oneAtATime: true })).toEqual([10.5]);
  });
});

const stepsOf = (setup: Setup) => simulateBuild(setupOf(setup)).timeline.tennokai;

describe('Tennokai on the fight’s timeline (ABA-430)', () => {
  it('is 1 while an opportunity is up, and 0 again once a heavy attack takes it', () => {
    expect(stepsOf({ build: ON_OPPORTUNITY, duration: 6.2 })).toEqual([
      { t: 0, value: 0 },
      { t: 1.5, value: 1 },
      { t: 2.5, value: 0 },
      { t: 5, value: 1 },
      { t: 6, value: 0 },
    ]);
  });

  it('runs one out after its 2 s where no heavy attack takes it, and goes on counting (T-132)', () => {
    // Its 3 swings count, so the 4th, as it runs out, opens the next: T-132's 3 swings, 1 hit left.
    expect(stepsOf({ build: { heavyAt: 2 }, duration: 7.2 })).toEqual([
      { t: 0, value: 0 },
      { t: 1.5, value: 1 },
      { t: 3.5, value: 0 },
      { t: 3.5, value: 1 },
      { t: 5.5, value: 0 },
      { t: 5.5, value: 1 },
    ]);
  });

  it('has none where the fight plays none: with no heavy attack to take one, or no Tennokai', () => {
    expect(stepsOf({ duration: 6.2 })).toBeUndefined();
    expect(stepsOf({ effects: [], build: ON_OPPORTUNITY, duration: 6.2 })).toBeUndefined();
  });
});

const rotationOf = (setup: Setup) => measureBuild(setupOf(setup));

describe('Tennokai in closed form (BIBLE §12)', () => {
  it('has a Tennokai heavy attack each cycle where Discipline’s Merit’s 4 swings fit the window', () => {
    const { rotation } = rotationOf({ build: { heavyAt: 2 } });
    expect(rotation?.tennokai).toBe(1);
    expect(
      rotation?.steps.map(({ attackId, combo, count, tennokai }) => [
        attackId,
        combo,
        count,
        tennokai,
      ]),
    ).toEqual([
      ['normal', 1, 20, undefined],
      ['heavy', 2, 1, true],
      ['heavy', 2, 1, undefined],
    ]);
  });

  it('gives each hit of a two-hit heavy attack Tennokai’s bonuses', () => {
    const effects = [ENABLED, MERIT, EDGE];
    const { rotation } = rotationOf({ heavy: TWO_HITS, effects, build: { heavyAt: 2 } });
    const [tennokai, own] = rotation?.steps.slice(1).map(({ perShot }) => perShot) ?? [];
    expect(tennokai).toBeCloseTo(1.6 * (own ?? 0), 9);
  });

  it('has one where any of the window’s 4 swings opens one at 15%: 1 − 0.85⁴', () => {
    const { rotation } = rotationOf({ effects: [ENABLED], build: { heavyAt: 2 } });
    expect(rotation?.tennokai).toBeCloseTo(1 - 0.85 ** 4, 12);
  });

  it('winds a Tennokai heavy attack up at its base speed, with no wind-up bonus', () => {
    const effects = [ENABLED, MERIT, add('heavy.windUp', 1, { op: 'STACKING_MULTIPLY' })];
    const { rotation } = rotationOf({ effects, build: { heavyAt: 2 } });
    expect(rotation?.steps.slice(1).map(({ seconds }) => seconds)).toEqual([1.5, 1.25]);
  });

  it('says what it leaves out: the wind-up’s speed-up, and the heavy attacks on opportunities', () => {
    const { warnings } = rotationOf({ build: { heavyAt: 2, ...ON_OPPORTUNITY } });
    expect(warnings.filter(({ code }) => code === 'leftOut')).toEqual([
      { code: 'leftOut', attackId: 'normal', what: 'tennokaiWindUp' },
      { code: 'leftOut', attackId: 'normal', what: 'tennokaiHeavies' },
    ]);
  });

  it('deals what a fight does, cycle by cycle', () => {
    const effects = [ENABLED, MERIT, EDGE];
    const { rotation } = rotationOf({ effects, build: { heavyAt: 2 } });
    const duration = 2 * (rotation?.cycleTime ?? 0) - 0.25;
    const fight = simulateBuild(setupOf({ effects, build: { heavyAt: 2 }, duration }));
    expect(fight.direct).toBeCloseTo(2 * (rotation?.perCycle ?? 0), 6);
  });
});

it('never lowers a rotation’s expected damage a cycle, with any heavy rule, rank or efficiency', () => {
  const perCycle = (effects: readonly object[], heavyAt: number) =>
    rotationOf({ effects, build: { heavyAt } }).rotation?.perCycle ?? 0;
  fc.assert(
    fc.property(
      fc.integer({ min: 2, max: 6 }),
      fc.option(fc.integer({ min: 1, max: 7 }), { nil: undefined }),
      fc.double({ min: 0, max: 0.9, noNaN: true }),
      (heavyAt, every, efficiency) => {
        const kept = [add('heavy.efficiency', efficiency, { op: 'ADD' })];
        const merit = every === undefined ? [] : [add('tennokai.every', every, { op: 'ADD' })];
        const enabled = perCycle([...kept, ENABLED, EDGE, ...merit], heavyAt);
        expect(enabled).toBeGreaterThanOrEqual(perCycle(kept, heavyAt));
      },
    ),
    { numRuns: 25 },
  );
});
