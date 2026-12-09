import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { formatDamage } from '@/format/numbers';
import { libraryNameOf, shotWith } from '@/testing/breakdowns';
import { felarx } from '@/testing/fight';

import { ShotBreakdown } from './ShotBreakdown';

const shot = shotWith(felarx.fight, ({ dots }) => dots.length > 0);
const pellets = shot.pellets ?? [];

it('totals what its pellets’ types dealt, and has a table for each part with numbers', () => {
  render(<ShotBreakdown title={shot.title} pellets={pellets} nameOf={libraryNameOf} />);
  const total = pellets.reduce(
    (sum, { perType }) => sum + [...perType.values()].reduce((a, b) => a + b, 0),
    0,
  );
  expect(screen.getByRole('region', { name: shot.title }).textContent).toContain(
    formatDamage(total),
  );
  for (const caption of ['Pellets', 'Damage types', 'Factors of its first pellet', 'DoTs']) {
    expect(screen.getByRole('table', { name: caption })).toBeTruthy();
  }
  expect(screen.queryByRole('table', { name: 'Extra hits' })).toBeNull();
});

it('lists the buffs as it fired, and the warnings', () => {
  render(
    <ShotBreakdown
      title="Shot 1"
      pellets={pellets}
      nameOf={libraryNameOf}
      warnings={['Incarnon charge is left out.']}
    />,
  );
  expect(screen.getByRole('list', { name: 'Buffs as it fired' }).textContent).toContain(
    'Galvanized Hell',
  );
  expect(screen.getByRole('list', { name: 'Warnings' }).textContent).toBe(
    'Incarnon charge is left out.',
  );
});
