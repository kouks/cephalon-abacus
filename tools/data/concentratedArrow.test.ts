import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library } from './realAttack.ts';

/** A rank 30 Artemis Bow's firing modes on the neutral dummy, this share of them on the head. */
const modesOf = (head: number, weaponId = 'artemis-bow') =>
  buildMetrics(
    scenarioSchema.parse({
      ...scenario,
      build: { ...scenario.build, weaponId },
      enemy: { ...scenario.enemy, id: 'neutral-dummy', level: 1 },
      aim: { head, body: 1 - head },
    }),
    library,
  ).byAttack;

/** A firing mode's shot and what it sets off, in that order. */
const shotsOf = (attackId: string, head: number) =>
  must(
    modesOf(head).find((mode) => mode.attackId === attackId),
    attackId,
  ).shots.map(({ shot }) => shot);

type Shot = ReturnType<typeof shotsOf>[number];

/** The expected crit factor of a shot's first hit. */
const critOf = (shot: Shot | undefined) =>
  must(shot?.hits[0], 'A hit').hit.trace.factors.find(({ name }) => name === 'crit')?.value;

const UNCHARGED = 'concentrated-arrow-uncharged-shot';
const CHARGED = 'concentrated-arrow-charged-shot';

describe('Concentrated Arrow: one arrow, and an explosion a headshot sets off (its page, ABA-529)', () => {
  it('is two firing modes of both Artemis Bows, each an arrow and its explosion', () => {
    for (const weaponId of ['artemis-bow', 'artemis-bow-prime']) {
      const modes = modesOf(0, weaponId).filter(({ attackId }) => attackId.startsWith('conc'));
      expect(modes.map(({ attackId, shots }) => [attackId, shots.length])).toEqual([
        [UNCHARGED, 2],
        [CHARGED, 2],
      ]);
    }
  });

  it('sets its 500 Blast off as often as the arrow lands on a head, with 20% status', () => {
    for (const head of [0, 0.4, 1]) {
      const [arrow, explosion] = shotsOf(UNCHARGED, head);
      expect(arrow?.stats.multishot.value).toBe(1);
      expect(explosion?.hits[0]?.share).toBeCloseTo(head, 9);
      expect(explosion?.hits[0]?.hit.trace.factors[0]).toMatchObject({ name: 'base', value: 500 });
      expect(explosion?.stats.statusChance.value).toBeCloseTo(0.2, 9);
    }
  });

  it('adds a flat 50% crit chance to the arrow on a weak point, not to its explosion', () => {
    // A headshot's crit is x2 more: a crit factor of 1 + chance x (2 x 2 - 1) (BIBLE §11).
    const [arrow, explosion] = shotsOf(UNCHARGED, 1);
    expect(critOf(arrow)).toBeCloseTo(1 + 0.75 * 3, 2);
    expect(critOf(explosion)).toBeCloseTo(1 + 0.25 * 1, 2);
    expect(critOf(shotsOf(CHARGED, 1)[0])).toBeCloseTo(1 + 1 * 3, 2);
    expect(critOf(shotsOf(UNCHARGED, 0)[0])).toBeCloseTo(1 + 0.25 * 1, 2);
  });

  it('leaves the bow’s own seven arrows as they were', () => {
    expect(critOf(shotsOf('base-uncharged-shot', 1)[0])).toBeCloseTo(1 + 0.25 * 3, 2);
    expect(shotsOf('base-charged-shot', 1)).toHaveLength(1);
  });
});
