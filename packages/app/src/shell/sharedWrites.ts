import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

import { patchedBuild } from '@/combat/combat';
import { MELEE_AIM } from '@/melee/meleeSetup';
import { startingStance } from '@/melee/meleeWrites';

import { withRun } from './answers';
import { type Builds, shownBuild, withCombat, withShown } from './builds';
import { changed, shownComparison } from './comparisons';
import { type Target, targetOf, withTarget } from './targets';

type Settings = Builds['shared'];

/**
 * A build's scenario, with its tab's settings (`settingsOf`). A melee weapon's hits land as melee
 * hits do, wherever the guns aim, and a build with nothing in its stance slot swings its class's
 * own combos, as the Melee dialog's None does (ABA-383).
 */
export const scenarioOf = (
  settings: Settings,
  build: Scenario['build'],
  library: Library | undefined,
): Scenario => {
  const weapon = library?.weapons.get(build.weaponId);
  if (library === undefined || weapon?.melee === undefined) return { ...settings, build };
  const stance = build.stance ?? startingStance({ weapon, stances: [...library.stances.values()] });
  return { ...settings, aim: MELEE_AIM, build: patchedBuild(build, { stance }) };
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

/** A tab just added, on screen, with the target of the tab on screen before it (ABA-585). */
export const withTargetOf = (before: Builds, after: Builds): Builds => {
  const { target } = shownTab(before);
  return target === undefined ? after : withShownTarget(after, target);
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
