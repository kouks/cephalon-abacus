import type { Scenario } from '@abacus/data/schema/scenario';

/** A scenario for stories and tests: the build against the neutral dummy, body shots at 10 m. */
export const scenarioOf = (build: Partial<Scenario['build']> & { weaponId: string }): Scenario => ({
  build: { modules: [], conditionals: { all: 'on', overrides: [] }, elementOrder: [], ...build },
  enemy: { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] },
  aim: { head: 0, body: 1, missBy: 0 },
  distance: 10,
  duration: 20,
  mode: 'expected',
});
