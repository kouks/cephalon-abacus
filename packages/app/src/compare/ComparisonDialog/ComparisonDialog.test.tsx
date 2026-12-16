import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { ComparisonDialog, type ComparisonDialogProps } from './ComparisonDialog';

const BUILDS = [
  ['A', 'Felarx'],
  ['B', 'Felarx · Heat'],
  ['C', 'Laetum'],
  ['D', 'Soma'],
  ['E', 'Braton'],
  ['F', 'Kuva Bramma'],
  ['G', 'Torid'],
].map(([letter = '', name = ''], index) => ({
  id: String(index + 1),
  label: `${letter} · ${name}`,
  name,
}));

const renderDialog = (overrides: Partial<ComparisonDialogProps> = {}) => {
  const onConfirm = vi.fn();
  const props: ComparisonDialogProps = {
    title: 'Add comparison',
    confirmLabel: 'Compare',
    builds: BUILDS,
    ticked: [],
    isOpen: true,
    onOpenChange: vi.fn(),
    onConfirm,
    ...overrides,
  };
  const { rerender } = render(<ComparisonDialog {...props} />);
  return { onConfirm, props, rerender };
};

const confirm = () => screen.getByRole('button', { name: 'Compare' });

it('compares two builds or more, in tab order, as they were ticked', async () => {
  const { onConfirm } = renderDialog();
  expect(screen.getByRole('dialog', { name: 'Add comparison' })).toBeTruthy();
  await userEvent.click(screen.getByRole('checkbox', { name: 'C · Laetum' }));
  await userEvent.click(confirm());
  expect(onConfirm).not.toHaveBeenCalled();
  expect(screen.getByText('Pick two builds or more')).toBeTruthy();
  await userEvent.click(screen.getByRole('checkbox', { name: 'A · Felarx' }));
  await userEvent.click(confirm());
  expect(onConfirm).toHaveBeenCalledWith(['1', '3'], '');
});

it('compares six builds at most: with six ticked, the rest wait', async () => {
  const { onConfirm } = renderDialog({ ticked: ['1', '2', '3', '4', '5', '6'] });
  const torid = screen.getByRole('checkbox', { name: 'G · Torid' });
  expect(torid).toHaveProperty('disabled', true);
  expect(screen.getAllByText('Six builds at most')).toHaveLength(2);
  await userEvent.click(screen.getByRole('checkbox', { name: 'A · Felarx' }));
  expect(torid).toHaveProperty('disabled', false);
  expect(screen.queryByText('Six builds at most')).toBeNull();
  await userEvent.click(torid);
  await userEvent.click(confirm());
  expect(onConfirm).toHaveBeenCalledWith(['2', '3', '4', '5', '6', '7'], '');
});

it('opens again on the builds ticked, whatever was ticked before it closed', async () => {
  const { props, rerender } = renderDialog({ ticked: ['1', '2'], confirmLabel: 'Save' });
  await userEvent.click(screen.getByRole('checkbox', { name: 'C · Laetum' }));
  rerender(<ComparisonDialog {...props} isOpen={false} />);
  rerender(<ComparisonDialog {...props} />);
  const ticked = screen.getAllByRole<HTMLInputElement>('checkbox').filter((box) => box.checked);
  expect(ticked.map((box) => box.closest('label')?.textContent)).toEqual([
    'A · Felarx',
    'B · Felarx · Heat',
  ]);
});

it('names a new comparison after its builds until a name is typed (ABA-488)', async () => {
  const { onConfirm } = renderDialog({ place: 1 });
  const name = screen.getByRole('textbox', { name: 'Name' });
  expect(name).toHaveProperty('value', '');
  expect(screen.getByText('B · Compare')).toBeTruthy();
  await userEvent.click(screen.getByRole('checkbox', { name: 'C · Laetum' }));
  await userEvent.click(screen.getByRole('checkbox', { name: 'B · Felarx · Heat' }));
  expect(name).toHaveProperty('value', 'Felarx · Heat vs Laetum');
  expect(screen.getByText('B · Compare · Felarx · Heat vs Laetum')).toBeTruthy();
  await userEvent.clear(name);
  await userEvent.click(screen.getByRole('checkbox', { name: 'A · Felarx' }));
  expect(name).toHaveProperty('value', '');
  await userEvent.type(name, 'Heat');
  await userEvent.click(confirm());
  expect(onConfirm).toHaveBeenCalledWith(['1', '2', '3'], 'Heat');
});

it('takes no name for a comparison changed, which Rename names', () => {
  renderDialog({ ticked: ['1', '2'] });
  expect(screen.queryByRole('textbox', { name: 'Name' })).toBeNull();
});
