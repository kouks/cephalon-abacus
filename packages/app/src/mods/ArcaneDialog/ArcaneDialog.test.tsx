import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { library, moduleOf, weaponOf } from '@/testing/library';

import { ArcaneDialog } from './ArcaneDialog';

const merciless = { mod: moduleOf('primary-merciless'), rank: 3 };

const dialog = (isFilled = true) => {
  const inSlot = isFilled ? merciless : undefined;
  const onPick = vi.fn<(id: string, rank: number) => void>();
  const onOpenChange = vi.fn();
  const onRemove = vi.fn();
  render(
    <ArcaneDialog
      weapon={weaponOf('felarx')}
      modules={[...library.modules.values()]}
      equipped={inSlot === undefined ? [] : [inSlot.mod]}
      inSlot={inSlot}
      isOpen
      onOpenChange={onOpenChange}
      onPick={onPick}
      onRemove={onRemove}
    />,
  );
  return { onPick, onOpenChange, onRemove };
};

const listed = (name: RegExp) => screen.queryByRole('row', { name });

it('lists the weapon arcanes that aren’t on, and no Warframe arcane', () => {
  dialog();
  expect(listed(/^Primary Deadhead/)).not.toBeNull();
  expect(listed(/^Primary Merciless/)).toBeNull();
  expect(listed(/^Arcane Avenger/)).toBeNull();
});

it('is ready to search as it opens, and Enter picks the first arcane found, at its max rank', async () => {
  const { onPick, onOpenChange } = dialog();
  expect(document.activeElement).toBe(screen.getByRole('searchbox', { name: 'Search arcanes' }));
  await userEvent.keyboard('{Enter}');
  expect(onPick).not.toHaveBeenCalled();
  await userEvent.keyboard('fractal{Enter}');
  expect(onPick.mock.calls).toEqual([['fractalized-reset', 5]]);
  expect(onOpenChange).toHaveBeenCalledWith(false);
});

it('picks an arcane from the list by keyboard alone', async () => {
  const { onPick } = dialog(false);
  await userEvent.tab();
  await userEvent.tab();
  const focused = document.activeElement?.textContent ?? '';
  await userEvent.keyboard('{Enter}');
  const [id = '', rank] = onPick.mock.calls[0] ?? [];
  expect(focused).toContain(library.modules.get(id)?.name);
  expect(rank).toBe(5);
});

it('picks the arcane clicked', async () => {
  const { onPick } = dialog();
  await userEvent.click(screen.getByRole('row', { name: /^Primary Deadhead/ }));
  expect(onPick.mock.calls).toEqual([['primary-deadhead', 5]]);
});

it('shows the one in the slot at its rank until a search, and Remove takes it off', async () => {
  const { onRemove, onOpenChange } = dialog();
  const slot = screen.getByRole('region', { name: 'In the slot' });
  // Rank 3 of 5: four sixths of +30% a stack, and of +360% in all.
  expect(within(slot).getByText(/^\+20% Damage/)).toBeTruthy();
  expect(within(slot).getByRole('img', { name: '+240% damage' })).toBeTruthy();
  await userEvent.keyboard('dead');
  expect(screen.queryByRole('region', { name: 'In the slot' })).toBeNull();
  await userEvent.clear(screen.getByRole('searchbox'));
  await userEvent.click(screen.getByRole('button', { name: 'Remove' }));
  expect(onRemove).toHaveBeenCalledOnce();
  expect(onOpenChange).toHaveBeenCalledWith(false);
});

it('has no such section for an empty slot, and names a search that found nothing', async () => {
  dialog(false);
  expect(screen.queryByRole('region', { name: 'In the slot' })).toBeNull();
  await userEvent.keyboard('zzz');
  expect(screen.getByText('No arcane’s name or text has "zzz".')).toBeTruthy();
});
