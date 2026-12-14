import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import { GUN_WORDS } from '@/format/attackWords';
import { namesIn } from '@/format/names';
import { formatDamage } from '@/format/numbers';
import { shotSummaryOf } from '@/sample/shotSummary';

import type { ShowcaseRun } from './showcaseRun';
import showcaseRun from './showcaseRun.json';

/** The mods of the build the landing page shows, in their slots' order. */
export const SHOWCASE_MODS = [
  'primed-point-blank',
  'primed-ravage',
  'critical-deceleration',
  'galvanized-hell',
  'blaze',
] as const;

/**
 * The runs the landing page shows: the fewest that tell the same best tenth, median and worst tenth
 * as 200 (ABA-337), so `showcaseRun.test.ts` fights them quickly.
 */
export const SHOWCASE_RUNS = 50;

/**
 * The build the landing page shows: Strun Prime, a crit shotgun, and five mods at a level 150 Heavy
 * Gunner (ABA-326).
 */
export const SHOWCASE: Scenario = {
  build: {
    weaponId: 'strun-prime',
    modules: SHOWCASE_MODS.map((moduleId) => ({ moduleId })),
    conditionals: { all: 'off', overrides: [] },
    elementOrder: [],
  },
  enemy: { id: 'heavy-gunner', level: 150, steelPath: false, modifiers: [] },
  aim: { head: 0.6, body: 0.4, missBy: 0 },
  distance: 10,
  duration: 30,
  mode: 'montecarlo',
  runs: SHOWCASE_RUNS,
  seed: 1,
};

/** "Strun Prime on a level 150 Heavy Gunner". */
const fightWords = ({ build, enemy }: Scenario, library: Library) =>
  `${library.weapons.get(build.weaponId)?.name ?? build.weaponId} on a level ${String(enemy.level)} ${library.enemies.get(enemy.id)?.name ?? enemy.id}`;

/**
 * The showcase's fight, as `showcaseRun.test.ts` checks the engine fights it (ABA-398). JSON's types
 * are wider than the engine's, so it goes through `unknown`: the test holds it to the engine's own.
 * Each hit's damage by type is kept as its entries, and becomes a Map again here.
 */
const kept = showcaseRun as unknown as ShowcaseRun;
export const SHOWCASE_RUN: ShowcaseRun = {
  ...kept,
  shot: {
    ...kept.shot,
    hits: kept.shot.hits.map((hit) => ({ ...hit, perType: new Map(hit.perType) })),
  },
};

/** The shot the page opens: its title, where, its damage and its pellets, named from the library. */
export const showcaseShotOf = ({ shot, where }: ShowcaseRun, library: Library) => {
  // The showcase is a gun's shot.
  const summary = shotSummaryOf(shot, { library, words: GUN_WORDS });
  return {
    title: `Shot ${String(shot.number)}`,
    where: `${where} · ${fightWords(SHOWCASE, library)}`,
    damage: formatDamage(summary.total),
    breakdown: { pellets: shot.hits, nameOf: namesIn(library), summary, words: GUN_WORDS },
  };
};

/** The showcase's mods, from the library. */
export const showcaseModsOf = ({ modules }: Library) =>
  SHOWCASE_MODS.flatMap((id) => modules.get(id) ?? []);

/** The version the library targets, as the patch notes name it: "Update 44, Hotfix 44.1.4.1". */
export const versionOf = ({ weapons }: Library) => {
  const gameVersion = weapons.get(SHOWCASE.build.weaponId)?.gameVersion ?? '';
  return `Update ${gameVersion.split('.')[0] ?? gameVersion}, Hotfix ${gameVersion}`;
};

/** What the landing page's copy counts, from the library, so it never goes stale. */
export const countsOf = ({ weapons, modules, enemies }: Library) => ({
  weapons: weapons.size,
  mods: [...modules.values()].filter(({ kind }) => kind === 'mod').length,
  enemies: enemies.size,
});

/** The battle group the landing page shows, as the target dialog will offer it once the engine fights several. */
export const GROUP = [
  { id: 'elite-lancer', count: 8 },
  { id: 'heavy-gunner', count: 4 },
  { id: 'bombard', count: 2 },
  { id: 'napalm', count: 1 },
  { id: 'heavy-gunner-eximus', count: 2, kind: 'Eximus' },
  { id: 'bombard-eximus', count: 1, kind: 'Eximus' },
] as const;

/** Its enemies by name, from the library. */
export const groupRowsOf = ({ enemies }: Library) =>
  GROUP.map(({ id, count, ...rest }) => ({
    name: enemies.get(id)?.name ?? id,
    count,
    kind: 'kind' in rest ? rest.kind : undefined,
  }));
