import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { ComparisonDialog, type ComparisonDialogProps } from './ComparisonDialog';

const BUILDS = [
  'A · Felarx',
  'B · Felarx · Heat',
  'C · Laetum',
  'D · Soma',
  'E · Braton',
  'F · Kuva Bramma',
  'G · Torid',
].map((label, index) => ({ id: String(index + 1), label }));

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
  expect(onConfirm).toHaveBeenCalledWith(['1', '3']);
});

it('compares six builds at most', async () => {
  const { onConfirm } = renderDialog({ ticked: ['1', '2', '3', '4', '5', '6', '7'] });
  await userEvent.click(confirm());
  expect(onConfirm).not.toHaveBeenCalled();
  expect(screen.getByText('Six builds at most')).toBeTruthy();
  await userEvent.click(screen.getByRole('checkbox', { name: 'G · Torid' }));
  await userEvent.click(confirm());
  expect(onConfirm).toHaveBeenCalledWith(['1', '2', '3', '4', '5', '6']);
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
