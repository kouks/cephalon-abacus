import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';

import { formatDamage } from '@/format/numbers';
import { libraryNameOf } from '@/testing/breakdowns';
import { felarx } from '@/testing/fight';

import { TickBreakdown } from './TickBreakdown';

const tick = felarx.fight.ticks[0];

it('gives the tick, its seed and each stack', () => {
  if (tick === undefined) throw new Error('The fight has no tick');
  render(<TickBreakdown title="Bleed pulse" tick={tick} nameOf={libraryNameOf} />);
  const region = screen.getByRole('region', { name: 'Bleed pulse' });
  expect(region.textContent).toContain(formatDamage(tick.damage * tick.share));
  expect(region.textContent).toContain(`Seed ${formatDamage(tick.seed)}`);
  expect(
    within(screen.getByRole('table', { name: 'Stacks' }))
      .getAllByRole('row')
      .slice(1),
  ).toHaveLength(tick.stacks.length);
});
