import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import type { ComboInput, Stance } from '#data/schema/stance.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate } from '#engine/api.ts';

import { realLibrary as library } from './realAttack.ts';

const PAGE = new URL('../../packages/importers/wiki/conditionOverload.wiki', import.meta.url);

/** The table's columns of the combos a stance has, after its class and its name. */
const COLUMNS: readonly (readonly [ComboInput, number])[] = [
  ['neutral', 2],
  ['forward', 3],
  ['forward-block', 4],
  ['block', 5],
];

type Cell = { readonly stance: Stance; readonly input: ComboInput; readonly percent: number };

/** The page's Stances table: how much of its bonus Condition Overload gives each combo. */
const cells = (): readonly Cell[] => {
  const table = must(readFileSync(PAGE, 'utf8').split('===Stances===')[1]?.split('\n|}')[0], 'It');
  const byName = new Map([...library.stances.values()].map((each) => [each.name, each]));
  return table.split('\n|-\n').flatMap((row) => {
    const columns = row.split('||').map((cell) => cell.trim());
    const stance = byName.get(/\{\{M\|([^}|]+)/.exec(columns[1] ?? '')?.[1] ?? '');
    return COLUMNS.flatMap(([input, at]) => {
      const percent = /^(\d+)%/.exec(columns[at] ?? '')?.[1];
      const has = stance?.combos.some((combo) => combo.input === input) === true;
      return has && percent !== undefined ? [{ stance, input, percent: Number(percent) }] : [];
    });
  });
};

/** A combo's sweeps, slams and waves aside, on an enemy with these statuses, with the mod alone. */
const sweepsOf = ({ stance, input }: Cell, statuses: Readonly<Record<string, number>>) => {
  const weapon = [...library.weapons.values()].find(
    ({ melee, attacks }) => melee?.stanceClass === stance.class && attacks[0]?.id === 'normal',
  );
  const build = {
    ...{ ...scenario.build, weaponId: must(weapon, stance.class).id, attackId: 'normal' },
    modules: [{ moduleId: 'condition-overload' }],
    stance: { id: stance.id, combo: input },
  };
  const enemy = { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [], statuses };
  const asked = scenarioSchema.parse({ ...scenario, build, enemy, aim: { head: 0, body: 1 } });
  const hits = evaluate(asked, library).stance?.swings.flatMap((swing) => swing.hits) ?? [];
  return hits.filter(({ attack, damage }) => attack.attackId === 'normal' && damage > 0);
};

/** The share of its bonus the engine gives a combo, in percent: each hit's, by its multiplier. */
const shareOf = (cell: Cell) => {
  const withOne = sweepsOf(cell, { corrosion: 1 });
  const parts = sweepsOf(cell, {}).map(({ damage, multiplier, count }, index) => ({
    size: multiplier * count,
    share: (must(withOne[index], 'The same hit').damage / damage - 1) / 0.7998,
  }));
  const whole = parts.reduce((sum, { size }) => sum + size, 0);
  return (100 * parts.reduce((sum, { size, share }) => sum + size * share, 0)) / whole;
};

describe('Condition Overload’s share of each stance’s combo (its Mechanic page’s table, T-104)', () => {
  /** Two gunblade combos are all shots and slams, with no sweep to have a share. */
  const all = cells()
    .map((cell) => ({ ...cell, share: shareOf(cell) }))
    .filter(({ share }) => !Number.isNaN(share));
  const has = (name: string, input: ComboInput) =>
    must(
      all.find((cell) => cell.stance.name === name && cell.input === input),
      `${name} ${input}`,
    ).share;

  // The other 50 fit no simple rule: the table is the community's, older than the stance data here.
  it('is the table’s in 171 of its 221 cells, within a percent', () => {
    const right = all.filter(({ share, percent }) => Math.abs(share - percent) <= 1);
    expect([right.length, all.length]).toEqual([171, 221]);
  });

  it('is Bleeding Willow’s 80% and 56%', () => {
    expect(has('Bleeding Willow', 'forward')).toBeCloseTo(80, 6);
    expect(has('Bleeding Willow', 'forward-block')).toBeCloseTo(56.25, 6);
  });
});
