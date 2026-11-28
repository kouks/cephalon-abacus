import { expect, it } from 'vitest';

import type { Observed } from '@abacus/data/schema/goldenFixture';

import { describeMismatch, isMatch } from './comparison';
import { runOn } from './made';
import { comparePulses } from './pulses';

/** Three of the test rifle's Electricity stacks: (3 × 100 + 1) × 0.5 = 150.5 a pulse. */
const THREE = [{ status: 'tesla-chain', tier: 0, count: 3 }];

const compared = (observed: Observed, layers: Parameters<typeof runOn>[0]) =>
  comparePulses(observed, runOn(layers), { hits: 0.5 });

it('a pulse shows its stacks’ seeds and one +1 on the layer it meets', () => {
  const observed = { pulses: [{ status: 'tesla-chain', shown: 151 }] };
  expect(compared(observed, { dots: THREE }).map(isMatch)).toEqual([true]);
});

it('a pulse that breaks shields after a hit shows the rest at 5% on health, then all of it', () => {
  const before = { hits: { white: 1 } };
  const observed = {
    pulsesLayered: [
      { before, status: 'tesla-chain', shown: { shield: 148, health: 3 } },
      { before: { ...before, pulses: 1 }, status: 'tesla-chain', shown: { health: 151 } },
    ],
  };
  expect(compared(observed, { shield: 200, dots: THREE }).map(isMatch)).toEqual([true, true, true]);
});

it('a mismatch lists the pulse’s factors and what each layer showed and lost', () => {
  const observed = { pulses: [{ status: 'tesla-chain', shown: 171 }] };
  const [line] = compared(observed, { dots: THREE }).map(describeMismatch);
  expect(line?.split('\n').slice(0, 3)).toEqual([
    'tesla-chain pulse: reported 171, computed 150.5',
    'seed: 301',
    'coefficient: 0.5',
  ]);
  expect(line).toContain('health: shows 151, loses 150.5');
});

it('a case with no such stacks has no pulse, and says so', () => {
  const [entry] = compared({ pulses: [{ status: 'tesla-chain', shown: 151 }] }, {});
  expect(entry?.computed).toBeUndefined();
  expect(entry?.explain?.()).toBe('The enemy has no tesla-chain stacks that pulse');
});
