import { describe, expect, it } from 'vitest';

import { attackSchema } from '@abacus/data/schema/attack';
import { weapon } from '@abacus/data/testing/fixtures';
import { must } from '@abacus/data/assert';

import type { Share } from './composition/pairPhysical';
import { convertedBase, convertedShares, convertsAt } from './converts';
import type { Conversion } from './types';

const source = { id: 'test', name: 'Test' };
const attack = attackSchema.parse(must(weapon.attacks[0], 'An attack'));

const chromatic: Conversion = {
  from: ['impact', 'puncture', 'slash'],
  to: 'heat',
  at: 'base',
  filter: { exceptTags: ['slam'] },
  source,
};
const storm: Conversion = { from: ['impact'], to: 'corrosive', at: 'modded', source };

describe('a base conversion (Chromatic Blade’s, ABA-544)', () => {
  it('turns the physical damage into its element, beside what the attack has of it', () => {
    const own = { ...attack, damage: { impact: 10, slash: 30, heat: 5, cold: 2 } };
    expect(convertedBase(own, [chromatic]).damage).toEqual({ heat: 45, cold: 2 });
  });

  it('leaves an attack with none of its types as it is', () => {
    const blast = { ...attack, damage: { blast: 100 } };
    expect(convertedBase(blast, [chromatic])).toBe(blast);
  });
});

describe('a conversion after the mods (Reactive Storm’s, ABA-544)', () => {
  const share = (type: Share['type'], ratio: number, effect: string): Share => ({
    type,
    ratio,
    effects: [{ source: { id: effect, name: effect }, bucket: 'b', op: 'ADD', value: 1 }],
    parts: [{ value: ratio, type }],
  });

  it('turns the type’s share, mods and all, into its element, joined with the element’s own', () => {
    const shares = [
      share('impact', 2.5, 'heavy-trauma'),
      share('corrosive', 0.5, 'mod'),
      share('cold', 1, 'north-wind'),
    ];
    const converted = convertedShares(shares, [storm]);
    expect(converted.map(({ type, ratio }) => [type, ratio])).toEqual([
      ['cold', 1],
      ['corrosive', 3],
    ]);
    expect(converted[1]?.effects.map(({ source: { id } }) => id)).toEqual(['heavy-trauma', 'mod']);
    expect(converted[1]?.parts).toEqual([
      { value: 2.5, type: 'impact' },
      { value: 0.5, type: 'corrosive' },
    ]);
  });

  it('leaves shares with none of its types as they are', () => {
    const shares = [share('cold', 1, 'north-wind')];
    expect(convertedShares(shares, [storm])).toBe(shares);
  });
});

describe('the conversions that reach an attack', () => {
  const reaching = (at: Conversion['at'], tags: readonly string[]) =>
    convertsAt([chromatic, storm], at, { tags: new Set(tags), stacks: new Map() });

  it('are those done at that point whose filter lets its tags in', () => {
    expect(reaching('base', ['melee'])).toEqual([chromatic]);
    expect(reaching('base', ['melee', 'slam'])).toEqual([]);
    expect(reaching('modded', ['slam'])).toEqual([storm]);
  });

  it('are a form’s only while the form is on (Ruvox’s, ABA-485)', () => {
    const form: Conversion = { ...storm, at: 'base', during: 'ruvox incarnonFormActive' };
    const at = (stacks: number) =>
      convertsAt([form], 'base', {
        tags: new Set(['melee']),
        stacks: new Map([['ruvox incarnonFormActive', stacks]]),
      });
    expect(at(1)).toEqual([form]);
    expect(at(0)).toEqual([]);
  });
});
