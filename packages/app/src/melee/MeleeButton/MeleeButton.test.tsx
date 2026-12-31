import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import type { Scenario } from '@abacus/data/schema/scenario';

import { meleeContextOf } from '@/testing/melee';
import { scenarioOf } from '@/testing/scenario';

import { MeleeButton } from './MeleeButton';

const button = (build: Partial<Scenario['build']>) => {
  const onChange = vi.fn<(next: Scenario['build']) => void>();
  render(
    <MeleeButton
      build={scenarioOf({ weaponId: 'gram-prime', ...build }).build}
      headshots={0.15}
      context={meleeContextOf('gram-prime')}
      buildName="A · Gram Prime"
      onChange={onChange}
      onHeadshotsChange={vi.fn()}
    />,
  );
  return onChange;
};

it('says what is swung over the rest of the setup, and opens the Melee dialog', async () => {
  const onChange = button({ stance: { id: 'cleaving-whirlwind', combo: 'forward' }, heavyAt: 12 });
  const open = screen.getByRole('button', {
    name: 'Forward combo, Cleaving Whirlwind · Heavy at 12x',
  });
  expect(open.getAttribute('aria-haspopup')).toBe('dialog');
  await userEvent.click(open);
  const dialog = screen.getByRole('dialog', { name: /Melee/ });
  expect(within(dialog).getByText('A · Gram Prime')).toBeTruthy();
  await userEvent.click(within(dialog).getByRole('radio', { name: /Block/ }));
  expect(onChange.mock.lastCall?.[0].stance).toEqual({ id: 'cleaving-whirlwind', combo: 'block' });
});

it('names a heavy attack and the combo it starts from', () => {
  button({ attackId: 'heavy', combo: 220, stance: { id: 'cleaving-whirlwind' } });
  expect(screen.getByRole('button', { name: 'Heavy attack, From a 12x combo' })).toBeTruthy();
});
