import { describe, expect, it } from 'vitest';

import { add, mod } from '@/testing/build';
import { attackOf, simulateBuild } from '@/testing/metrics';
import type { HitTrace } from '@/trace/hitTrace';

/** Two swings a second, and a heavy attack that winds up for 0.5 s and takes a second after. */
const SWING = attackOf('normal', { fireRate: 2, ammoCost: 0, statusChance: 0 });
const HEAVY = attackOf('heavy', {
  trigger: 'charge',
  chargeTime: 0.5,
  afterCharge: 'fireDelay',
  fireRate: 1,
  ammoCost: 0,
  statusChance: 0,
  flags: ['heavy'],
});

/** A form that a heavy attack at 2x turns on, for 6 s. */
const FORM = {
  melee: { range: 2.9, comboDuration: 5, followThrough: 0.6, stanceClass: 'heavy-blade' },
  incarnon: {
    attacks: [],
    charge: { source: 'heavyAtCombo', combo: 2, duration: 6 },
    evolutions: [],
  },
};

/** Discipline's Merit: an opportunity each 4 swings that land. */
const MERIT = [add('tennokai.enabled', 1, { op: 'ADD' }), add('tennokai.every', 4, { op: 'ADD' })];

const fightOf = (build: object, weaponChange: object = FORM) =>
  simulateBuild({
    attacks: [SWING, HEAVY],
    weaponChange,
    modules: [mod('merit', MERIT)],
    build,
    scenario: { duration: 40 },
    assumptions: { heavyKeepsWholeCount: false },
  });

const isHeavy = ({ factors }: HitTrace) => factors.some(({ name }) => name === 'combo');

/** Each heavy attack of a fight: when, at what multiplier, and whether the form was on as it landed. */
const heaviesOf = (build: object, weaponChange?: object) =>
  fightOf(build, weaponChange)
    .trace.filter(isHeavy)
    .map(({ t, combo, incarnon }) => ({ t, combo, isForm: incarnon?.isForm }));

describe('a Tennokai heavy attack only to turn a melee form on (BIBLE §14, ABA-604)', () => {
  it('turns the form on again at the next opportunity after it runs out, and swings none besides', () => {
    const { trace, swaps = [] } = fightOf({ heavyOnOpportunity: 'form' });
    const heavies = heaviesOf({ heavyOnOpportunity: 'form' });
    expect(heavies.length).toBeGreaterThan(2);
    expect(swaps.filter(({ toForm }) => toForm).map(({ at }) => at)).toEqual(
      heavies.map(({ t }) => t),
    );
    expect(heavies.every(({ combo = 0, isForm }) => combo >= 2 && isForm === false)).toBe(true);
    // Each keeps the count, so it only climbs.
    const combos = trace.map(({ combo = 0 }) => combo);
    expect(combos).toEqual(combos.toSorted((a, b) => a - b));
  });

  it('waits for an opportunity at the multiplier, where the rotation’s own heavy attack doesn’t', () => {
    const [own] = heaviesOf({ heavyAt: 'form', combo: 20 });
    const [free] = heaviesOf({ heavyOnOpportunity: 'form', combo: 20 });
    expect(own?.t).toBe(0.5);
    // Swings at 0 to 1.5 s open one, and it winds up from 2 s.
    expect(free?.t).toBe(2.5);
  });

  it('leaves the rotation’s own rule alone, which still swings while the form is on', () => {
    const heavies = heaviesOf({ heavyOnOpportunity: 'form', heavyAt: 3 });
    expect(heavies.some(({ combo, isForm }) => combo === 3 && isForm)).toBe(true);
  });

  it('swings none on a weapon with no melee form', () => {
    const { melee } = FORM;
    expect(heaviesOf({ heavyOnOpportunity: 'form' }, { melee })).toEqual([]);
  });

  it('takes every opportunity still with `true`: below the multiplier, and in the form', () => {
    const heavies = heaviesOf({ heavyOnOpportunity: true });
    expect(heavies.some(({ combo }) => combo === 1)).toBe(true);
    expect(heavies.some(({ isForm }) => isForm)).toBe(true);
  });
});
