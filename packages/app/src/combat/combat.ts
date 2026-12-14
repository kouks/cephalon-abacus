import type { Scenario } from '@abacus/data/schema/scenario';
import type { Stance } from '@abacus/data/schema/stance';
import type { Weapon } from '@abacus/data/schema/weapon';

type Build = Scenario['build'];
type Patch<T> = { readonly [K in keyof T]?: T[K] | undefined };

/** Drops the fields set to nothing, so the scenario leaves them out rather than holding undefined. */
const withoutUndefined = <T extends object>(object: Patch<T>) =>
  Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined)) as T;

/** The build with fields changed; one set to `undefined` goes. */
export const patchedBuild = (build: Build, patch: Patch<Build>): Build =>
  withoutUndefined<Build>({ ...build, ...patch });

/** The scenario with build fields changed; one set to `undefined` goes. */
export const withBuild = (scenario: Scenario, patch: Patch<Build>): Scenario => ({
  ...scenario,
  build: patchedBuild(scenario.build, patch),
});

/** The scenario with its enemy's fields changed; one set to `undefined` goes. */
export const withEnemy = (scenario: Scenario, patch: Patch<Scenario['enemy']>): Scenario => ({
  ...scenario,
  enemy: withoutUndefined<Scenario['enemy']>({ ...scenario.enemy, ...patch }),
});

/** The scenario with its own fields changed; one set to `undefined` goes. */
export const withScenario = (scenario: Scenario, patch: Patch<Scenario>): Scenario =>
  withoutUndefined<Scenario>({ ...scenario, ...patch });

/** The zoom level aimed at: the first, the default, for `true`; none from the hip. */
export const zoomOf = ({ aiming }: Build, weapon: Weapon) => {
  if (aiming === undefined || aiming === false) return undefined;
  return aiming === true ? weapon.zoomLevels?.[0]?.zoom : aiming;
};

/** The stances a melee weapon can take: those of its class. */
export const stancesFor = (stances: readonly Stance[], weapon: Weapon) =>
  stances.filter((stance) => stance.class === weapon.melee?.stanceClass);
