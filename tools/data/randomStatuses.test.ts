import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import type { ModuleInstance } from '#data/schema/scenario.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { simulate } from '#engine/api.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library } from './realAttack.ts';

type Swing = {
  readonly weaponId: string;
  readonly attackId: string;
  /** The combo counter: 8x from 140 on (BIBLE §12). */
  readonly combo: number;
  readonly modules?: readonly ModuleInstance[];
  readonly change?: object;
};

const parse = ({ weaponId, attackId, combo, modules = [], change = {} }: Swing) =>
  scenarioSchema.parse({
    ...scenario,
    build: { ...scenario.build, weaponId, attackId, combo, modules },
    enemy: { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] },
    aim: { head: 0, body: 1 },
    ...change,
  });

/** How many procs of each status the attack's first hit has, in expected value. */
const procsOf = (swing: Swing) => {
  const modes = buildMetrics(parse(swing), library).byAttack;
  const mode = must(
    modes.find(({ attackId }) => attackId === swing.attackId),
    swing.attackId,
  );
  const { trace } = must(mode.shots[0]?.shot.hits[0], 'A hit').hit;
  return new Map(trace.procs.map(({ status, count }) => [status, count]));
};

/** What the module adds to the hit's procs. */
const addedBy = (moduleId: string, swing: Swing, rank?: number) => {
  const bare = procsOf(swing);
  const modded = procsOf({
    ...swing,
    modules: [{ moduleId, ...(rank === undefined ? {} : { rank }) }],
  });
  return [...modded].map(([status, count]) => [status, count - (bare.get(status) ?? 0)] as const);
};

const sumOf = (added: ReturnType<typeof addedBy>) =>
  added.reduce((sum, [, count]) => sum + count, 0);

describe('Amanata Pressure (its page, ABA-526)', () => {
  // The wiki gives no damage for the Amanata's heavy attack, so an Orthos shows it on one.
  const at = (attackId: string, combo: number, weaponId = 'amanata') =>
    addedBy('amanata-pressure', { weaponId, attackId, combo });

  it('gives a heavy attack and a heavy slam one random status from 8x combo', () => {
    expect(sumOf(at('heavy', 140, 'orthos'))).toBeCloseTo(1, 9);
    expect(sumOf(at('heavy-slam', 140))).toBeCloseTo(1, 9);
    expect(sumOf(at('heavy-slam', 139))).toBeCloseTo(0, 9);
    expect(sumOf(at('normal', 140))).toBeCloseTo(0, 9);
  });

  it('picks it among 13, each as likely, never Void or Tau', () => {
    const picked = at('heavy-slam', 140).filter(([, count]) => count > 0);
    expect(picked).toHaveLength(13);
    for (const [, count] of picked) expect(count).toBeCloseTo(1 / 13, 9);
    expect(picked.map(([status]) => status)).not.toContain('bullet-attractor');
    expect(picked.map(([status]) => status)).not.toContain('status-vulnerability');
  });
});

describe('Melee Scourge (its page, ABA-526)', () => {
  const SWING = { weaponId: 'skana', attackId: 'normal', combo: 0 };

  it('gives 7 random statuses on 15% of hits, up to 5x combo, and 2 at rank 0', () => {
    expect(sumOf(addedBy('melee-scourge', SWING))).toBeCloseTo(0.15 * 7, 9);
    expect(sumOf(addedBy('melee-scourge', SWING, 0))).toBeCloseTo(0.15 * 2, 9);
    expect(sumOf(addedBy('melee-scourge', { ...SWING, combo: 99 }))).toBeCloseTo(0.15 * 7, 9);
    expect(sumOf(addedBy('melee-scourge', { ...SWING, combo: 100 }))).toBeCloseTo(0, 9);
  });

  it('gives all 7 at once in a drawn fight, or none', () => {
    const modules = [{ moduleId: 'melee-scourge' }];
    const change = { duration: 60, mode: 'montecarlo', runs: 1 };
    const { trace } = simulate(parse({ ...SWING, modules, change }), library);
    const scourged = trace.filter(({ hooks = [] }) => hooks.length > 0);
    const countOf = ({ procs }: (typeof trace)[number]) =>
      procs.reduce((sum, { count }) => sum + count, 0);
    expect(scourged.length).toBeGreaterThan(0);
    expect(scourged.length).toBeLessThan(trace.length / 2);
    for (const hit of scourged) expect(countOf(hit)).toBeGreaterThanOrEqual(7);
  });
});
