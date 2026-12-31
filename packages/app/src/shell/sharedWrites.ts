import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

import { patchedBuild } from '@/combat/combat';
import { meleeAim, MELEE_DISTANCE } from '@/melee/meleeSetup';
import { startingStance } from '@/melee/meleeWrites';
import { distanceAfter } from '@/target/distance';

import { withRun } from './answers';
import { type Build, type Builds, shownBuild, withCombat, withShown } from './builds';
import { comparedOf } from './compared';
import { changed, comparingIn, shownComparison } from './comparisons';
import { type Target, targetOf, withTarget } from './targets';

type Settings = Builds['shared'];

/** What of a build's tab its scenario is made of. */
export type Fought = Pick<Build, 'build'> & { readonly headshots?: number | undefined };

/**
 * A build's scenario, with its tab's settings (`settingsOf`). A melee weapon's hits land on the
 * head as often as the build says, wherever the guns aim, from beside the target, however far off they
 * are (ABA-620), and a build with nothing in its stance slot swings its class's own combos, as the
 * Melee dialog's None does (ABA-383).
 */
export const scenarioOf = (
  settings: Settings,
  { build, headshots }: Fought,
  library: Library | undefined,
): Scenario => {
  const weapon = library?.weapons.get(build.weaponId);
  if (library === undefined || weapon?.melee === undefined) return { ...settings, build };
  const stance = build.stance ?? startingStance({ weapon, stances: [...library.stances.values()] });
  return {
    ...settings,
    aim: meleeAim(headshots),
    distance: MELEE_DISTANCE,
    build: patchedBuild(build, { stance }),
  };
};

const merged = new WeakMap<Settings, WeakMap<Target, Settings>>();

/**
 * A tab's settings: those the tabs share, with its own target, or the shared one where it has none,
 * as a tab kept or linked before ABA-585. The same object while both are, as the engine's answers
 * are matched to the scenario they answer.
 */
export const settingsOf = (shared: Settings, target: Target | undefined): Settings => {
  if (target === undefined) return shared;
  const byTarget = merged.get(shared) ?? new WeakMap<Target, Settings>();
  merged.set(shared, byTarget);
  const settings = byTarget.get(target) ?? withTarget(shared, target);
  byTarget.set(target, settings);
  return settings;
};

/** The tab on screen: a comparison, or a build. */
const shownTab = (state: Builds) => shownComparison(state) ?? shownBuild(state);

/** The settings of the tab on screen: the shared ones, with its own target (ABA-585). */
export const shownSettingsOf = (state: Builds) => settingsOf(state.shared, shownTab(state).target);

/** The tab on screen with this target, every other tab's left as it was (ABA-585). */
export const withShownTarget = (state: Builds, target: Target): Builds => {
  const comparison = shownComparison(state);
  return comparison === undefined
    ? withShown(state, { ...shownBuild(state), target })
    : changed(state, comparison.id, (each) => ({ ...each, target }));
};

/** A tab's own target, its battle group as near as the second weapon fights it (ABA-635). */
const targetNear = (
  { shared, target }: { readonly shared: Settings; readonly target: Target | undefined },
  from: Weapon | undefined,
  to: Weapon | undefined,
): Target | undefined => {
  const fought = target ?? targetOf(shared);
  const distance = distanceAfter([fought, from], [fought, to]);
  return distance === fought.distance ? target : { ...fought, distance };
};

/** The weapon on screen: the build's, or the first compared's, as Compare picks its target with it. */
const weaponOn = (state: Builds, library: Library | undefined) => {
  const comparison = shownComparison(state);
  const build =
    comparison === undefined
      ? shownBuild(state)
      : comparedOf(comparingIn(state, comparison))[0]?.build;
  return build && library?.weapons.get(build.build.weaponId);
};

/** A tab just added, on screen, with the target of the tab on screen before it (ABA-585). */
export const withTargetOf = (
  before: Builds,
  after: Builds,
  library: Library | undefined,
): Builds => {
  const tab = { shared: before.shared, target: shownTab(before).target };
  const target = targetNear(tab, weaponOn(before, library), weaponOn(after, library));
  return target === undefined ? after : withShownTarget(after, target);
};

/** A build changed, its weapon too or not. */
export const withChanged = (state: Builds, next: Build, library: Library | undefined): Builds => {
  const weaponIn = (builds: readonly Build[]) =>
    library?.weapons.get(builds.find(({ id }) => id === next.id)?.build.weaponId ?? '');
  const tab = { shared: state.shared, target: next.target };
  const target = targetNear(tab, weaponIn(state.builds), weaponIn([next]));
  return withShown(state, target === undefined ? next : { ...next, target });
};

/**
 * The screen's writes: the run's settings and the combat settings, which the tabs share, and the
 * target, the tab on screen's own, which Effort's aim and distance are part of. A melee build's aim
 * stays its own, and the guns' stays theirs.
 */
export const sharedWritesOf = (
  state: Builds,
  setState: (next: Builds) => void,
  weapon: Weapon | undefined,
) => {
  const targeted = (next: Scenario) =>
    targetOf(weapon?.melee === undefined ? next : { ...next, aim: shownSettingsOf(state).aim });
  return {
    handleChange: (next: Scenario) => {
      setState({ ...state, shared: withRun(state.shared, next) });
    },
    handleCombat: (next: Scenario) => {
      setState(withShownTarget(withCombat(state, next), targeted(next)));
    },
    handleTarget: (next: Scenario) => {
      setState(withShownTarget(state, targeted(next)));
    },
  };
};
