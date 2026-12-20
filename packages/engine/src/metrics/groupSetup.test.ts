import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import { enemy } from '@abacus/data/testing/fixtures';

import { makeLoadout } from '@/build/loadout';
import type { Roller } from '@/resolve/roller';
import { drawingRoller, EXPECTED_ROLLER } from '@/resolve/roller';
import { seededDraws } from '@/resolve/seeded';
import { fightOf } from '@/testing/metrics';
import { procOf } from '@/testing/tick';
import type { TimelineEvent } from '@/timeline/events';
import type { Fighting, Setup } from '@/timeline/fighting';
import { handlerOf } from '@/timeline/handling';
import { stacksOn } from '@/timeline/statuses';
import { loaded } from '@/timeline/weaponCycle';

import { RETARGET, setupsOf } from './groupSetup';

const GRUNT = { ...enemy, id: 'grunt', name: 'Grunt', baseHealth: 400 };
const BOSS = { ...GRUNT, id: 'boss', name: 'Boss', statusCaps: { cold: 4 } };

const FORMED = {
  formation: 'spread',
  count: 6,
  roster: [{ id: 'grunt', share: 1 }],
  targeting: { rule: 'value' },
};

/** The fight's setups against this group, at a level 1 grunt's stats, 10 m away. */
const setupsAgainst = (
  group: object,
  { roller = EXPECTED_ROLLER, statuses = {} }: { roller?: Roller; statuses?: object } = {},
) => {
  const { scenario, library } = fightOf({
    enemies: [GRUNT, BOSS],
    scenario: {
      enemy: { id: 'grunt', level: 1, steelPath: false, modifiers: [], statuses },
      group,
    },
  });
  const loadout = makeLoadout(scenario, library);
  return setupsOf(scenario, { loadout, attackId: 'normal', roller });
};

const placesOf = (setups: readonly Setup[]) =>
  must(setups[0], 'A setup').foes.map((foe) => foe.place);

describe('a group fight’s setups (BIBLE §18)', () => {
  it('are one for each enemy, sharing them all and the group’s rules', () => {
    const setups = setupsAgainst(FORMED);
    expect(setups).toHaveLength(6);
    const [first] = setups;
    expect(setups.every(({ foes, group }) => foes === first?.foes && group === first.group)).toBe(
      true,
    );
    expect(first?.group).toEqual({ targeting: { rule: 'value' }, retarget: RETARGET });
  });

  it('lay the group out nominally in expected value, and from each run’s draws otherwise', () => {
    expect(placesOf(setupsAgainst(FORMED))).toEqual(placesOf(setupsAgainst(FORMED)));
    const run = (seed: number) =>
      placesOf(setupsAgainst(FORMED, { roller: drawingRoller(seededDraws(seed)) }));
    expect(run(1)).toEqual(run(1));
    expect(run(1)).not.toEqual(run(2));
    expect(run(1)).not.toEqual(placesOf(setupsAgainst(FORMED)));
  });
});

const PAIR = {
  placed: [
    { id: 'grunt', x: 0, y: 10 },
    { id: 'grunt', x: 0, y: 30 },
  ],
  targeting: { rule: 'value' },
};

it('each enemy of a group starts with the scenario’s statuses, under its own caps (ABA-586)', () => {
  const placed = [...PAIR.placed, { id: 'boss', x: 0, y: 50 }];
  const statuses = { virus: 3, freeze: 6 };
  const [setup] = setupsAgainst({ ...PAIR, placed }, { statuses });
  const starts = must(setup, 'A setup').foes.map(({ start }) => stacksOn(start.statuses, 0));
  expect(starts.map((stacks) => Object.fromEntries(stacks))).toEqual([
    statuses,
    statuses,
    { virus: 3, freeze: 4 },
  ]);
});

/** The fight as it starts, at its first target. */
const startOf = (setup: Setup): Fighting => ({
  foes: setup.foes.map(({ start }) => ({ enemy: start, pulsing: new Set<string>() })),
  target: 0,
  cycle: loaded(setup.cycle, 0, setup.roller).state,
});

describe('an enemy of a group, not the target (BIBLE §18)', () => {
  const [setup] = setupsAgainst(PAIR);
  const landed = { hits: [], ticks: [], hitsOn: [], ticksOn: [] };
  const context = { ...must(setup, 'A setup'), ...landed, swaps: [], refilled: [] };
  const handle = handlerOf(context);

  it('is at its own distance, and so meets its own falloff', () => {
    const [near, far] = context.foes;
    expect(far?.fight.enemy).not.toBe(near?.fight.enemy);
    expect(far?.place).toEqual({ x: 0, y: 30 });
  });

  it('dies of a DoT left on it, which counts a kill and leaves the target be', () => {
    const tick: TimelineEvent = { kind: 'procTick', at: 1, proc: procOf({ share: 40 }), enemy: 1 };
    const ticked = handle(startOf(context), tick);
    const death = must(
      ticked.next.find(({ kind }) => kind === 'enemyDeath'),
      'It dies',
    );
    const died = handle(ticked.state, death);
    expect(died.state.foes.map(({ diedAt }) => diedAt)).toEqual([undefined, 1]);
    expect(died.state).toMatchObject({ target: 0 });
    expect(died.state.readyAt).toBeUndefined();
    expect(died.next).toEqual([{ kind: 'kill', at: 1 }]);
    expect(died.isOver).toBeUndefined();
  });
});
