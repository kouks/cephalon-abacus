import { describe, expect, it } from 'vitest';

import { moduleOf } from '@/testing/library';

import { linesAt, triggersApart } from './cardLines';

describe("a mod's text at its rank and with its set (ABA-546)", () => {
  it('is the wiki’s at max rank', () => {
    expect(linesAt(moduleOf('serration'), 10)).toEqual(['+165% Damage']);
    expect(linesAt(moduleOf('condition-overload'), 5)).toEqual(
      moduleOf('condition-overload').description,
    );
  });

  it('scales each number an effect gives with the rank', () => {
    expect(linesAt(moduleOf('serration'), 5)).toEqual(['+90% Damage']);
    expect(linesAt(moduleOf('critical-deceleration'), 2)).toEqual([
      '+100% Critical Chance',
      '-10% Fire Rate',
    ]);
  });

  it('scales a multiplier’s bonus over 1 with the set’s boost', () => {
    expect(linesAt(moduleOf('sacrificial-pressure'), 10, 1.25)).toEqual([
      '+137.5% Melee Damage',
      'x1.41 Damage to Sentients',
    ]);
  });

  it('keeps a number no effect gives as the wiki has it', () => {
    expect(linesAt(moduleOf('sacrificial-steel'), 10, 1.25)).toEqual([
      '+275% Critical Chance (x2 for Heavy Attacks)',
      'x1.41 Damage to Sentients',
    ]);
    expect(linesAt(moduleOf('bore'), 2)[1]).toBe('+1 Maximum Puncture Stacks');
  });
});

describe('an arcane’s text', () => {
  const apart = (id: string) =>
    triggersApart(moduleOf(id).description ?? []).map(({ text, isTrigger }) =>
      isTrigger ? `[${text}]` : text,
    );

  it('has what sets it off on a line of its own', () => {
    expect(apart('primary-merciless')).toEqual([
      '[On Kill]',
      '+30% Damage for 4s. Stacks up to 12x.',
      '+30% Reload Speed',
    ]);
    expect(apart('melee-duplicate')).toEqual([
      '[On Base Critical Hits]',
      '100% chance for your attack to strike a second time',
    ]);
    expect(apart('arcane-hot-shot')).toEqual(moduleOf('arcane-hot-shot').description);
  });
});
