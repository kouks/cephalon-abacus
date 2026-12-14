import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { felarxMedianRun } from '@/testing/runs';

import { shotsOf } from './shots';

describe('a run’s shots', () => {
  it('keeps a delayed explosion’s hits with the shot that set it off (ABA-412)', () => {
    const { trace } = felarxMedianRun;
    const shots = shotsOf(trace);
    const [first, , third, fourth] = shots;
    const hit = must(first?.hits[0], 'No first shot');
    const after = must(third?.hits.at(-1), 'No third shot');
    const t = (after.t + must(fourth, 'No fourth shot').t) / 2;
    const blast = { ...hit, t, firedAt: hit.t, pellet: 99 };
    const at = trace.indexOf(after) + 1;
    const delayed = shotsOf([...trace.slice(0, at), blast, ...trace.slice(at)]);
    expect(delayed).toHaveLength(shots.length);
    expect(delayed[0]?.hits.at(-1)).toBe(blast);
    expect(delayed[2]?.hits).toEqual(third?.hits);
  });

  it('keeps it with its shot in a window that starts after another’s shot fired', () => {
    const [first, second] = shotsOf(felarxMedianRun.trace);
    const hit = must(first?.hits[0], 'No first shot');
    const own = must(second?.hits[0], 'No second shot');
    const blastOf = ({ t }: typeof hit) => ({ ...hit, t: t + 1, firedAt: t, pellet: 99 });
    const window = shotsOf([own, blastOf(hit), blastOf(own)]);
    expect(window.map(({ t }) => t)).toEqual([own.t, hit.t]);
    expect(window[0]?.hits).toHaveLength(2);
  });
});
