import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { library, moduleOf, weaponOf } from '@/testing/library';

import { ArcaneDialog } from './ArcaneDialog';

const dialog = (equipped = [moduleOf('primary-merciless')]) => {
  const onPick = vi.fn<(id: string, rank: number) => void>();
  const onOpenChange = vi.fn();
  render(
    <ArcaneDialog
      weapon={weaponOf('felarx')}
      modules={[...library.modules.values()]}
      equipped={equipped}
      isOpen
      onOpenChange={onOpenChange}
      onPick={onPick}
    />,
  );
  return { onPick, onOpenChange };
};

it('lists the weapon arcanes that aren’t on, and no Warframe arcane', () => {
  dialog();
  const names = screen.getAllByRole('row').map((row) => row.textContent);
  expect(names.some((name) => name.includes('Primary Deadhead'))).toBe(true);
  expect(names.some((name) => name.includes('Primary Merciless'))).toBe(false);
  expect(names.some((name) => name.includes('Arcane Avenger'))).toBe(false);
});

it('picks an arcane at its max rank by keyboard alone, and closes', async () => {
  const { onPick, onOpenChange } = dialog();
  await userEvent.tab();
  await userEvent.tab();
  const focused = document.activeElement?.textContent ?? '';
  await userEvent.keyboard('{Enter}');
  const [id = '', rank] = onPick.mock.calls[0] ?? [];
  expect(focused).toContain(library.modules.get(id)?.name);
  expect(rank).toBe(5);
  expect(onOpenChange).toHaveBeenCalledWith(false);
});
