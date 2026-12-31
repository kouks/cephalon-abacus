import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import type { Trigger } from '@abacus/data/schema/condition';

import { switchesOf } from '@/testing/switches';

import { ConditionalList } from './ConditionalList';

const soma = switchesOf({
  weaponId: 'soma-prime',
  moduleIds: ['galvanized-chamber', 'primary-merciless'],
});

const renderList = (switches = soma, isAiming = false) => {
  const handleChange = vi.fn();
  render(
    <ConditionalList
      switches={switches}
      conditionals={{ all: 'on', overrides: [] }}
      isAiming={isAiming}
      onChange={handleChange}
    />,
  );
  return handleChange;
};

it('lists each conditional with the stacks it starts with', () => {
  renderList();
  const chamber = screen.getByRole<HTMLInputElement>('textbox', {
    name: /Galvanized Chamber, on kill/,
  });
  expect(chamber.value).toBe('5');
  expect(screen.getAllByText('on kill')).toHaveLength(2);
});

it('sets a conditional starting stacks by keyboard', async () => {
  const handleChange = renderList();
  await userEvent.click(screen.getByRole('textbox', { name: /Galvanized Chamber, on kill/ }));
  await userEvent.keyboard('{ArrowDown}');
  expect(handleChange).toHaveBeenLastCalledWith({
    all: 'on',
    overrides: [{ sourceId: 'galvanized-chamber', trigger: 'onKill', state: { stacks: 4 } }],
  });
});

it('turns them all off, and says why turning them on does nothing', async () => {
  const handleChange = renderList();
  await userEvent.click(screen.getByRole('button', { name: 'Turn all off' }));
  expect(handleChange).toHaveBeenCalledWith({ all: 'off', overrides: [] });
  expect(screen.getByRole('button', { name: 'Turn all on' }).getAttribute('aria-disabled')).toBe(
    'true',
  );
});

it('leaves whileAiming to the Aiming setting', () => {
  renderList(switchesOf({ weaponId: 'vectis-prime', moduleIds: ['galvanized-scope'] }), true);
  expect(screen.getByText('Set by Aiming, in Combat and effort')).toBeTruthy();
  expect(screen.queryByRole('switch', { name: /while aiming/ })).toBeNull();
});

it('names what a stack counts, where it is something the player counts', () => {
  renderList(switchesOf({ weaponId: 'lex-prime', moduleIds: ['secondary-surge'] }));
  const casts = screen.getByRole<HTMLInputElement>('textbox', {
    name: 'Secondary Surge, on ability cast: casts',
  });
  expect(casts).toBeTruthy();
  expect(screen.getByText('casts')).toBeTruthy();
});

it('calls the stacks of any other trigger starting stacks, with no word under them', () => {
  renderList();
  expect(
    screen.getByRole('textbox', { name: 'Galvanized Chamber, on kill: starting stacks' }),
  ).toBeTruthy();
  expect(screen.queryByText('stacks')).toBeNull();
});

