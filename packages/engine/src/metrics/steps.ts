import type { Layer } from '@abacus/data/schema/damageTypeRule';

import type { LeftAt } from '@/timeline/record';

/** A value from a time on, until the next step: in expected value, an expected one. */
export type Step = { readonly t: number; readonly value: number };

/** Adds a step where the value changed. Times only grow, as zero-long stretches are skipped. */
export const stepped = (steps: Step[], t: number, value: number) => {
  if (steps.at(-1)?.value !== value) steps.push({ t, value });
};

const layerSteps = (layers: readonly LeftAt[], layer: Layer) => {
  const steps: Step[] = [];
  for (const { at, left } of layers) stepped(steps, at, left[layer]);
  return steps;
};

/** What each layer had left, each time it changed. */
export const layersOf = (layers: readonly LeftAt[]) => ({
  overguard: layerSteps(layers, 'overguard'),
  shield: layerSteps(layers, 'shield'),
  health: layerSteps(layers, 'health'),
});
