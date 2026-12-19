import { expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import { FORMATIONS } from '@abacus/data/schema/group';

import { groupLayout, simulate } from '@/api';
import { groupSetupOf } from '@/testing/group';
import { fightOf } from '@/testing/metrics';

const ROSTER = [
  { id: 'chief', count: 2 },
  { id: 'brute', share: 0.4 },
  { id: 'grunt', share: 0.6 },
];

const RULES = [{ rule: 'value' }, { rule: 'density', radius: 5 }];
const CASES = FORMATIONS.flatMap((formation) =>
  RULES.map((targeting) => ({ formation, targeting, rule: targeting.rule })),
);

it.each(CASES)(
  'lays out $formation as an expected-value fight does, and takes the same first by $rule',
  ({ formation, targeting }) => {
    const group = { formation, targeting, count: 18, roster: ROSTER };
    const setup = groupSetupOf({ scenario: { group, distance: 12, duration: 1 } });
    const { scenario, library } = fightOf(setup);
    const standing = { group: must(scenario.group, 'The group'), distance: 12 };
    const { enemies, first } = groupLayout(standing, library);
    const fought = simulate(scenario, library).timeline.group;
    expect(enemies.map(({ id, role, x, y }) => ({ id, role, place: { x, y } }))).toEqual(
      fought?.enemies.map(({ id, role, place }) => ({ id, role, place })),
    );
    expect(first).toBe(fought?.target[0]?.value);
  },
);
