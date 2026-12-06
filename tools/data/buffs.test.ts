import { describe, expect, it } from 'vitest';

import type { Module } from '#data/schema/module.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const spawning = [...loadRealLibrary().modules.values()].filter(
  ({ spawns = [] }) => spawns.length > 0,
);

const describeBuff = ({ name, rank, compat, spawns = [] }: Module) =>
  [
    `${name} r${rank?.max ?? '-'}`,
    compat.slots.join(' '),
    ...spawns.map(
      ({
        pct,
        damageType,
        procRule,
        doubledFor = [],
        clearedByReload,
        notOnBatteries,
        offDetonations,
        onCrit,
      }) =>
        [
          `extra hit of ${Number((pct * 100).toFixed(4))}% as ${damageType}, procs ${procRule}`,
          ...(onCrit === undefined ? [] : [`on ${Number((onCrit * 100).toFixed(4))}% of crits`]),
          ...doubledFor.map((each) => `doubled for ${each}`),
          ...(clearedByReload === true ? ['cleared by a reload'] : []),
          ...(notOnBatteries === true ? ['not on batteries'] : []),
          ...(offDetonations === true ? ['off Blast detonations too'] : []),
        ].join(', '),
    ),
  ].join(' | ');

describe('the seed modules that make extra hits (BIBLE §13)', () => {
  it('make the extra hits of the wiki’s Extra Hit page', () => {
    expect(spawning.map(describeBuff)).toMatchInlineSnapshot(`
      [
        "Melee Duplicate r5 | melee | extra hit of 100% as weapon, procs statusChance, on 100% of crits",
        "Toxic Lash r3 | primary secondary melee archgun | extra hit of 30% as toxin, procs always, doubled for melee",
        "Xata's Whisper r3 | primary secondary melee archgun | extra hit of 26% as void, procs statusChance, off Blast detonations too",
        "Resupply r3 | primary secondary | extra hit of 25% as chosen, procs always, doubled for sniper, cleared by a reload, not on batteries",
      ]
    `);
  });
});
