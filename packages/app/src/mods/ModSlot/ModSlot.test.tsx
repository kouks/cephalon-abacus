import { must } from '@abacus/data/assert';
import { fireEvent, render, screen } from '@testing-library/react';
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

/** What a drag carries, as far as React Aria's useDrag reads and writes it. */
const dataTransfer = {
  items: { add: () => undefined },
  clearData: () => undefined,
  dropEffect: 'move',
  effectAllowed: 'all',
};

it('folds its card and fades while dragged, and not after a drag that emptied it', () => {
  const props = { id: 0, kind: 'mod', label: 'Slot 1', onPress: vi.fn(), onDrop: vi.fn() } as const;
  const equipped = { mod: moduleOf('serration'), rank: 10 };
  const { rerender } = render(<ModSlot {...props} equipped={equipped} onRemove={vi.fn()} />);
  const zone = () =>
    must(screen.getByRole('button', { name: /Slot 1/ }).closest('[draggable]'), 'no drag zone');
  fireEvent.dragStart(zone(), { dataTransfer });
  expect(zone().hasAttribute('data-dragging')).toBe(true);
  expect(zone().querySelector('[data-dragged]')).not.toBeNull();
  // Dropped on another slot, which took its mod before the drag ended.
  rerender(<ModSlot {...props} onRemove={vi.fn()} />);
  fireEvent.dragEnd(zone(), { dataTransfer });
  rerender(<ModSlot {...props} equipped={equipped} onRemove={vi.fn()} />);
  expect(zone().hasAttribute('data-dragging')).toBe(false);
  expect(zone().querySelector('[data-dragged]')).toBeNull();
});

it('keeps its polarizer on the slot, out of the card that opens and leans', () => {
  const equipped = { mod: moduleOf('serration'), rank: 10 };
  slot({ equipped, polarity: 'madurai', onPolarize: vi.fn() });
  const zone = must(
    screen.getByRole('button', { name: /^Slot 1:/ }).closest('[draggable]'),
    'zone',
  );
  fireEvent.dragStart(zone, { dataTransfer });
  const card = must(zone.querySelector('[data-dragged]'), 'no card');
  const polarizer = screen.getByRole('button', { name: /^Polarize Slot 1/ });
  expect(zone.contains(polarizer)).toBe(true);
  expect(card.contains(polarizer)).toBe(false);
});
