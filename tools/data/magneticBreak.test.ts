import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import type { Library } from '#data/load/library.ts';
import type { Module } from '#data/schema/module.ts';
import { moduleSchema } from '#data/schema/module.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import type { Assumptions } from '#engine/assumptions.ts';
import { buildAttack } from '#engine/build/buildAttack.ts';
import { makeLoadout } from '#engine/build/loadout.ts';
import { enemyOf } from '#engine/metrics/enemyOf.ts';
import { fullOf } from '#engine/resolve/defence.ts';
import { EXPECTED_ROLLER } from '#engine/resolve/roller.ts';
import { afterBreaks } from '#engine/timeline/breakProcs.ts';
import { landTick } from '#engine/timeline/landTick.ts';
import { pulseAt } from '#engine/timeline/pulse.ts';
import { addStack, NO_STATUSES } from '#engine/timeline/statuses.ts';
import { statusRuleOf } from '#engine/timeline/statusRules.ts';

import { realLibrary } from './realAttack.ts';

/** A shotgun mod the library lacks, at the values the wiki gives it at its most rank. */
const shotgunMod = (id: string, maxRank: number, effects: Module['effects']) =>
  moduleSchema.parse({
    id,
    name: id,
    source: `https://wiki.warframe.com/w/${id}`,
    gameVersion: '44.1.4.1',
    kind: 'mod',
    rank: { max: maxRank, perRank: 'linear' },
    compat: { slots: ['primary'], classes: ['shotgun'] },
    effects,
  });

const STACKING = 'STACKING_MULTIPLY' as const;

const element = (type: string) => [
  { bucket: `damage.element.${type}`, op: STACKING, value: 0.6 },
  { bucket: 'status.chance', op: STACKING, value: 0.6 },
];

const EXTRA = [
  shotgunMod('frigid-blast', 3, element('cold')),
  shotgunMod('shell-shock', 3, element('electricity')),
  shotgunMod('shotgun-elementalist', 5, [{ bucket: 'status.damage', op: STACKING, value: 0.9 }]),
  shotgunMod('cleanse-corpus', 5, [{ bucket: 'damage.faction.corpus', op: STACKING, value: 0.3 }]),
];

const library: Library = {
  ...realLibrary,
  modules: new Map([...realLibrary.modules, ...EXTRA.map((each) => [each.id, each] as const)]),
};

type Run = { readonly level: number; readonly mods: readonly string[]; readonly stacks: number };

/** The Hek's break of a Crewman's shields with so many Magnetic stacks on: its hit, and its tick. */
const breakOf = ({ level, mods, stacks }: Run, assumptions: Partial<Assumptions>) => {
  const modules = ['shotgun-savvy', ...mods].map((moduleId) => ({ moduleId }));
  const parsed = scenarioSchema.parse({
    ...scenario,
    build: { ...scenario.build, weaponId: 'hek', modules },
    enemy: { id: 'crewman', level, steelPath: false, modifiers: [] },
  });
  const loadout = makeLoadout(parsed, library, assumptions);
  const built = buildAttack(loadout, must(loadout.weapon.attacks[0], 'The Hek fires'));
  const { target, defence, stats } = enemyOf(parsed.enemy, library, loadout.collected);
  const fight = {
    target,
    defence,
    library,
    enemy: {},
    roller: EXPECTED_ROLLER,
    most: fullOf(stats),
  };
  const statuses = addStack(
    NO_STATUSES,
    { status: 'disrupt', at: 0, amount: stacks, duration: 6 },
    statusRuleOf('disrupt', library),
  );
  const broken = { at: 0, left: { ...defence.left, shield: 0 }, statuses };
  const after = afterBreaks(broken, { overguard: 0, shield: 1 }, { built, fight });
  const pulse = must(pulseAt({ ...after.state, at: 1 }, 'tesla-chain', target), 'It pulses');
  const [tick] = landTick({ ...after.state, at: 1 }, pulse, fight).ticks;
  return { hit: after.ticks[0]?.damage ?? 0, tick: tick?.damage ?? 0 };
};

const MAGNETIC = ['frigid-blast', 'shell-shock'];

/** T-49's readings: the hit with the Electricity icon, and the tick that repeats (BIBLE §16). */
type Reading = { readonly run: Run; readonly hit: number; readonly tick: number };

const READINGS: readonly (readonly [string, Reading])[] = [
  [
    'round 1, part 1, 3 stacks',
    { run: { level: 100, mods: MAGNETIC, stacks: 3 }, hit: 200, tick: 161 },
  ],
  [
    'round 1, part 1, 4 stacks',
    { run: { level: 100, mods: MAGNETIC, stacks: 4 }, hit: 266, tick: 214 },
  ],
  [
    'round 1, part 4, 6 stacks',
    { run: { level: 100, mods: MAGNETIC, stacks: 6 }, hit: 400, tick: 321 },
  ],
  [
    'round 1, part 2, Elementalist',
    {
      run: { level: 100, mods: [...MAGNETIC, 'shotgun-elementalist'], stacks: 3 },
      hit: 380,
      tick: 578,
    },
  ],
  [
    'round 1, part 3, Cleanse Corpus',
    { run: { level: 100, mods: [...MAGNETIC, 'cleanse-corpus'], stacks: 4 }, hit: 346, tick: 361 },
  ],
  [
    'round 2, part 5, level 150',
    { run: { level: 150, mods: MAGNETIC, stacks: 6 }, hit: 544, tick: 436 },
  ],
  [
    'round 2, part 6, 2 stacks',
    { run: { level: 100, mods: MAGNETIC, stacks: 2 }, hit: 134, tick: 108 },
  ],
  [
    'round 2, part 7, Charged Shell',
    {
      run: { level: 100, mods: ['frigid-blast', 'charged-shell'], stacks: 6 },
      hit: 400,
      tick: 381,
    },
  ],
  [
    'round 2, part 8, Chilling Grasp',
    {
      run: { level: 100, mods: ['chilling-grasp', 'shell-shock'], stacks: 5 },
      hit: 334,
      tick: 268,
    },
  ],
];

describe('Magnetic’s break, from the real Hek on a real Crewman, against T-49 (BIBLE §8)', () => {
  it.each(READINGS)('%s: the hit and the tick to the digit', (_name, { run, hit, tick }) => {
    const computed = breakOf(run, {});
    expect([Math.round(computed.hit), Math.round(computed.tick)]).toEqual([hit, tick]);
  });

  it.each(READINGS)('%s: the same without statusDamageOnTheOne (T-55)', (_name, reading) => {
    const computed = breakOf(reading.run, { statusDamageOnTheOne: false });
    expect([Math.round(computed.hit), Math.round(computed.tick)]).toEqual([
      reading.hit,
      reading.tick,
    ]);
  });
});
