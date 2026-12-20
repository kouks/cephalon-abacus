import type { ComboState } from '@/timeline/comboCount';
import { REGROWTH } from '@/timeline/comboCount';
import type { Recorded } from '@/timeline/record';

type Point = { readonly t: number; readonly value: number };

/**
 * What a counter goes through from when a shot set it until `to`, with no hit (the wiki's Melee
 * Combo): above the initial combo, it falls back to it when its timer runs out; below it, it grows
 * back a hit at a time, 40 a second.
 */
const changesOf = ({ count, since, until }: ComboState, initial: number, to: number) => {
  if (count > initial) return until < to ? [{ t: until, value: initial }] : [];
  const changes: Point[] = [];
  for (let grown = 1; count + grown - 1 < initial; grown++) {
    const t = since + grown / REGROWTH;
    if (t >= to) break;
    changes.push({ t, value: Math.min(initial, count + grown) });
  }
  return changes;
};

/**
 * A melee weapon's counter over a fight, in hits, with a step each time it changes (BIBLE §12,
 * ABA-375): a hit, a heavy attack's spend, its timer running out and its climb back to the initial
 * combo. A shot sets it at the time it fires, so each state starts there.
 */
export const comboSteps = ({ initial, states }: NonNullable<Recorded['combo']>, lasted: number) => {
  const steps: Point[] = [];
  const step = ({ t, value }: Point) => {
    if (steps.at(-1)?.value !== value) steps.push({ t, value });
  };
  states.forEach(({ at, state }, index) => {
    const to = Math.min(states[index + 1]?.at ?? lasted, lasted);
    if (to <= at) return;
    [{ t: at, value: state.count }, ...changesOf(state, initial, to)].forEach(step);
  });
  return steps;
};
