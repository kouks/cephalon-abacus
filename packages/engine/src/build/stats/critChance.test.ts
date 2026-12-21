import { describe, expect, it } from 'vitest';

import { add } from '@/testing/build';
import { attackWith, measureCrit } from '@/testing/crit';

const SET = { op: 'OVERRIDE' };

const flat = (value: number, change: object = {}) =>
  add('crit.chanceFlat', value, { op: 'ADD', ...change });

const bloodRush = add('crit.chanceCombo', { value: 0.4, times: ['comboTier'] });
const trueSteel = add('crit.chance', 1.2);
const pointStrike = add('crit.chance', 1.5);
const acuity = add('crit.chanceWeakPoint', 3.5);

const chance = (setup: Parameters<typeof measureCrit>[0]) => measureCrit(setup).chance.value;

describe('crit chance', () => {
  it('is the attack’s own without bonuses', () => {
    expect(chance({ attack: attackWith(0.2) })).toBe(0.2);
  });

  it('gram crit chance at 7x combo is 69%', () => {
    const effects = [trueSteel, bloodRush];
    expect(chance({ attack: attackWith(0.15), effects, combo: 7 })).toBeCloseTo(0.69, 12);
  });

  it('gram crit chance without combo is 33%', () => {
    const effects = [trueSteel, bloodRush];
    expect(chance({ attack: attackWith(0.15), effects })).toBeCloseTo(0.33, 12);
  });

  it('braton crit chance with Point Strike and Argon Scope is 46.2%', () => {
    const effects = [pointStrike, add('crit.chance', 1.35)];
    expect(chance({ attack: attackWith(0.12), effects })).toBeCloseTo(0.462, 12);
  });

  it('braton crit chance with Point Strike and Arcane Avenger is 75%', () => {
    const effects = [flat(0.45), pointStrike];
    expect(chance({ attack: attackWith(0.12), effects })).toBeCloseTo(0.75, 12);
  });

  it('keeps a chance below zero, as the arsenal shows it (ABA-465)', () => {
    expect(chance({ effects: [add('crit.chance', -1.5)] })).toBeCloseTo(-0.1, 12);
  });

  it('felarx with a -88.7% riven and Racking Wrath is -7.7%, and 17.3% with 5 Weakened stacks', () => {
    const effects = [add('crit.chance', -0.887), flat(-0.1)];
    expect(chance({ attack: attackWith(0.2), effects })).toBeCloseTo(-0.0774, 12);
    const weakened = [...effects, flat(0.25)];
    expect(chance({ attack: attackWith(0.2), effects: weakened })).toBeCloseTo(0.1726, 12);
  });

  it('stays at zero for an attack that can’t crit, whatever is added', () => {
    const { chance: none } = measureCrit({ effects: [flat(0.45)], attack: { flags: [] } });
    expect(none).toEqual({
      base: 0.2,
      value: 0,
      totals: [],
      steps: [{ how: 'set', from: 0.2, value: 0, parts: [] }],
    });
  });
});

describe('headshot crit chance: Deadly Maneuvers’ +400% (T-134, ABA-532)', () => {
  const maneuvers = add('crit.chanceHeadshot', 4);
  const magnus = { attack: attackWith(0.22), effects: [add('crit.chance', 1.87), maneuvers] };

  it('multiplies the chance by 5 on the head alone', () => {
    expect(chance({ ...magnus, bodyParts: ['head'] })).toBeCloseTo(3.157, 12);
    expect(chance(magnus)).toBeCloseTo(0.6314, 12);
  });

  it('comes after the flat bonuses, as its page’s example has it', () => {
    const effects = [...magnus.effects, flat(0.45)];
    const { chance: stat } = measureCrit({ ...magnus, effects, bodyParts: ['head'] });
    expect(stat.value).toBeCloseTo(5 * 1.0814, 12);
    expect(stat.steps.at(-1)).toMatchObject({ how: 'stack' });
  });
});

describe('a least crit chance: Charm’s 200% (its page, ABA-534)', () => {
  const charm = add('crit.chanceLeast', 2, { op: 'ADD' });

  it('raises a chance below it, after every bonus, and names itself the step', () => {
    const { chance: stat } = measureCrit({
      attack: attackWith(0.12),
      effects: [pointStrike, flat(0.45), charm],
    });
    expect(stat.value).toBe(2);
    expect(stat.steps.at(-1)).toMatchObject({ how: 'set', value: 2 });
    expect(stat.steps.at(-1)?.from).toBeCloseTo(0.75, 12);
  });

  it('leaves a chance above it alone', () => {
    expect(chance({ attack: attackWith(1), effects: [pointStrike, charm] })).toBeCloseTo(2.5, 12);
  });

  it('does nothing for an attack that can’t crit', () => {
    expect(chance({ attack: { flags: [] }, effects: [charm] })).toBe(0);
  });
});

describe('weak point crit chance', () => {
  const build = { attack: attackWith(0.5), effects: [add('crit.chance', 2), acuity] };

  it('counts on weak points only', () => {
    expect(chance(build)).toBeCloseTo(1.5, 12);
    expect(chance({ ...build, bodyParts: ['head'] })).toBeCloseTo(1.5, 12);
  });

  it('adds up with the other bonuses', () => {
    const bodyParts = ['head', 'weakPoint'] as const;
    expect(chance({ ...build, bodyParts })).toBeCloseTo(0.5 * (1 + 2 + 3.5), 12);
  });

  it('comes before flat chance', () => {
    const effects = [...build.effects, flat(0.2)];
    expect(chance({ ...build, effects, bodyParts: ['weakPoint'] })).toBeCloseTo(3.45, 12);
  });
});

describe('a set crit chance', () => {
  it('ignores every other bonus: Crystallize, 300%', () => {
    const effects = [pointStrike, flat(0.45), add('crit.chance', 3, SET)];
    expect(chance({ effects })).toBe(3);
  });

  it('holds wherever it is written, and the highest wins', () => {
    expect(chance({ effects: [flat(3, SET), pointStrike] })).toBe(3);
    expect(chance({ effects: [flat(3, SET), add('crit.chance', 0.5, SET)] })).toBe(3);
  });

  it('can be zero', () => {
    expect(chance({ effects: [pointStrike, flat(0, SET)] })).toBe(0);
  });
});
