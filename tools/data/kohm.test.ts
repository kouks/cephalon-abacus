import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate, simulate } from '#engine/api.ts';
import { EXPECTED_ROLLER } from '#engine/resolve/roller.ts';
import { cycleOf } from '#engine/timeline/cycle.ts';
import type { CycleState } from '#engine/timeline/weaponCycle.ts';
import { advance, loaded } from '#engine/timeline/weaponCycle.ts';
import type { HitTrace } from '#engine/trace/hitTrace.ts';

import { realAttack, realLibrary as library } from './realAttack.ts';

/** A Kohm, unmodded, on the body of a level 100 Heavy Gunner it can't kill in 6 s. */
const kohmScenario = (weaponId: string) =>
  scenarioSchema.parse({
    ...scenario,
    build: { ...scenario.build, weaponId, attackId: 'normal', modules: [] },
    enemy: { id: 'heavy-gunner', level: 100, steelPath: false, modifiers: [] },
    aim: { head: 0, body: 1 },
    duration: 6,
  });

/** Each shot's time, its pellets, the status chance the procs of each add up to, and its hooks. */
const shotsOf = (trace: readonly HitTrace[]) =>
  [...Map.groupBy(trace, ({ t }) => t).entries()].map(([t, hits]) => {
    const procs = hits
      .flatMap(({ procs: each }) => each)
      .reduce((sum, { count }) => sum + count, 0);
    const hooks = hits[0]?.hooks?.map(({ id, fields }) => `${id}: ${fields.join(', ')}`) ?? [];
    return `${t.toFixed(3)} s: ${hits.length} pellets, ${(procs / hits.length).toFixed(4)} procs each, ${hooks.join() || 'settled'}`;
  });

describe('the Kohm’s spool (the wiki’s Kohm page, BIBLE §14)', () => {
  it('fires one more pellet a shot in a fight, up to 12, splitting the status chance', () => {
    const { trace } = simulate(kohmScenario('kohm'), library);
    expect(shotsOf(trace).slice(0, 13)).toMatchInlineSnapshot(`
      [
        "0.000 s: 1 pellets, 0.7500 procs each, weapon.kohm.spool: multishot, statusChance, ammoCost",
        "0.681 s: 2 pellets, 0.3750 procs each, weapon.kohm.spool: multishot, statusChance, ammoCost",
        "1.135 s: 3 pellets, 0.2500 procs each, weapon.kohm.spool: multishot, statusChance, ammoCost",
        "1.476 s: 4 pellets, 0.1875 procs each, weapon.kohm.spool: multishot, statusChance, ammoCost",
        "1.748 s: 5 pellets, 0.1500 procs each, weapon.kohm.spool: multishot, statusChance, ammoCost",
        "2.021 s: 6 pellets, 0.1250 procs each, weapon.kohm.spool: multishot, statusChance, ammoCost",
        "2.293 s: 7 pellets, 0.1071 procs each, weapon.kohm.spool: multishot, statusChance, ammoCost",
        "2.566 s: 8 pellets, 0.0938 procs each, weapon.kohm.spool: multishot, statusChance, ammoCost",
        "2.838 s: 9 pellets, 0.0833 procs each, weapon.kohm.spool: multishot, statusChance, ammoCost",
        "3.111 s: 10 pellets, 0.0750 procs each, weapon.kohm.spool: multishot, statusChance, ammoCost",
        "3.383 s: 11 pellets, 0.0682 procs each, weapon.kohm.spool: multishot, statusChance",
        "3.656 s: 12 pellets, 0.0625 procs each, settled",
        "3.928 s: 12 pellets, 0.0625 procs each, settled",
      ]
    `);
  });

  it('counts the settled shot in the closed form, and says it leaves the spool out', () => {
    const { trace, warnings } = evaluate(kohmScenario('kuva-kohm'), library);
    const [hit] = trace;
    expect(hit?.hooks).toBeUndefined();
    expect(hit?.procs.reduce((sum, { count }) => sum + count, 0)).toBeCloseTo(0.075, 12);
    expect(warnings).toContainEqual({ code: 'leftOut', attackId: 'normal', what: 'spoolUp' });
  });
});

describe('the Kohm’s rounds a shot (T-89)', () => {
  it('counts down a full magazine as Pavel read it, then holds 66 and a half shots', () => {
    const cycle = cycleOf(must(library.weapons.get('kohm'), 'Kohm'), realAttack('kohm', 'normal'));
    const step = (state: CycleState, at: number) =>
      advance(cycle, { state, event: { kind: 'fire', at, weight: 1 } }, EXPECTED_ROLLER).state;
    const counts: number[] = [];
    let state = loaded(cycle, 0, EXPECTED_ROLLER).state;
    for (let shot = 0; shot < 15; shot += 1) {
      state = step(state, shot);
      counts.push(state.left * 4);
    }
    expect(counts).toEqual([
      244, 243, 242, 241, 239, 237, 235, 232, 229, 226, 222, 218, 214, 210, 206,
    ]);
    expect(state.left + 15).toBe(66.5);
  });
});
