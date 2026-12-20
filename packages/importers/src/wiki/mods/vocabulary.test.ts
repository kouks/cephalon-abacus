import { describe, expect, it } from 'vitest';

import type { Note } from '../read';
import { notesFor } from '../read';

import { readDescription } from './lines';

const read = (description: string) => {
  const notes: Note[] = [];
  const { effects } = readDescription(description, notesFor('Mod', notes));
  return { effects, notes: notes.map(({ value }) => JSON.parse(value) as string) };
};

describe('the mods ABA-426 reads', () => {
  const ON_HEAVY = { filter: { attackTags: ['heavy'] } };

  it('doubles a stat on heavy attacks, and reads what reaches heavy attacks alone', () => {
    const { effects } = read(
      '+120% Critical Chance (x2 for Heavy Attacks)\n+120% Melee Damage On Heavy Attack',
    );
    expect(effects).toEqual([
      { bucket: 'crit.chance', op: 'STACKING_MULTIPLY', value: 1.2 },
      { bucket: 'crit.chance', op: 'STACKING_MULTIPLY', value: 1.2, ...ON_HEAVY },
      { bucket: 'damage.base', op: 'STACKING_MULTIPLY', value: 1.2, ...ON_HEAVY },
    ]);
  });

  it('reads what reaches slides or slams alone, a slam’s as a multiplier of its own (ABA-502)', () => {
    const { effects } = read('+150% Critical Chance for Slide Attack\n+200% Slam Attack Damage');
    expect(effects).toEqual([
      {
        bucket: 'crit.chance',
        op: 'STACKING_MULTIPLY',
        value: 1.5,
        filter: { attackTags: ['slide'] },
      },
      {
        bucket: 'damage.multiplier.slam',
        op: 'STACKING_MULTIPLY',
        value: 2,
        filter: { attackTags: ['slam'] },
      },
    ]);
  });

  it('reads wind-up speed, combo count chance, the headshot multiplier and range', () => {
    const description = [
      '+60% Heavy Attack Wind Up Speed',
      '+20% Combo Count Chance',
      '+100% Additional Combo Count Chance',
      '+60% to Headshot Multiplier',
      '+1.5 Range',
    ].join('\n');
    expect(read(description).effects).toEqual([
      { bucket: 'heavy.windUp', op: 'STACKING_MULTIPLY', value: 0.6 },
      { bucket: 'combo.chance', op: 'ADD', value: 0.2 },
      { bucket: 'combo.chance', op: 'ADD', value: 1 },
      { bucket: 'headshot.damage', op: 'STACKING_MULTIPLY', value: 0.6 },
      { bucket: 'range', op: 'ADD', value: 1.5 },
    ]);
  });

  it('holds a stat while the player is invisible, or the enemy lifted or open to a mercy kill', () => {
    const description = [
      '+330% Damage while Invisible',
      '+100% Status Chance on Lifted enemies',
      '+300% Weakpoint Damage to enemies open to Mercy Kills',
    ].join('\n');
    expect(read(description).effects.map(({ condition }) => condition)).toEqual([
      { trigger: 'whileInvisible', target: 'self' },
      { trigger: 'whileLifted', target: 'self' },
      { trigger: 'whileOpenToMercy', target: 'self' },
    ]);
    expect(read('+300% Weakpoint Damage to enemies open to Mercy Kills').effects[0]).toMatchObject({
      bucket: 'weakPoint.damage',
      op: 'ADD',
      value: 3,
    });
  });

  it('reads an aura’s gain on swapping, and its cost to the player, not what squadmates gain', () => {
    const swap = read('On Equip: Squad gains 60% Weapon Damage for 3s');
    expect(swap.effects).toEqual([
      {
        bucket: 'damage.base',
        op: 'STACKING_MULTIPLY',
        value: 0.6,
        filter: { attackTags: ['primary', 'secondary', 'universalDamage'] },
        condition: {
          trigger: 'onWeaponSwap',
          target: 'self',
          stacks: { max: 1, perTrigger: 1, decay: 'one', duration: 3 },
        },
      },
    ]);
    const guidance = read(
      'You lose 6s Melee Combo Duration\nSquadmates gain 12s Melee Combo Duration',
    );
    expect(guidance).toMatchObject({
      effects: [{ bucket: 'combo.duration', op: 'ADD', value: -6 }],
      notes: [],
    });
    expect(
      read('Squad receives +30% Heavy Attack Wind Up Speed and +6s Melee Combo Duration').effects,
    ).toEqual([
      { bucket: 'heavy.windUp', op: 'STACKING_MULTIPLY', value: 0.3 },
      { bucket: 'combo.duration', op: 'ADD', value: 6 },
    ]);
  });

  it('reads a status of any type as a trigger, and stacks given in times', () => {
    const { effects } = read('On Status Effect: +1 Range for 24s. Stacks up to 2 times.');
    expect(effects[0]?.condition).toEqual({
      trigger: 'onStatus',
      target: 'self',
      stacks: { max: 2, perTrigger: 1, decay: 'stepped', duration: 24 },
    });
  });

  it('reads a Slash status that deals damage as hits for the combo (ABA-506)', () => {
    const line = '+100% chance to increase Melee Combo Counter when Slash Status deals damage';
    expect(read(line)).toMatchObject({
      effects: [{ bucket: 'combo.onStatus.bleed', op: 'ADD', value: 1 }],
      notes: [],
    });
  });
});
