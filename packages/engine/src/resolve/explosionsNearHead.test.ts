import { describe, expect, it } from 'vitest';

import { add, mod } from '@/testing/build';
import { BLAST, GRENADE, measureBuild, simulateBuild } from '@/testing/metrics';

/** Caput Mortuum: +50% headshot damage. */
const CAPUT = mod('caput-mortuum', [add('headshot.damage', 0.5)]);
const AIM = { head: 0.6, body: 0.4 };

/** A grenade's shot, 75 of its own and a blast of 350, less the grenade's part of it. */
const blastOf = (change: object = {}, setup: object = {}) => {
  const perShot = (links: readonly string[]) =>
    measureBuild({
      attacks: [
        { ...GRENADE, linkedAttacks: links },
        { ...BLAST, ...change },
      ],
      modules: [CAPUT],
      scenario: { aim: AIM },
      ...setup,
    }).perShot;
  return perShot(['blast']) - perShot([]);
};

describe('an explosion aimed at a head (T-102, ABA-605)', () => {
  it('takes headshot damage bonuses half the time, without the head’s 3x', () => {
    expect(blastOf()).toBeCloseTo(350 * (0.3 * 1.5 + 0.7), 9);
    expect(blastOf({}, { scenario: { aim: { head: 0, body: 1 } } })).toBeCloseTo(350, 9);
    expect(blastOf({}, { assumptions: { explosionsNearHead: false } })).toBeCloseTo(350, 9);
  });

  it('is one hit on the body where the build has no such bonus', () => {
    const { byAttack } = measureBuild({ attacks: [GRENADE, BLAST], scenario: { aim: AIM } });
    const blast = byAttack[0]?.shots.find(({ attackId }) => attackId === 'blast');
    expect(blast?.shot.hits.map(({ share }) => share)).toEqual([1]);
  });

  it('takes them half the times a headshot sets it off', () => {
    expect(blastOf({ onHeadshot: true })).toBeCloseTo(0.6 * 350 * 1.25, 9);
  });

  it('takes none where it lies and hits again, as a cloud does', () => {
    const cloud = { repeats: { count: 3, every: 0.1 } };
    expect(blastOf(cloud)).toBeCloseTo(3 * 350, 9);
  });

  it('shows the bonus or not in a run, about as often, and is no headshot', () => {
    const buff = mod('buff', [
      add('fireRate', 0.001, {
        condition: {
          trigger: 'onHeadshot',
          target: 'self',
          stacks: { max: 1000, perTrigger: 1, decay: 'one', duration: 100 },
        },
      }),
    ]);
    const { trace, timeline } = simulateBuild({
      attacks: [GRENADE, BLAST],
      modules: [CAPUT, buff],
      build: { conditionals: { all: 'off', overrides: [] } },
      scenario: { aim: { head: 1, body: 0 }, duration: 12, mode: 'montecarlo', runs: 1, seed: 7 },
    });
    const blasts = trace.filter(({ perType }) => perType.has('blast'));
    const shown = blasts.map(({ perType }) => Math.round(perType.get('blast') ?? 0));
    expect(new Set(shown)).toEqual(new Set([350, 525]));
    const raised = shown.filter((damage) => damage === 525).length / shown.length;
    expect(raised).toBeGreaterThan(0.35);
    expect(raised).toBeLessThan(0.65);
    const earned = timeline.switches[0]?.steps.at(-1);
    expect(earned?.value).toBe(trace.length - blasts.length);
  });
});
