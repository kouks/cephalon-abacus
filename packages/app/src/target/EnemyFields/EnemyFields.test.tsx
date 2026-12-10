import type { Scenario } from '@abacus/data/schema/scenario';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';

import { library } from '@/testing/library';
import { lancerFight } from '@/testing/results';

import { EnemyFields } from './EnemyFields';

const renderFields = (id = 'lancer') => {
  const handleChange = vi.fn<(next: Scenario) => void>();
  const Stateful = () => {
    const [scenario, setScenario] = useState<Scenario>({
      ...lancerFight,
      enemy: { ...lancerFight.enemy, id },
    });
    return (
      <EnemyFields
        scenario={scenario}
        library={library}
        onChange={(next) => {
          setScenario(next);
          handleChange(next);
        }}
      />
    );
  };
  render(<Stateful />);
  return () => handleChange.mock.lastCall?.[0].enemy;
};

it('adds a status by keyboard and takes it off at no stacks', async () => {
  const enemy = renderFields();
  screen.getByRole('button', { name: /Add a status/ }).focus();
  await userEvent.keyboard('{Enter}');
  await userEvent.keyboard('{End}{Enter}');
  expect(enemy()?.statuses).toEqual({ virus: 4, ragdoll: 1 });

  screen.getByRole('textbox', { name: 'Virus' }).focus();
  await userEvent.keyboard('{Home}');
  expect(enemy()?.statuses).toEqual({ ragdoll: 1 });
});

it('sets Steel Path, a broken layer and a modifier by keyboard', async () => {
  const enemy = renderFields('amalgam-heqet-eximus');
  screen.getByRole('checkbox', { name: 'Steel Path' }).focus();
  await userEvent.keyboard(' ');
  expect(enemy()?.steelPath).toBe(true);
  screen.getByRole('checkbox', { name: 'Shields just broke' }).focus();
  await userEvent.keyboard(' ');
  expect(enemy()?.broken).toEqual(['shield']);

  screen.getByRole('button', { name: /Add a modifier/ }).focus();
  await userEvent.keyboard('{Enter}{Enter}');
  expect(enemy()?.modifiers).toEqual([{ moduleId: 'entropic-eximus' }]);
  expect(screen.getByRole('row', { name: 'Entropic Eximus' })).toBeTruthy();
});

const offered = async (label: RegExp) => {
  await userEvent.click(screen.getByRole('button', { name: label }));
  const options = screen.getAllByRole('option').map((option) => option.textContent);
  await userEvent.keyboard('{Escape}');
  return options;
};

it('offers only what fits the enemy: its layers, and the modifiers it can carry', async () => {
  renderFields('lancer');
  expect(screen.queryByRole('checkbox', { name: /just broke/ })).toBeNull();
  expect(await offered(/Add a modifier/)).toEqual(["Guardian Eximus's ward", 'Bold Venture']);
});

it('offers a boss no Guardian Eximus ward, which goes on its allies', async () => {
  renderFields('angst');
  expect(screen.getByRole('checkbox', { name: 'Shields just broke' })).toBeTruthy();
  expect(screen.queryByRole('checkbox', { name: 'Overguard just broke' })).toBeNull();
  expect(await offered(/Add a modifier/)).toEqual(['Bold Venture']);
});
