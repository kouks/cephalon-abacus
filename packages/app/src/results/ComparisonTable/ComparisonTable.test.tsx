import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';

import type { Metric } from '../results';
import { ComparisonTable } from './ComparisonTable';

const metrics = (burst: number, ttk: number): readonly Metric[] => [
  { label: 'Burst DPS', value: burst, unit: 'damage' },
  { label: 'Time to kill', value: ttk, unit: 'seconds' },
];

it('gives every build but the baseline its change against it', () => {
  render(
    <ComparisonTable
      baseline="a"
      builds={[
        { id: 'a', label: 'A · Felarx', short: 'A', metrics: metrics(1000, 10) },
        { id: 'b', label: 'B · Laetum', short: 'B', metrics: metrics(1180, 8) },
      ]}
    />,
  );
  const burst = screen.getByRole('row', { name: /Burst DPS/ });
  expect(
    within(burst)
      .getAllByRole('cell')
      .map(({ textContent }) => textContent),
  ).toEqual(['1,000', '1,180+18% vs A']);
  const ttk = screen.getByRole('row', { name: /Time to kill/ });
  expect(within(ttk).getByText('-20% vs A').className).toMatch(/better/);
});
