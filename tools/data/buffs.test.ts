import { describe, expect, it } from 'vitest';

import type { Module } from '#data/schema/module.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const buffs = [...loadRealLibrary().modules.values()].filter(({ kind }) => kind === 'buff');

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
      }) =>
        [
          `extra hit of ${Number((pct * 100).toFixed(4))}% as ${damageType}, procs ${procRule}`,
          ...doubledFor.map((each) => `doubled for ${each}`),
          ...(clearedByReload === true ? ['cleared by a reload'] : []),
          ...(notOnBatteries === true ? ['not on batteries'] : []),
          ...(offDetonations === true ? ['off Blast detonations too'] : []),
        ].join(', '),
    ),
  ].join(' | ');

describe('the seed buffs (BIBLE §13)', () => {
  it('make the extra hits of the wiki’s Extra Hit page', () => {
    expect(buffs.map(describeBuff)).toMatchInlineSnapshot(`
      [
        "Toxic Lash r3 | primary secondary archgun | extra hit of 30% as toxin, procs always",
        "Xata's Whisper r3 | primary secondary archgun | extra hit of 26% as void, procs statusChance, off Blast detonations too",
        "Resupply r3 | primary secondary | extra hit of 25% as chosen, procs always, doubled for sniper, cleared by a reload, not on batteries",
      ]
    `);
  });
});
