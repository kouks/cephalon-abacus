import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { moduleOf, weaponOf } from '@/testing/library';

import { ModGrid } from './ModGrid';

const serration = { mod: moduleOf('serration'), rank: 10 };

const grid = () => {
  const handlers = { onPress: vi.fn(), onDrop: vi.fn(), onRemove: vi.fn(), onMove: vi.fn() };
  render(
    <ModGrid
      weapon={weaponOf('soma-prime')}
      slots={[
        { polarity: 'madurai', equipped: serration },
        { equipped: { mod: moduleOf('amalgam-serration'), rank: 10 } },
      ]}
      exilus={{}}
      arcane={{}}
      forma={1}
      {...handlers}
    />,
  );
  return handlers;
};

it('tabs through its slots in order, and tells each handler which slot it was', async () => {
  const { onPress } = grid();
  await userEvent.tab();
  await userEvent.tab();
  expect(document.activeElement?.getAttribute('aria-label')).toBe(
    'Slot 2: Amalgam Serration, rank 10',
  );
  await userEvent.keyboard('{Enter}');
  expect(onPress).toHaveBeenCalledWith(1);
});

it('marks the mods that exclude each other, and meters the capacity they use', () => {
  grid();
  expect(screen.getByText("Can't go with Amalgam Serration").textContent).toBeTruthy();
  const meter = screen.getByRole('meter', { name: 'Capacity' });
  expect(meter.getAttribute('aria-valuetext')).toBe('23 of 60');
});

it('lists every problem behind one button', async () => {
  grid();
  await userEvent.click(screen.getByRole('button', { name: '2 problems' }));
  const items = screen.getAllByRole('listitem').map((item) => item.textContent);
  expect(items).toEqual([
    "Slot 1: Can't go with Amalgam Serration",
    "Slot 2: Can't go with Serration",
  ]);
});

it('moves a mod to the next slot by Alt and an arrow', async () => {
  const { onMove } = grid();
  await userEvent.tab();
  await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
  expect(onMove).toHaveBeenCalledWith(0, 1);
  await userEvent.keyboard('{Alt>}{ArrowLeft}{/Alt}');
  expect(onMove).toHaveBeenCalledTimes(1);
});
