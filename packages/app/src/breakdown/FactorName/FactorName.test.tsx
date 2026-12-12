import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { FactorName } from './FactorName';

const FROM = ['Primed Chilling Grasp +165%', 'Atomic Fallout +60%'];

it('lists what made the factor, one a line, on keyboard focus', async () => {
  render(<FactorName name="Elemental damage" from={FROM} />);
  await userEvent.tab();
  const tooltip = screen.getByRole('tooltip');
  const lines = within(tooltip).getAllByRole('listitem');
  expect(lines.map((line) => line.textContent)).toEqual(FROM);
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('tooltip')).toBeNull();
});

it('opens on a tap, as a phone has no hover', async () => {
  render(<FactorName name="Elemental damage" from={FROM} />);
  const user = userEvent.setup();
  await user.pointer({
    keys: '[TouchA]',
    target: screen.getByRole('button', { name: 'Elemental damage' }),
  });
  expect(screen.getByRole('tooltip').textContent).toContain('Atomic Fallout +60%');
});

it('is plain text where nothing made it', () => {
  render(<FactorName name="Base damage" from={[]} />);
  expect(screen.getByText('Base damage')).toBeDefined();
  expect(screen.queryByRole('button')).toBeNull();
});
