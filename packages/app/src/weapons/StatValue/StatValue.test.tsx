import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import type { StatRow } from '../weaponText';
import { StatValue } from './StatValue';

const DAMAGE: StatRow = {
  label: 'Damage',
  base: '12',
  value: '89',
  isChanged: true,
  sums: [
    {
      rows: [
        { name: 'Base', amount: '12' },
        { name: 'Serration', amount: '+165%' },
      ],
      sum: '12 × (1 + 165%)',
      result: '31.8',
    },
    {
      rows: [{ name: 'Cryo Rounds', note: 'Cold', amount: '+90%' }],
      sum: '31.8 × (1 + 180%)',
      result: '89',
    },
  ],
};

const NAME = 'Damage: 12 → 89, where it comes from';

it('opens its sums on keyboard focus, and Escape closes them', async () => {
  render(<StatValue row={DAMAGE} />);
  await userEvent.tab();
  const sums = screen.getByRole('tooltip');
  expect(sums.textContent).toContain('12 × (1 + 165%)31.8');
  expect(sums.textContent).toContain('Cryo RoundsCold+90%');
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('tooltip')).toBeNull();
});

it('opens its sums on hover', async () => {
  render(<StatValue row={DAMAGE} />);
  // A mouse moves over the page before it reaches the button, which tells React Aria it's a mouse.
  await userEvent.hover(document.body);
  await userEvent.hover(screen.getByRole('button', { name: NAME }));
  expect((await screen.findByRole('tooltip')).textContent).toContain('31.8 × (1 + 180%)89');
});

it('opens its sums on a press, as a phone has no hover', async () => {
  render(<StatValue row={DAMAGE} />);
  const user = userEvent.setup();
  await user.pointer({ keys: '[TouchA]', target: screen.getByRole('button', { name: NAME }) });
  expect(screen.getByRole('tooltip').textContent).toContain('Serration+165%');
});

it('reads its value alone where the build leaves it, and base → modded where it has no sums', () => {
  const { rerender } = render(
    <StatValue row={{ label: 'Reload', base: '2 s', value: '2 s', isChanged: false }} />,
  );
  expect(screen.queryByRole('button')).toBeNull();
  expect(document.body.textContent).toBe('2 s');
  rerender(<StatValue row={{ label: 'Damage', base: '12', value: '89', isChanged: true }} />);
  expect(screen.queryByRole('button')).toBeNull();
  expect(document.body.textContent).toBe('12 → , modded 89');
});
