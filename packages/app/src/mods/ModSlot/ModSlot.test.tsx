import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { moduleOf } from '@/testing/library';

import { ModSlot } from './ModSlot';

const slot = (props: Partial<Parameters<typeof ModSlot>[0]> = {}) => {
  const handlers = { onPress: vi.fn(), onDrop: vi.fn(), onRemove: vi.fn() };
  render(<ModSlot id={0} kind="mod" label="Slot 1" {...handlers} {...props} />);
  return handlers;
};

it('is pressed by keyboard alone, and says what is in it', async () => {
  const { onPress } = slot({ equipped: { mod: moduleOf('serration'), rank: 10 } });
  await userEvent.tab();
  const button = screen.getByRole('button', { name: 'Slot 1: Serration, rank 10' });
  expect(document.activeElement).toBe(button);
  await userEvent.keyboard('{Enter}');
  expect(onPress).toHaveBeenCalledOnce();
});

it('removes its mod by Delete, or by right-click', async () => {
  const { onRemove } = slot({ equipped: { mod: moduleOf('serration'), rank: 10 } });
  await userEvent.tab();
  await userEvent.keyboard('{Delete}');
  expect(onRemove).toHaveBeenCalledOnce();
  await userEvent.pointer({ keys: '[MouseRight]', target: screen.getByRole('button') });
  expect(onRemove).toHaveBeenCalledTimes(2);
});

it('says why its mod is wrong here, as the description of its button', () => {
  slot({ equipped: { mod: moduleOf('serration'), rank: 10 }, problem: "Can't go with Amalgam" });
  const button = screen.getByRole('button', { name: /^Slot 1/ });
  const description = document.getElementById(button.getAttribute('aria-describedby') ?? '');
  expect(description?.textContent).toBe("Can't go with Amalgam");
});

it('is named empty when it is', () => {
  slot();
  expect(screen.getAllByRole('button', { name: 'Add mod, Slot 1, empty' })).toHaveLength(1);
});
