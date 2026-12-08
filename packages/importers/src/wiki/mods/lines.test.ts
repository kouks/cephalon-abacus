import { describe, expect, it } from 'vitest';

import type { Note } from '../read';
import { notesFor } from '../read';

import { readDescription } from './lines';

const read = (description: string) => {
  const notes: Note[] = [];
  const { effects, locks } = readDescription(description, notesFor('Mod', notes));
  return { effects, locks, notes: notes.map(({ value }) => JSON.parse(value) as string) };
};

describe('a mod’s description, as effects (ABA-159)', () => {
  it('reads shares, elements, physical types, factions and amounts', () => {
    const description = [
      '+165% Damage',
      '+90% <DT_FIRE_COLOR>Heat',
      '+120% <DT_SLASH_COLOR>Slash',
      'x1.55 Damage to Grineer',
      '+2.2 Punch Through',
      '+8m Beam Range',
      '-50% Combo Duration',
    ].join('\r\n');
    expect(read(description).effects).toEqual([
      { bucket: 'damage.base', op: 'STACKING_MULTIPLY', value: 1.65 },
      { bucket: 'damage.element.heat', op: 'STACKING_MULTIPLY', value: 0.9 },
      { bucket: 'damage.ips.slash', op: 'STACKING_MULTIPLY', value: 1.2 },
      { bucket: 'damage.faction.grineer', op: 'STACKING_MULTIPLY', value: 0.55 },
      { bucket: 'punchThrough', op: 'ADD', value: 2.2 },
      { bucket: 'range', op: 'ADD', value: 8 },
      { bucket: 'combo.duration', op: 'STACKING_MULTIPLY', value: -0.5 },
    ]);
  });

  it('reads a header’s trigger, aiming, seconds and stacks into a condition', () => {
    const description =
      'On Weak Point Hit:\r\n+120% Critical Chance when Aiming for 12s\r\nOn Kill:\r\n' +
      '+40% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x.';
    expect(read(description).effects).toEqual([
      {
        bucket: 'crit.chance',
        op: 'STACKING_MULTIPLY',
        value: 1.2,
        condition: {
          trigger: 'onWeakPointHit',
          requires: ['whileAiming'],
          target: 'self',
          stacks: { max: 1, perTrigger: 1, decay: 'one', duration: 12 },
        },
      },
      {
        bucket: 'damage.conditionOverload',
        op: 'STACKING_MULTIPLY',
        value: { value: 0.4, times: ['statusType'] },
        condition: {
          trigger: 'onKill',
          target: 'self',
          stacks: { max: 2, perTrigger: 1, decay: 'stepped', duration: 20 },
        },
      },
    ]);
  });

  it('scales with the combo, and aims with no header', () => {
    const { effects } = read('+40% Critical Chance stacks with Combo Multiplier\n+30% Zoom');
    expect(effects).toEqual([
      {
        bucket: 'crit.chanceCombo',
        op: 'STACKING_MULTIPLY',
        value: { value: 0.4, times: ['comboTier'] },
      },
    ]);
    expect(read('+50% Fire Rate when Aiming').effects[0]).toMatchObject({
      condition: { trigger: 'whileAiming', target: 'self' },
    });
  });

  it('locks a stat, and drops what the engine doesn’t model without a note', () => {
    const description =
      '+350% Weak Point Critical Chance. Multishot cannot be modified.\n-55% Accuracy\n' +
      'Improves the Blast Radius of weapons with Radial Attacks.';
    const { effects, locks, notes } = read(description);
    expect(effects).toHaveLength(1);
    expect(locks).toEqual(['multishot']);
    expect(notes).toEqual([]);
  });

  it('notes a phrase or a header with no rule, and leaves the header’s lines out', () => {
    const description =
      '+30% Holster Speed\n+20% Reload Speed for 4s\nOn Ability Cast:\n+50% Damage for 5s';
    const { effects, notes } = read(description);
    expect(effects).toEqual([]);
    expect(notes).toEqual(['+30% Holster Speed', '+20% Reload Speed for 4s', 'On Ability Cast:']);
  });
});
