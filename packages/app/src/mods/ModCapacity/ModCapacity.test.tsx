import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { moduleOf, weaponOf } from '@/testing/library';

import { ModCapacity } from './ModCapacity';

const capacity = () =>
  render(
    <ModCapacity
      weapon={weaponOf('soma-prime')}
      slots={[
        { polarity: 'madurai', equipped: { mod: moduleOf('serration'), rank: 10 } },
        { equipped: { mod: moduleOf('amalgam-serration'), rank: 10 } },
      ]}
      exilus={{}}
      arcane={{}}
      forma={1}
    />,
  );

it('meters the capacity the mods use', () => {
  capacity();
  const meter = screen.getByRole('meter', { name: 'Capacity' });
  expect(meter.getAttribute('aria-valuetext')).toBe('23 of 60');
});

it('lists every problem behind one button', async () => {
  capacity();
  await userEvent.click(screen.getByRole('button', { name: '2 problems' }));
  const items = screen.getAllByRole('listitem').map((item) => item.textContent);
  expect(items).toEqual([
    "Slot 1: Can't go with Amalgam Serration",
    "Slot 2: Can't go with Serration",
  ]);
});
