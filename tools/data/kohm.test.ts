import { describe, expect, it } from 'vitest';

import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate, simulate } from '#engine/api.ts';
import type { HitTrace } from '#engine/trace/hitTrace.ts';

import { realLibrary as library } from './realAttack.ts';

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
        "0.000 s: 1 pellets, 0.7500 procs each, weapon.kohm.spool: multishot, statusChance",
        "0.681 s: 2 pellets, 0.3750 procs each, weapon.kohm.spool: multishot, statusChance",
        "1.135 s: 3 pellets, 0.2500 procs each, weapon.kohm.spool: multishot, statusChance",
        "1.476 s: 4 pellets, 0.1875 procs each, weapon.kohm.spool: multishot, statusChance",
        "1.748 s: 5 pellets, 0.1500 procs each, weapon.kohm.spool: multishot, statusChance",
        "2.021 s: 6 pellets, 0.1250 procs each, weapon.kohm.spool: multishot, statusChance",
        "2.293 s: 7 pellets, 0.1071 procs each, weapon.kohm.spool: multishot, statusChance",
        "2.566 s: 8 pellets, 0.0938 procs each, weapon.kohm.spool: multishot, statusChance",
        "2.838 s: 9 pellets, 0.0833 procs each, weapon.kohm.spool: multishot, statusChance",
        "3.111 s: 10 pellets, 0.0750 procs each, weapon.kohm.spool: multishot, statusChance",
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
