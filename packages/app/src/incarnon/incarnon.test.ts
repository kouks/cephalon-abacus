import { must } from '@abacus/data/assert';
import { describe, expect, it } from 'vitest';

import { weaponOf } from '@/testing/library';

import { chargeWords, chosenIn, numeral, withChoice } from './incarnon';

const incarnonOf = (id: string) => must(weaponOf(id).incarnon, `${id} has no Incarnon form`);

describe('chargeWords', () => {
  it('says how many hits fill the gauge, or what turns the form on', () => {
    expect(chargeWords(incarnonOf('felarx').charge)).toBe('30 weak point hits fill it');
    expect(chargeWords(incarnonOf('torid').charge)).toBe('5 direct hits fill it');
    expect(chargeWords(incarnonOf('innodem').charge)).toBe(
      'A heavy attack at 5x combo turns it on for 90 s',
    );
  });
});

describe('withChoice', () => {
  const tier = must(incarnonOf('felarx').evolutions[3], 'Felarx has a tier V');

  it('swaps a tier choice, leaving the other tiers alone', () => {
    const evolutions = withChoice(
      ['felarx-frictionless-flight', 'felarx-ruptured-plentitude'],
      tier,
      'felarx-devastating-attrition',
    );
    expect(evolutions).toEqual(['felarx-frictionless-flight', 'felarx-devastating-attrition']);
    expect(chosenIn(evolutions, tier)?.name).toBe('Devastating Attrition');
  });

  it('leaves a tier empty', () => {
    expect(withChoice(['felarx-devastating-attrition'], tier)).toEqual([]);
    expect(chosenIn([], tier)).toBeUndefined();
  });
});

it('numbers a tier as the game does', () => {
  expect(numeral(2)).toBe('II');
  expect(numeral(5)).toBe('V');
});
