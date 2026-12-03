import { must } from '@abacus/data/assert';
import { LAYERS } from '@abacus/data/schema/damageTypeRule';
import type { Observed, Tolerance } from '@abacus/data/schema/goldenFixture';
import type { Pulse, PulseLayered } from '@abacus/data/schema/goldenObserved';
import type { LayersLeft, PulseResult, Result } from '@abacus/engine';

import type { Comparison } from './comparison';
import type { Run } from './replay';
import { hitOf, inOrder, replay, resultAt } from './replay';

const round = (value: number) => Number(value.toPrecision(8));

/** A pulse's factors, and what each layer shows and loses. */
const explainPulse = ({ factors, applied }: PulseResult): string =>
  [
    ...factors.map(
      ({ name, type, value }) => `${name}${type === undefined ? '' : ` ${type}`}: ${round(value)}`,
    ),
    ...applied.dealt.map(
      ({ layer, shown, applied: lost }) => `${layer}: shows ${shown}, loses ${round(lost)}`,
    ),
  ].join('\n');

const pulseIn = (result: Result, status: string) =>
  hitOf(result).pulses.find((pulse) => pulse.status === status);

/** A pulse's number on the layer it meets (BIBLE §8, T-51). */
const comparePulse = ({ status, shown }: Pulse, run: Run, within: number): Comparison => {
  const pulse = pulseIn(run.result, status);
  return {
    what: `${status} pulse`,
    observed: shown,
    computed: pulse?.damage,
    tolerance: within,
    explain: () =>
      pulse === undefined ? `The enemy has no ${status} stacks that pulse` : explainPulse(pulse),
  };
};

const pulseAt = (run: Run, left: LayersLeft | undefined, status: string) =>
  must(pulseIn(resultAt(run, left), status), `The enemy has no ${status} stacks that pulse`);

/** What a pulse shows on each layer, after the hits and then the pulses before it (BIBLE §15, T-52). */
const compareLayered = ({ before = {}, status, shown }: PulseLayered, run: Run, within: number) => {
  const afterHits = replay(run, undefined, inOrder(before.hits ?? {}));
  const left = Array.from({ length: before.pulses ?? 0 }).reduce<LayersLeft | undefined>(
    (sofar) => pulseAt(run, sofar, status).applied.left,
    afterHits,
  );
  const pulse = pulseAt(run, left, status);
  return LAYERS.flatMap((layer): readonly Comparison[] => {
    const observed = shown[layer];
    if (observed === undefined) return [];
    const computed = pulse.applied.dealt.find((entry) => entry.layer === layer)?.shown;
    const what = `${status} pulse, shown on ${layer}`;
    return [{ what, observed, computed, tolerance: within, explain: () => explainPulse(pulse) }];
  });
};

/** The pulses of the DoT stacks a case puts on the enemy, against the engine's. */
export const comparePulses = (
  { pulses = [], pulsesLayered = [] }: Observed,
  run: Run,
  { hits = 0 }: Tolerance,
): readonly Comparison[] => [
  ...pulses.map((entry) => comparePulse(entry, run, hits)),
  ...pulsesLayered.flatMap((entry) => compareLayered(entry, run, hits)),
];