it('has a row that reloads by holstering, which the buttons for all leave alone', async () => {
  const handleHolster = vi.fn<(stacks: number) => void>();
  render(
    <ConditionalList
      switches={[]}
      conditionals={{ all: 'on', overrides: [] }}
      isAiming={false}
      onChange={vi.fn()}
      holster={{
        name: 'Tactical Reload',
        trigger: 'use holster to reload',
        stacks: 0,
        maxStacks: 1,
        note: 'Holstered 5 s to fill the magazine, in place of the 2 s reload',
        onChange: handleHolster,
      }}
    />,
  );
  expect(screen.queryByText('No conditionals')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Turn all on' })).toBeNull();
  await userEvent.click(screen.getByRole('switch', { name: /Tactical Reload/ }));
  expect(handleHolster).toHaveBeenLastCalledWith(1);
});

it('keeps all fight what one weapon at one enemy never meets, in the words of each trigger', () => {
  const melee = switchesOf({ weaponId: 'gram-prime', moduleIds: ['arcane-blade-charger'] });
  const gun = switchesOf({ weaponId: 'braton', moduleIds: ['arcane-crepuscular'] });
  renderList([...melee, ...gun]);
  expect(screen.getByText('on primary kill')).toBeTruthy();
  expect(screen.getByText('while invisible')).toBeTruthy();
  expect(screen.getAllByText('kept all fight')).toHaveLength(2);
  expect(screen.getByRole('switch', { name: /Arcane Crepuscular/ })).toBeTruthy();
});

it('leaves a buff’s conditional to its chip, in Buffs and debuffs', () => {
  const bond = switchesOf({ weaponId: 'braton', moduleIds: ['vicious-bond'] });
  render(
    <ConditionalList
      switches={bond}
      conditionals={{ all: 'on', overrides: [] }}
      isAiming={false}
      onChange={vi.fn()}
      buffIds={['vicious-bond']}
    />,
  );
  expect(screen.getByText('on companion hit')).toBeTruthy();
  expect(screen.getByText('Set on its chip, in Buffs and debuffs')).toBeTruthy();
  expect(screen.queryByRole('textbox', { name: /Vicious Bond/ })).toBeNull();
});

it('earns on-cast stacks at the Casts rate, under the rows, no longer kept all fight (ABA-341)', async () => {
  const reset = switchesOf({ weaponId: 'felarx', moduleIds: ['fractalized-reset'] });
  const handleCasts = vi.fn();
  const casts = (value: number) => ({
    label: 'Casts',
    description: 'Abilities cast a second in the fight.',
    unit: 'perSecond' as const,
    value,
    minValue: 0,
    step: 0.1,
    onChange: handleCasts,
  });
  const listed = (value: number) => (
    <ConditionalList
      switches={reset}
      conditionals={{ all: 'on', overrides: [] }}
      isAiming={false}
      onChange={vi.fn()}
      castRate={casts(value)}
    />
  );
  const { rerender } = render(listed(0));
  expect(screen.getByText('kept all fight')).toBeTruthy();
  rerender(listed(0.2));
  expect(screen.queryByText('kept all fight')).toBeNull();
  const field = screen.getByRole<HTMLInputElement>('textbox', { name: 'Casts (a second)' });
  expect(field.value).toBe('0.2');
  await userEvent.click(field);
  await userEvent.keyboard('{ArrowUp}');
  expect(handleCasts).toHaveBeenLastCalledWith(0.3);
});

it('keeps on-melee-kill stacks all fight with a gun, and not with a melee weapon (ABA-424)', () => {
  const listed = (kills: readonly Trigger[]) => (
    <ConditionalList
      switches={switchesOf({ weaponId: 'okina-prime', moduleIds: ['berserker-fury'] })}
      conditionals={{ all: 'off', overrides: [] }}
      isAiming={false}
      onChange={vi.fn()}
      kills={kills}
    />
  );
  const { rerender } = render(listed([]));
  expect(screen.getByText('kept all fight')).toBeTruthy();
  rerender(listed(['onMeleeKill']));
  expect(screen.queryByText('kept all fight')).toBeNull();
});

it('lists Harmony’s own buff, which only heavy attack kills earn (ABA-667)', () => {
  const listed = (kills: readonly Trigger[]) => (
    <ConditionalList
      switches={switchesOf({ weaponId: 'harmony', moduleIds: [] })}
      conditionals={{ all: 'off', overrides: [] }}
      isAiming={false}
      onChange={vi.fn()}
      kills={kills}
    />
  );
  const { rerender } = render(listed(['onMeleeKill']));
  expect(screen.getByText('on heavy attack kill')).toBeTruthy();
  expect(screen.getByText('kept all fight')).toBeTruthy();
  rerender(listed(['onMeleeKill', 'onHeavyAttackKill']));
  expect(screen.queryByText('kept all fight')).toBeNull();
});
