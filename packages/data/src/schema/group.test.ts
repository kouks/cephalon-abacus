import { describe, expect, it } from 'vitest';

import { scenario } from '@/testing/fixtures';

import { roleOf } from './enemy';

import { scenarioSchema } from './scenario';

const value = { rule: 'value' };
const formed = {
  formation: 'packs',
  count: 10,
  roster: [
    { id: 'heavy-gunner', count: 2 },
    { id: 'lancer', share: 3 },
  ],
  targeting: value,
};

describe('a scenario with a group', () => {
  it.each([
    ['a preset', formed, true],
    ['its density targeting', { ...formed, targeting: { rule: 'density', radius: 5 } }, true],
    ['density with no radius', { ...formed, targeting: { rule: 'density' } }, false],
    ['a retarget time', { ...formed, retarget: 0.8 }, true],
    ['another preset', { ...formed, formation: 'conga-line' }, false],
    ['more than it holds', { ...formed, count: 41 }, false],
    ['no roster', { ...formed, roster: [] }, false],
    ['counts that add up', { ...formed, roster: [{ id: 'lancer', count: 10 }] }, true],
    ['counts short with no shares', { ...formed, roster: [{ id: 'lancer', count: 9 }] }, false],
    [
      'counts past the group',
      { ...formed, roster: [{ id: 'lancer', count: 11 }, formed.roster[1]] },
      false,
    ],
    [
      'a count and a share at once',
      { ...formed, roster: [{ id: 'lancer', count: 2, share: 1 }] },
      false,
    ],
    ['places', { placed: [{ id: 'lancer', x: 0, y: 12 }], targeting: value }, true],
    ['places and a preset', { ...formed, placed: [{ id: 'lancer', x: 0, y: 12 }] }, false],
  ])('%s', (_name, group, isValid) => {
    expect(scenarioSchema.safeParse({ ...scenario, group }).success).toBe(isValid);
  });
});

describe('an enemy’s role', () => {
  it('counts an enemy with no role an Eximus where it is flagged one, and otherwise the rest', () => {
    expect(roleOf({})).toBe('fodder');
    expect(roleOf({ flags: ['eximus'] })).toBe('eximus');
    expect(roleOf({ flags: ['eximus'], role: 'heavy' })).toBe('heavy');
  });
});
