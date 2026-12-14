import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { BuildsMenu } from './BuildsMenu';

const builds = Array.from({ length: 8 }, (_, i) => ({
  id: String(i + 1),
  name: `Build ${String(i + 1)}`,
}));

const open = async (compared: readonly string[]) => {
  const onToggle = vi.fn();
  render(<BuildsMenu builds={builds} compared={compared} onToggle={onToggle} />);
  await userEvent.click(screen.getByRole('button', { name: 'Builds' }));
  return onToggle;
};

const item = (name: string) => screen.getByRole('menuitemcheckbox', { name });

it('lists every build by its tab label, ticked while compared, and toggles one', async () => {
  const onToggle = await open(['1', '2', '3']);
  expect(item('A · Build 1').getAttribute('aria-checked')).toBe('true');
  expect(item('D · Build 4').getAttribute('aria-checked')).toBe('false');
  await userEvent.click(item('D · Build 4'));
  await userEvent.click(item('B · Build 2'));
  expect(onToggle.mock.calls).toEqual([
    ['4', true],
    ['2', false],
  ]);
  expect(screen.getByRole('menu')).toBeTruthy();
  expect(screen.queryByText('Six builds at most')).toBeNull();
});

it('takes no more past six, and says so at its foot', async () => {
  const onToggle = await open(['1', '2', '3', '4', '5', '6']);
  expect(item('G · Build 7').getAttribute('aria-disabled')).toBe('true');
  expect(item('A · Build 1').getAttribute('aria-disabled')).toBeNull();
  await userEvent.click(item('G · Build 7'));
  expect(onToggle).not.toHaveBeenCalled();
  expect(screen.getByRole('menu', { description: 'Six builds at most' })).toBeTruthy();
});

it('keeps two at least', async () => {
  const onToggle = await open(['1', '5']);
  expect(item('A · Build 1').getAttribute('aria-disabled')).toBe('true');
  await userEvent.click(item('A · Build 1'));
  await userEvent.click(item('B · Build 2'));
  expect(onToggle.mock.calls).toEqual([['2', true]]);
  expect(screen.getByRole('menu', { description: 'Two builds at least' })).toBeTruthy();
});
