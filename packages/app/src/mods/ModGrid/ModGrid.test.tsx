import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { moduleOf, weaponOf } from '@/testing/library';

import { ModGrid } from './ModGrid';

const serration = { mod: moduleOf('serration'), rank: 10 };

const grid = () => {
  const handlers = {
    onPress: vi.fn(),
    onDrop: vi.fn(),
    onRemove: vi.fn(),
    onMove: vi.fn(),
    onRank: vi.fn(),
  };
  render(
    <ModGrid
      weapon={weaponOf('soma-prime')}
      slots={[
        { polarity: 'madurai', equipped: serration },
        { equipped: { mod: moduleOf('amalgam-serration'), rank: 10 } },
      ]}
      exilus={{}}
      arcane={{}}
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

it('marks the mods that exclude each other', () => {
  grid();
  expect(screen.getByText("Can't go with Amalgam Serration").textContent).toBeTruthy();
});

it('moves a mod to the next slot by Alt and an arrow', async () => {
  const { onMove } = grid();
  await userEvent.tab();
  await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
  expect(onMove).toHaveBeenCalledWith(0, 1);
  await userEvent.keyboard('{Alt>}{ArrowLeft}{/Alt}');
  expect(onMove).toHaveBeenCalledTimes(1);
});

it("changes a slot's rank by its card's − and +, and by those keys", async () => {
  const { onRank } = grid();
  await userEvent.click(screen.getByRole('button', { name: "Lower Serration's rank" }));
  expect(onRank).toHaveBeenLastCalledWith(0, 9);
  await userEvent.click(
    screen.getByRole('button', { name: "Raise Serration's rank: at max rank" }),
  );
  expect(onRank).toHaveBeenCalledTimes(1);
  onRank.mockClear();
  screen.getByRole('button', { name: 'Slot 1: Serration, rank 10' }).focus();
  await userEvent.keyboard('-');
  expect(onRank).toHaveBeenLastCalledWith(0, 9);
  onRank.mockClear();
  await userEvent.keyboard('+');
  expect(onRank).not.toHaveBeenCalled();
});
