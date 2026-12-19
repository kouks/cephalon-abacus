import { carries } from '@abacus/data/load/carries';
import type { Library } from '@abacus/data/load/library';
import type { Formed, RosterEntry } from '@abacus/data/schema/group';
import type { Module } from '@abacus/data/schema/module';
import type { Scenario } from '@abacus/data/schema/scenario';

import { withScenario } from '@/combat/combat';
import { countsIn } from '@/engine/groups';
import { formatShare } from '@/format/numbers';
import { defined } from '@/ui/props';

import type { EnemyContext } from './enemyFields';
import { isClem } from './target';

/** A battle group being set up: a draft, whose roster may not add up yet (`problemsOf`). */
export type GroupContext = EnemyContext & { readonly group: Formed };

/** Picking a battle group starts from this one, so it can be fought at once. */
const STARTING: Formed = {
  formation: 'hallway',
  count: 18,
  roster: [
    { id: 'kuva-heavy-gunner-eximus', count: 2 },
    { id: 'kuva-heavy-gunner', share: 0.3 },
    { id: 'kuva-lancer', share: 0.45 },
    { id: 'kuva-butcher', share: 0.25 },
  ],
  targeting: { rule: 'value' },
  retarget: 0.5,
};

/** Its level coming from Clem, whose own would never die. */
const STARTING_LEVEL = 165;

/** The scenario's battle group, where the picker can set it up: not one a case placed. */
export const formedIn = ({ group }: Pick<Scenario, 'group'>): Formed | undefined =>
  group !== undefined && 'formation' in group ? group : undefined;

/** A fight's kinds as its roster lists them: the engine has them in the order they stand. */
export const inRosterOrder = <T extends { readonly id: string }>(
  kinds: readonly T[],
  scenario: Scenario,
): readonly T[] => {
  const order = formedIn(scenario)?.roster.map(({ id }) => id) ?? [];
  return kinds.toSorted((one, other) => order.indexOf(one.id) - order.indexOf(other.id));
};

/** Whether an enemy fought can carry a modifier: in a group, only those that can have it (ABA-595). */
export const anyCarries = (scenario: Scenario, modifier: Module, library: Library) => {
  const kinds = formedIn(scenario)?.roster ?? [scenario.enemy];
  return kinds.some(({ id }) => carries(library.enemies.get(id), modifier));
};

/**
 * The scenario against this group: its enemy becomes the roster's first kind, with the level, Steel
 * Path and statuses they all share, and the modifiers one of them can carry. What was one enemy's alone goes.
 */
export const withGroup = (scenario: Scenario, group: Formed, library: Library): Scenario => {
  const { level, steelPath, statuses, modifiers } = scenario.enemy;
  const { head, body, missBy } = scenario.aim;
  const id = group.roster[0]?.id ?? scenario.enemy.id;
  const next = withScenario(scenario, {
    group,
    enemy: { id, level, steelPath, modifiers, ...defined({ statuses }) },
    aim: { head, body, ...defined({ missBy }) },
  });
  const carried = modifiers.filter(({ moduleId }) => {
    const modifier = library.modules.get(moduleId);
    return modifier === undefined || anyCarries(next, modifier, library);
  });
  return { ...next, enemy: { ...next.enemy, modifiers: carried } };
};

/** The scenario against the battle group it has, or the starting one: off Clem's level and Steel Path. */
export const withStartingGroup = (scenario: Scenario, library: Library): Scenario => {
  if (formedIn(scenario) !== undefined) return scenario;
  const from = isClem(scenario.enemy.id)
    ? { ...scenario, enemy: { ...scenario.enemy, level: STARTING_LEVEL, steelPath: false } }
    : scenario;
  return withGroup(from, STARTING, library);
};

/** How far from 100% shares may add up to, as thirds typed to a tenth of a percent do. */
const SLACK = 0.005;

const sum = (values: readonly number[]) => values.reduce((all, each) => all + each, 0);

/** What a roster's shares and fixed counts add up to; no share at all is none. */
export const totalsOf = ({ roster }: Pick<Formed, 'roster'>) => {
  const shares = roster.flatMap((each) => ('share' in each ? [each.share] : []));
  return {
    share: shares.length === 0 ? undefined : sum(shares),
    fixed: sum(roster.map((each) => ('count' in each ? each.count : 0))),
  };
};

/** Whether the shares add up to 100%, as the picker asks: the engine takes them as weights. */
export const isShareWhole = (group: Pick<Formed, 'roster'>) =>
  Math.abs((totalsOf(group).share ?? 1) - 1) <= SLACK;

/** How many of each kind the roster comes to; shares short of 100% leave the rest to no one. */
export const kindCounts = (group: Formed): ReadonlyMap<string, number> => {
  const missing = 1 - (totalsOf(group).share ?? 1);
  const noOne: readonly RosterEntry[] =
    missing > 0 && !isShareWhole(group) ? [{ id: '', share: missing }] : [];
  const counts = countsIn([...group.roster, ...noOne], group.count);
  counts.delete('');
  return counts;
};

const fixedProblem = (group: Formed) => {
  const { fixed, share } = totalsOf(group);
  const of = `${String(fixed)} of ${String(group.count)} enemies`;
  if (fixed > group.count) return [`Counts take ${of}`];
  return share === undefined && fixed < group.count ? [`Counts come to ${of}`] : [];
};

/** Why the group can't fight yet: none where its shares and counts add up, and each kind has some. */
export const problemsOf = (group: Formed, library: Library): readonly string[] => {
  if (group.roster.length === 0) return ['The group has no enemies'];
  const { share = 1, fixed } = totalsOf(group);
  const counts = kindCounts(group);
  const empty = group.roster.flatMap((each) => {
    if (!('share' in each) || fixed > group.count || counts.get(each.id) !== 0) return [];
    const name = library.enemies.get(each.id)?.name ?? each.id;
    return [`${name}’s ${formatShare(each.share)} comes to no enemies`];
  });
  return [
    ...fixedProblem(group),
    ...(isShareWhole(group) ? [] : [`Shares add up to ${formatShare(share)}, not 100%`]),
    ...empty,
  ];
};
