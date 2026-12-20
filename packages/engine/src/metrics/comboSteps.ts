import type { Combo } from '@/build/combo';
import type { ComboState } from '@/timeline/comboCount';
import { countAt, REGROWTH } from '@/timeline/comboCount';
import type { Recorded } from '@/timeline/record';

type Point = { readonly t: number; readonly value: number };

/** What a counter that a companion adds to goes through, a hit at a time. */
const fedOf = (state: ComboState, rules: Combo, to: number) => {
  const every = 1 / (rules.perSecond ?? 0);
  const hits = Math.max(0, Math.ceil((to - state.since) / every) - 1);
  return Array.from({ length: hits }, (_, index): Point => {
    const t = state.since + (index + 1) * every;
    return { t, value: countAt(state, { at: t }, rules) };
  });
};

/**
 * What a counter goes through from when a shot set it until `to`, with no hit (the wiki's Melee
 * Combo): above the initial combo, it falls back to it when its timer runs out; below it, it grows
 * back a hit at a time, 40 a second. A companion's hits raise it a hit at a time (Tandem Bond).
 */
const changesOf = (state: ComboState, rules: Combo, to: number) => {
  const { count, since, until } = state;
  const { initial, perSecond = 0 } = rules;
  if (perSecond > 0) return fedOf(state, rules, to);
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
export const comboSteps = ({ rules, states }: NonNullable<Recorded['combo']>, lasted: number) => {
  const steps: Point[] = [];
  const step = ({ t, value }: Point) => {
    if (steps.at(-1)?.value !== value) steps.push({ t, value });
  };
  states.forEach(({ at, state }, index) => {
    const to = Math.min(states[index + 1]?.at ?? lasted, lasted);
    if (to <= at) return;
    [{ t: at, value: state.count }, ...changesOf(state, rules, to)].forEach(step);
  });
  return steps;
};
