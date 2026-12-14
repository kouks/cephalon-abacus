import { int, literal, object, unknown } from 'zod';

import type { Graph } from '@/sample/layout';

import { type Build, type Builds, shownBuild, withSlots } from './builds';

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * What a value changes from a base: nothing where they are the same, an object's keys that differ,
 * each its own change, and `null` for a key it lacks, which no schema of ours uses. Anything else,
 * an array too, is written whole.
 */
export const changesFrom = (value: unknown, base: unknown): unknown => {
  if (!isRecord(value) || !isRecord(base)) {
    return JSON.stringify(value) === JSON.stringify(base) ? undefined : value;
  }
  const keys = [...new Set([...Object.keys(base), ...Object.keys(value)])];
  const changes = keys.flatMap((key) => {
    if (!(key in value)) return [[key, null]];
    const change = changesFrom(value[key], base[key]);
    return change === undefined ? [] : [[key, change]];
  });
  return changes.length === 0 ? undefined : Object.fromEntries(changes);
};

/** The base with the changes laid over it, a key whose change is `null` taken out. */
export const withChanges = (base: unknown, changes: unknown): unknown => {
  if (changes === undefined) return base;
  if (!isRecord(changes) || !isRecord(base)) return changes;
  const keys = [...new Set([...Object.keys(base), ...Object.keys(changes)])];
  return Object.fromEntries(
    keys.flatMap((key) =>
      changes[key] === null ? [] : [[key, withChanges(base[key], changes[key])]],
    ),
  );
};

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

/** The build on screen alone, as a link carries it: Pavel's call (ABA-400). */
export const shownOnly = (builds: Builds): Builds => ({
  builds: [{ ...shownBuild(builds), id: '1' }],
  selected: '1',
  nextId: 2,
  shared: builds.shared,
});

/** A build's modules left out where its slots, Warframe and buffs give them again. */
const leanBuild = (build: Build): Build => {
  const derived = withSlots(build, build.slots).build.modules;
  const isDerived = changesFrom(build.build.modules, derived) === undefined;
  return isDerived ? { ...build, build: { ...build.build, modules: [] } } : build;
};

/** A build its modules again, where a link left them out. */
export const rebuilt = (build: Build): Build =>
  build.build.modules.length === 0 ? withSlots(build, build.slots) : build;

/** The build on screen, the target and run settings and the graphs, each as it changes the base. */
export const formatTwoOf = (builds: Builds, graphs: readonly Graph[]) => ({
  format: 2,
  build: changesFrom(leanBuild({ ...shownBuild(builds), id: '1' }), BASE.build),
  shared: changesFrom(builds.shared, BASE.shared),
  graphs: changesFrom(graphs, BASE.graphs),
});

/** Format 2: each part left out where it is as the base is. */
const formatTwoSchema = object({
  format: literal(2),
  apiVersion: int(),
  build: unknown().optional(),
  shared: unknown().optional(),
  graphs: unknown().optional(),
  files: unknown().optional(),
});

/** A link's JSON as format 1 has it, its builds, graphs and files, from format 2's; any other as it is. */
export const asFormatOne = (json: unknown): unknown => {
  const two = formatTwoSchema.safeParse(json);
  if (!two.success) return json;
  const { apiVersion, build, shared, graphs, files } = two.data;
  const one = withChanges(BASE.build, build);
  return {
    apiVersion,
    builds: { builds: [one], selected: '1', nextId: 2, shared: withChanges(BASE.shared, shared) },
    graphs: withChanges(BASE.graphs, graphs),
    files,
  };
};
