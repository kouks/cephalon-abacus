import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { must } from '@abacus/data/assert';

import { NavTab, type NavTabProps } from './NavTab';

const tabOf = (
  { id, label, kind }: Pick<NavTabProps, 'id' | 'label' | 'kind'>,
  onMove = vi.fn(),
) => (
  <NavTab
    id={id}
    kind={kind}
    label={label}
    tab={{ isCurrent: false, onPress: vi.fn() }}
    actions={{
      trigger: { icon: 'chevronDown', label: `Actions for ${label}`, variant: 'ghost' },
      items: [],
      onAction: vi.fn(),
    }}
    handleContextMenu={vi.fn()}
    onMove={onMove}
  />
);

/** What a drag of a tab carries, as far as React Aria's useDrop reads it. */
const carrying = (data: Readonly<Record<string, string>>) => ({
  types: Object.keys(data),
  items: Object.keys(data).map((type) => ({ kind: 'string', type })),
  getData: (type: string) => data[type] ?? '',
  dropEffect: 'move',
  effectAllowed: 'all',
});

const itemOf = (name: string) =>
  must(screen.getByRole('button', { name }).closest('li'), 'no list item');

/** A drag of `data` over the tab named `name`, then dropped there. */
const drop = async (name: string, data: Readonly<Record<string, string>>) => {
  const dataTransfer = carrying(data);
  const target = itemOf(name);
  fireEvent.dragEnter(target, { dataTransfer });
  fireEvent.dragOver(target, { dataTransfer });
  const isLit = target.hasAttribute('data-drop-target');
  fireEvent.drop(target, { dataTransfer });
  // React Aria hands the drop on a moment later, and the dragged id comes as a promise.
  await new Promise((settle) => setTimeout(settle, 10));
  return isLit;
};

it('takes the place of the build dropped on it, lit while one is over it (ABA-489)', async () => {
  const onMove = vi.fn();
  render(<ul>{tabOf({ id: '3', label: 'C · Soma', kind: 'build' }, onMove)}</ul>);
  const isLit = await drop('C · Soma', { 'application/x-abacus-build-tab': '5' });
  expect(isLit).toBe(true);
  expect(onMove).toHaveBeenCalledWith('5', '3');
});

it('takes no comparison dropped on a build, nor anything else', async () => {
  const onMove = vi.fn();
  render(<ul>{tabOf({ id: '3', label: 'C · Soma', kind: 'build' }, onMove)}</ul>);
  expect(await drop('C · Soma', { 'application/x-abacus-comparison-tab': 'c5' })).toBe(false);
  expect(await drop('C · Soma', { 'text/plain': 'Soma' })).toBe(false);
  expect(onMove).not.toHaveBeenCalled();
});

it('carries its id and kind when dragged, fading while it is', () => {
  render(<ul>{tabOf({ id: 'c4', label: 'A · Compare', kind: 'comparison' })}</ul>);
  const added: [string, string][] = [];
  const dataTransfer = {
    items: { add: (data: string, type: string) => added.push([type, data]) },
    clearData: () => undefined,
    dropEffect: 'move',
    effectAllowed: 'all',
  };
  const item = itemOf('A · Compare');
  fireEvent.dragStart(item, { dataTransfer });
  expect(added).toContainEqual(['application/x-abacus-comparison-tab', 'c4']);
  expect(item.hasAttribute('data-dragging')).toBe(true);
  fireEvent.dragEnd(item, { dataTransfer });
  expect(item.hasAttribute('data-dragging')).toBe(false);
});
