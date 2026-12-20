import { describe, expect, it } from 'vitest';

import { CONDITIONS } from './conditions';
import { readLines } from './lines';

const self = { target: 'self' };
const stepped = { perTrigger: 1, decay: 'stepped' };

describe('an evolution’s conditional lines (ABA-484)', () => {
  it('give the stats after a condition, on its trigger: Daring Reverie’s, a switch', () => {
    const condition = { trigger: 'whileChanneling', ...self };
    expect(
      readLines([
        'Increase Base Damage by +24.',
        'With Channeled Ability active: Increase Base Damage by +30. +50% Ammo Efficiency',
      ]),
    ).toEqual({
      effects: [
        { bucket: 'base.damage', op: 'ADD', value: 24 },
        { bucket: 'base.damage', op: 'ADD', value: 30, condition },
        { bucket: 'ammoEfficiency', op: 'ADD', value: 0.5, condition },
      ],
      refills: [],
      leftOut: [],
    });
  });

  it.each([
    [
      'On Headshot: +7.5% Fire Rate for 4s. Stacks up to 10x.',
      { bucket: 'fireRate', op: 'STACKING_MULTIPLY', value: 0.075 },
      { trigger: 'onHeadshot', stacks: { max: 10, ...stepped, duration: 4 } },
    ],
    [
      'On Headshot: 20% chance for +50% Ammo Efficiency for 6s.',
      { bucket: 'ammoEfficiency', op: 'ADD', value: 0.5 },
      { trigger: 'onHeadshot', stacks: { max: 1, ...stepped, duration: 6, chance: 0.2 } },
    ],
    [
      'On Full Burst Hit: +20% Damage, resets on Reload.',
      { bucket: 'damage.base', op: 'STACKING_MULTIPLY', value: 0.2 },
      { trigger: 'onHit', stacks: { max: 1, ...stepped, resetOn: 'onReload' } },
    ],
    [
      'On Puncture Status Effect: Gain +20% Status Chance for 6 seconds. Stacks 5x',
      { bucket: 'status.chanceFlat', op: 'ADD', value: 0.2 },
      { trigger: 'onStatus:puncture', stacks: { max: 5, ...stepped, duration: 6 } },
    ],
    [
      'On Airborne Melee Kill: +50% Melee Damage for 10s. Stacks up to 3x.',
      { bucket: 'damage.base', op: 'STACKING_MULTIPLY', value: 0.5 },
      {
        trigger: 'onMeleeKill',
        requires: ['whileAirborne'],
        stacks: { max: 3, ...stepped, duration: 10 },
      },
    ],
    [
      'On Shield/Overguard break: x3 Critical Damage for 6s.',
      { bucket: 'crit.damageFinal', op: 'MULTIPLY', value: 2 },
      { trigger: 'onShieldBreak', stacks: { max: 1, ...stepped, duration: 6 } },
    ],
    [
      'On Headshot: Infinite Ammo for 2s.',
      { bucket: 'ammoCost', op: 'MULTIPLY', value: -1 },
      { trigger: 'onHeadshot', stacks: { max: 1, ...stepped, duration: 2 } },
    ],
    [
      'Enemies suffering from fewer than 3 Status Effects will receive: +100% Critical Damage',
      { bucket: 'crit.damage', op: 'STACKING_MULTIPLY', value: 1 },
      { trigger: 'whileFewStatuses' },
    ],
  ])('read "%s"', (line, effect, condition) => {
    expect(readLines([line]).effects).toEqual([
      { ...effect, condition: { ...condition, ...self } },
    ]);
  });

  it('give a stat past a line of the player’s as a step: +80% Multishot over 450 armor', () => {
    expect(readLines(['With Armor Over 450: +80% Multishot.']).effects).toEqual([
      {
        bucket: 'multishot',
        op: 'STACKING_MULTIPLY',
        value: { value: 0.8, times: ['armor'], over: 450, per: 1, max: 0.8 },
      },
    ]);
  });

  it('give a condition alone on its line to each line under it: Deathtrap Trigger’s', () => {
    const lines = [
      'On Equip from Primary:',
      'Increase Base Critical Chance by +40% for 4s.',
      'Increase Base Critical Damage Multiplier by +1.4x for 4s.',
    ];
    const condition = {
      trigger: 'onWeaponSwap',
      ...self,
      stacks: { max: 1, ...stepped, duration: 4 },
    };
    expect(readLines(lines).effects).toEqual([
      { bucket: 'base.critChance', op: 'ADD', value: 0.4, condition },
      { bucket: 'base.critMultiplier', op: 'ADD', value: 1.4, condition },
    ]);
  });

  it('give Dread’s hits their stacks while the other Stalker weapons are equipped', () => {
    const condition = {
      trigger: 'onHit',
      requires: ['whileStalkerSet'],
      ...self,
      stacks: { max: 5, ...stepped },
    };
    const line =
      'Hits increase Base Damage by +10 and Fire Rate by +10%, stacks up to 5x. Resets on missed shot.';
    expect(readLines(['With Hate and Despair Equipped:', line]).effects).toEqual([
      { bucket: 'base.damage', op: 'ADD', value: 10, condition },
      { bucket: 'fireRate', op: 'STACKING_MULTIPLY', value: 0.1, condition },
    ]);
  });

  it('refill the magazine, or put a round back, on their trigger (ABA-559)', () => {
    expect(
      readLines([
        'On Kill: 50% chance for Instant Reload.',
        'On Headshot: 10% chance for Instant Reload',
        'On hitting a target affected by an Electricity status, 40% chance to restore 1 round in the magazine from ammo pool.',
      ]),
    ).toEqual({
      effects: [],
      refills: [
        { trigger: 'onKill', chance: 0.5 },
        { trigger: 'onHeadshot', chance: 0.1 },
        { trigger: 'onElectrifiedHit', chance: 0.4, rounds: 1 },
      ],
      leftOut: [],
    });
  });

  it('leave out what has no rule, and say why', () => {
    expect(
      readLines([
        'Increase Base Damage by +10 for 8s.',
        'On Kill: 10% chance to replenish 10 Ammo',
        'On Headshot: -20% Weapon Recoil and +20% Accuracy for 4s.',
        'On Slash Status Kill: +100 Overshield.',
      ]),
    ).toEqual({
      effects: [],
      refills: [],
      leftOut: [
        {
          text: 'Increase Base Damage by +10 for 8s.',
          reason: 'no trigger for its seconds or stacks',
        },
        {
          text: '10% chance to replenish 10 Ammo',
          reason: 'fills the ammo pool, which a fight never runs out of',
        },
        { text: '-20% Weapon Recoil', reason: 'no effect on damage' },
        { text: '+20% Accuracy for 4s.', reason: 'no effect on damage' },
        { text: '+100 Overshield.', reason: 'no trigger for "On Slash Status Kill"' },
      ],
    });
  });

  it('name each condition in lower case, as they are looked up', () => {
    expect(Object.keys(CONDITIONS).filter((words) => words !== words.toLowerCase())).toEqual([]);
  });
});
