import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Archive, type ArchiveProps } from './Archive';

const BUILDS = [
  { id: 'a', name: 'Felarx' },
  { id: 'b', name: 'Laetum · Heat' },
];

const props = (builds = BUILDS, comparisons = [{ id: 'c3', name: 'Heat' }]): ArchiveProps => ({
  builds,
  comparisons,
  onOpen: vi.fn(),
  onRestore: vi.fn(),
  onDelete: vi.fn(),
  restoreFocus: ({ defaultTarget }) => defaultTarget,
});

const open = async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Archive' }));
  return screen.getByRole('dialog', { name: 'Archive' });
};

it('lists the builds, then the comparisons, each under its heading (ABA-501)', async () => {
  render(<Archive {...props()} />);
  const archive = await open();
  expect(
    within(archive)
      .getAllByRole('heading')
      .map((each) => each.textContent),
  ).toEqual(['Builds', 'Comparisons']);
  expect(
    within(archive)
      .getAllByRole('listitem')
      .map((each) => each.textContent),
  ).toEqual(['Felarx', 'Laetum · Heat', 'Heat']);
});

it('has no heading for a kind with nothing archived', async () => {
  render(<Archive {...props(BUILDS, [])} />);
  const archive = await open();
  expect(
    within(archive)
      .getAllByRole('heading')
      .map((each) => each.textContent),
  ).toEqual(['Builds']);
});

it('opens one by its name and closes, restores one and stays open', async () => {
  const handlers = props();
  render(<Archive {...handlers} />);
  await userEvent.click(within(await open()).getByRole('button', { name: 'Restore Heat' }));
  expect(handlers.onRestore).toHaveBeenCalledWith('c3');
  expect(screen.getByRole('dialog', { name: 'Archive' })).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Delete Felarx' }));
  expect(handlers.onDelete).toHaveBeenCalledWith('a');
  await userEvent.click(screen.getByRole('button', { name: 'Felarx' }));
  expect(handlers.onOpen).toHaveBeenCalledWith('a');
  expect(screen.queryByRole('dialog', { name: 'Archive' })).toBeNull();
});

it('focuses the name in the place of one restored, or the last (ABA-501)', async () => {
  const { rerender } = render(<Archive {...props()} />);
  await open();
  await userEvent.click(screen.getByRole('button', { name: 'Restore Felarx' }));
  rerender(<Archive {...props(BUILDS.slice(1))} />);
  await waitFor(() => {
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Laetum · Heat' }));
  });
  await userEvent.click(screen.getByRole('button', { name: 'Restore Heat' }));
  rerender(<Archive {...props(BUILDS.slice(1), [])} />);
  await waitFor(() => {
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Laetum · Heat' }));
  });
});
