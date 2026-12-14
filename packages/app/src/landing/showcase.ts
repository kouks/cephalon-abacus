import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { SimulationResult } from '@abacus/engine';

import { namesIn } from '@/format/names';
import { formatDamage } from '@/format/numbers';
import { whereOf } from '@/sample/shot';
import { shotsOf } from '@/sample/shots';
import { shotSummaryOf } from '@/sample/shotSummary';

/** The mods of the build the landing page shows, in their slots' order. */
export const SHOWCASE_MODS = [
  'primed-point-blank',
  'primed-ravage',
  'critical-deceleration',
  'galvanized-hell',
  'blaze',
] as const;

/**
 * The runs the landing page fights: the fewest that tell the same best tenth, median and worst tenth
 * as 200, on the one Worker, as a visit shouldn't spin up the fans (ABA-337).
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

/** The first shot of a run with a crit on the head, else its first: its title, where, and pellets. */
export const showcaseShotOf = (fight: SimulationResult, library: Library) => {
  const shots = shotsOf(fight.trace);
  const shot =
    shots.find(({ hits }) =>
      hits.some(({ critTier = 0, part }) => critTier > 0 && part?.id === 'head'),
    ) ?? shots[0];
  if (shot === undefined) return undefined;
  const summary = shotSummaryOf(shot, library);
  return {
    title: `Shot ${String(shot.number)}`,
    where: `${whereOf(fight, shot)} · ${fightWords(SHOWCASE, library)}`,
    damage: formatDamage(summary.total),
    breakdown: { pellets: shot.hits, nameOf: namesIn(library), summary },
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
