import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { weaponOf } from '@/testing/library';

import { RivenForm } from './RivenForm';

it('makes a riven from what is typed in, and saves it at its rank', async () => {
  const onSave = vi.fn();
  render(<RivenForm weapons={[weaponOf('soma-prime')]} onSave={onSave} />);
  const save = screen.getByRole('button', { name: 'Save riven' });
  expect(save.getAttribute('aria-disabled')).toBe('true');
  await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'Soma Critatis');
  await userEvent.click(screen.getByRole('button', { name: /Stat 1/ }));
  await userEvent.click(screen.getByRole('option', { name: 'Critical Chance' }));
  await userEvent.type(screen.getByRole('textbox', { name: 'Critical Chance' }), '150');
  await userEvent.tab();
  expect(screen.getAllByText('+150% Critical Chance')).toHaveLength(1);
  await userEvent.click(screen.getByRole('button', { name: 'Save riven' }));
  expect(onSave).toHaveBeenCalledOnce();
  expect(onSave.mock.calls[0]?.[1]).toBe(8);
});

it('says what a riven leaves out', () => {
  render(
    <RivenForm
      weapons={[weaponOf('soma-prime')]}
      defaultValue={{
        weaponId: 'soma-prime',
        draft: { name: 'Soma', rank: 8, stats: [{ stat: 'recoil', value: -0.5 }, {}, {}, {}, {}] },
      }}
      onSave={vi.fn()}
    />,
  );
  expect(screen.getAllByText('Weapon Recoil: the engine leaves out recoil')).toHaveLength(1);
});
