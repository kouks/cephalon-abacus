import { array, int, literal, object, string, unknown } from 'zod';

import type { Graph } from '@/sample/layout';

import { COMPARE } from './buildTabs';
import { type Build, type Builds, shownBuild, withSlots } from './builds';
import { changesFrom, withChanges } from './changes';
import { type Comparison, comparedOf, renumbered } from './compared';
import { comparingIn, shownComparison } from './comparisons';
import { settingsOf } from './sharedWrites';
import { targetOf } from './targets';

/**
 * What format 2 leaves out (ABA-403): the app's defaults as they were when it was made, a bare
 * Felarx, the target and run settings and the graphs. A copy, frozen apart from `DEFAULT_BUILDS`,
 * so a new default can't change what an old link means.
 */
const BASE = {
  build: {
    id: '1',
    name: 'Felarx',
    build: {
      weaponId: 'felarx',
      modules: [],
      conditionals: { all: 'on', overrides: [] },
      elementOrder: [],
    },
    slots: {},
  },
  shared: {
    enemy: { id: 'clem-armorless', level: 9999, steelPath: true, modifiers: [] },
    aim: { head: 0, body: 1, missBy: 0 },
    distance: 10,
    duration: 20,
    mode: 'montecarlo',
  },
  graphs: [
    { id: 'damage', title: 'Damage', series: ['crits', 'health'] },
    { id: 'dot', title: 'DoT by status', series: ['dot'] },
  ],
} as const;

/** The build on screen alone, as a link carries it (ABA-400), its target as the shared one. */
export const shownOnly = (builds: Builds): Builds => {
  const { target, ...build } = shownBuild(builds);
  return {
    builds: [{ ...build, id: '1' }],
    selected: '1',
    nextId: 2,
    shared: settingsOf(builds.shared, target),
  };
};

/**
 * On a comparison, the builds it compares alone, numbered from 1, as a link carries them (ABA-417),
 * its target as the shared one; a build without its own keeps the one it fought, where they differ.
 */
export const comparedOnly = (builds: Builds, comparison: Comparison): Builds => {
  const view = comparingIn(builds, comparison);
  const all = comparedOf(view).map(({ build }) => build);
  const ids = new Map(all.map(({ id }, index) => [id, String(index + 1)]));
  const id = `c${String(all.length + 1)}`;
  const fought = comparison.target === undefined ? {} : { target: targetOf(builds.shared) };
  return {
    builds: all.map((build, index) => ({ ...fought, ...build, id: String(index + 1) })),
    selected: id,
    nextId: all.length + 2,
    shared: settingsOf(builds.shared, comparison.target),
    comparisons: [{ id, compared: renumbered(view, ids) }],
  };
};

/** What a link carries: the build on screen, or on a comparison the builds it compares. */
export const sharedOf = (builds: Builds): Builds => {
  const shown = shownComparison(builds);
  return shown === undefined ? shownOnly(builds) : comparedOnly(builds, shown);
};

/** A build's modules left out where its slots, Warframe and buffs give them again. */
const leanBuild = (build: Build): Build => {
  const derived = withSlots(build, build.slots).build.modules;
  const isDerived = changesFrom(build.build.modules, derived) === undefined;
  return isDerived ? { ...build, build: { ...build.build, modules: [] } } : build;
};

/** A build its modules again, where a link left them out. */
export const rebuilt = (build: Build): Build =>
  build.build.modules.length === 0 ? withSlots(build, build.slots) : build;

/**
 * The build on screen, or on a comparison the builds it compares and which, as format 2 has the
 * one Compare tab's, then the target and run settings and the graphs, each as it changes the base.
 */
export const formatTwoOf = (builds: Builds, graphs: readonly Graph[]) => {
  const carried = sharedOf(builds);
  const rest = {
    shared: changesFrom(carried.shared, BASE.shared),
    graphs: changesFrom(graphs, BASE.graphs),
  };
  const comparison = carried.comparisons?.[0];
  if (comparison === undefined) {
    const build = changesFrom(leanBuild(shownBuild(carried)), BASE.build);
    return { format: 2, build, ...rest };
  }
  return {
    format: 2,
    selected: COMPARE,
    builds: carried.builds.map((build) => changesFrom(leanBuild(build), BASE.build) ?? {}),
    compared: comparison.compared,
    ...rest,
  };
};

/** Format 2: each part left out where it is as the base is. */
const formatTwoSchema = object({
  format: literal(2),
  apiVersion: int(),
  build: unknown().optional(),
  /** On Compare, each build compared, which are, and that it opens there (ABA-417). */
  builds: array(unknown()).optional(),
  compared: unknown().optional(),
  selected: string().optional(),
  shared: unknown().optional(),
  graphs: unknown().optional(),
  files: unknown().optional(),
});

/** A link's JSON as format 1 has it, its builds, graphs and files, from format 2's; any other as it is. */
export const asFormatOne = (json: unknown): unknown => {
  const two = formatTwoSchema.safeParse(json);
  if (!two.success) return json;
  const { apiVersion, build, builds = [build], selected = '1', compared, shared, files } = two.data;
  const all = builds.map((each) => withChanges(BASE.build, each));
  return {
    apiVersion,
    builds: {
      builds: all,
      selected,
      nextId: all.length + 1,
      shared: withChanges(BASE.shared, shared),
      ...(compared !== undefined && { compared }),
    },
    graphs: withChanges(BASE.graphs, two.data.graphs),
    files,
  };
};
