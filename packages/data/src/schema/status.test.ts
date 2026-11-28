import { describe, expect, it } from 'vitest';

import { scenario, status } from '@/testing/fixtures';

import { scenarioSchema } from './scenario';
import { statusSchema } from './status';

const accepts = (effects: readonly object[]) =>
  statusSchema.safeParse({ ...status, effects }).success;

describe('a status’s effects', () => {
  const effect = { bucket: 'enemy.health', op: 'STACKING_MULTIPLY', first: 1, more: 0.25 };

  it.each([
    ['as they are', {}, true],
    ['with a value at the most', { atMost: 1 }, true],
    ['for direct hits alone', { scope: ['direct'] }, true],
    ['for hits that are no scope', { scope: ['melee'] }, false],
    ['with another op', { op: 'DIVIDE' }, false],
    ['without a value for more stacks', { more: undefined }, false],
    ['with the old shape', { on: 'statusChanceTaken' }, false],
  ])('%s', (_name, change, isValid) => {
    const changed = Object.fromEntries(
      Object.entries({ ...effect, ...change }).filter(([, value]) => value !== undefined),
    );
    expect(accepts([changed])).toBe(isValid);
  });
});

describe('the statuses on a scenario’s enemy', () => {
  it.each([
    ['by id, with a share of a stack', { virus: 2.5 }, true],
    ['with no stacks', { virus: 0 }, false],
    ['by something that is no id', { Virus: 1 }, false],
  ])('%s', (_name, statuses, isValid) => {
    const enemy = { ...scenario.enemy, statuses };
    expect(scenarioSchema.safeParse({ ...scenario, enemy }).success).toBe(isValid);
  });
});

describe('the DoT stacks on a scenario’s enemy', () => {
  const white = { status: 'gas-cloud', tier: 0, count: 3 };

  it.each([
    ['of a status, by the crit tier of the hit, so many', [white, { ...white, tier: 1 }], true],
    ['of no crit tier', [{ ...white, tier: -1 }], false],
    ['of a share of a stack', [{ ...white, count: 1.5 }], false],
    ['of none', [{ ...white, count: 0 }], false],
    ['with a word too many', [{ ...white, seed: 40 }], false],
  ])('%s', (_name, dots, isValid) => {
    const enemy = { ...scenario.enemy, dots };
    expect(scenarioSchema.safeParse({ ...scenario, enemy }).success).toBe(isValid);
  });
});

describe('what a status gives when a layer breaks', () => {
  const onBreak = { layers: ['overguard', 'shield'], proc: 'tesla-chain', tickPerStack: 0.01 };
  const accepted = (value: object) => statusSchema.safeParse({ ...status, ...value }).success;

  it.each([
    ['a proc with a seed per stack, of shields and Overguard', onBreak, true],
    ['of no layer', { ...onBreak, layers: [] }, false],
    ['of something that is no layer', { ...onBreak, layers: ['armor'] }, false],
    ['with no tick', { ...onBreak, tickPerStack: 0 }, false],
  ])('%s', (_name, change, isValid) => {
    expect(accepted({ onBreak: change })).toBe(isValid);
  });
});

describe('a status that ticks', () => {
  const dot = { coefficient: 0.35, delay: 1, dealsAs: 'cinematic' };
  const accepted = (value: object) => statusSchema.safeParse(value).success;

  it.each([
    ['as Slash does', { dot }, true],
    ['raised by an element, with a reach', { dot: { ...dot, scaledBy: 'gas', reach: 3 } }, true],
    ['as no damage type', { dot: { ...dot, dealsAs: 'bleeding' } }, false],
    ['from before its proc', { dot: { ...dot, delay: -1 } }, false],
    ['until the enemy dies', { dot, duration: undefined }, false],
    ['with its stacks together', { dot: { ...dot, ticksTogether: true } }, true],
    [
      'with its stacks together: false, which absence says',
      { dot: { ...dot, ticksTogether: false } },
      false,
    ],
  ])('%s', (_name, change, isValid) => {
    const changed = Object.fromEntries(
      Object.entries({ ...status, ...change }).filter(([, value]) => value !== undefined),
    );
    expect(accepted(changed)).toBe(isValid);
  });
});
