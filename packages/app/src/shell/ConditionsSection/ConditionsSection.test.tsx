import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Mock } from 'vitest';
import { expect, it, vi } from 'vitest';

import { must } from '@abacus/data/assert';
import type { Scenario } from '@abacus/data/schema/scenario';

import { evaluateNow } from '@/engine/evaluateNow';
import { library } from '@/testing/library';

import { type Build, DEFAULT_BUILDS, withBuffs, withSlots } from '../builds';
import { ConditionsSection } from './ConditionsSection';

const felarx = withSlots(must(DEFAULT_BUILDS.builds[0], 'A default build'), {
  0: { moduleId: 'galvanized-savvy' },
});

const renderSection = (build: Build = felarx) => {
  const handleChange = vi.fn<(build: Build) => void>();
  const handleScenario = vi.fn<(scenario: Scenario) => void>();
  const scenario = { ...DEFAULT_BUILDS.shared, build: build.build };
  render(
    <ConditionsSection
      library={library}
      build={build}
      scenario={scenario}
      attacks={evaluateNow(scenario, library).byAttack}
      onChange={handleChange}
      onScenarioChange={handleScenario}
    />,
  );
  return { handleChange, handleScenario };
};

const last = <T,>(handle: Mock<(value: T) => void>) => must(handle.mock.lastCall, 'A change')[0];

const field = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name });

it('writes a combat setting into the scenario', async () => {
  const { handleScenario } = renderSection();
  await userEvent.clear(field('Fight length (seconds)'));
  await userEvent.type(field('Fight length (seconds)'), '60{Enter}');
  expect(last(handleScenario).duration).toBe(60);
});

it("writes the conditionals the build's mods have into the build", async () => {
  const { handleChange } = renderSection();
  expect(screen.getByRole('region', { name: 'Conditionals' }).textContent).toContain(
    'Galvanized Savvy',
  );
  await userEvent.click(screen.getByRole('button', { name: 'Turn all off' }));
  expect(last(handleChange).build.conditionals.all).toBe('off');
});

it('adds a buff to the fight after the mods, from the picker', async () => {
  const { handleChange } = renderSection();
  await userEvent.click(screen.getByRole('button', { name: 'Add buff or debuff' }));
  await userEvent.click(screen.getByRole('option', { name: 'Roar' }));
  const { buffs, build } = last(handleChange);
  expect(buffs).toEqual([{ moduleId: 'roar' }]);
  expect(build.modules.map(({ moduleId }) => moduleId)).toEqual(['galvanized-savvy', 'roar']);
});

it("sets a buff's strength and removes it", async () => {
  const { handleChange } = renderSection(withBuffs(felarx, [{ moduleId: 'roar' }]));
  await userEvent.type(field("Caster's strength"), '{Control>}a{/Control}300{Enter}');
  expect(last(handleChange).build.modules.at(-1)).toEqual({ moduleId: 'roar', abilityStrength: 3 });
  await userEvent.click(screen.getByRole('button', { name: 'Remove Roar' }));
  expect(last(handleChange).build.modules).toEqual([{ moduleId: 'galvanized-savvy' }]);
});

it("writes an Incarnon weapon's evolutions and form into the build", async () => {
  const { handleChange } = renderSection();
  await userEvent.click(screen.getByRole('radio', { name: 'Devastating Attrition' }));
  expect(last(handleChange).build.evolutions).toEqual(['felarx-devastating-attrition']);
  await userEvent.click(screen.getByRole('switch', { name: 'Use form in fight' }));
  expect(last(handleChange).build.incarnonForm).toBe(true);
});

it('writes where the shots go into the scenario, which every build shares', async () => {
  const { handleScenario } = renderSection();
  const effort = screen.getByRole('region', { name: 'Effort' });
  await userEvent.clear(within(effort).getByRole('textbox', { name: /^Headshots/ }));
  await userEvent.type(within(effort).getByRole('textbox', { name: /^Headshots/ }), '60{Enter}');
  expect(last(handleScenario).aim).toMatchObject({ head: 0.6, body: 0.4 });
});

it('has no Incarnon card for a weapon without a form', () => {
  renderSection({ ...felarx, build: { ...felarx.build, weaponId: 'soma-prime', modules: [] } });
  expect(screen.queryByRole('region', { name: 'Incarnon' })).toBeNull();
});

it('folds to a line that names what isn’t at its default, and opens again, by keyboard', async () => {
  renderSection(withBuffs(felarx, [{ moduleId: 'roar' }]));
  expect(screen.getByRole('region', { name: 'Fight conditions' })).toBeTruthy();
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Hide conditions' }));
  await userEvent.keyboard('{Enter}');
  expect(screen.queryByRole('region', { name: 'Conditionals' })).toBeNull();
  expect(screen.getByText('Roar')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Show conditions' })).toBe(document.activeElement);
  await userEvent.keyboard('{Enter}');
  expect(screen.getByRole('region', { name: 'Conditionals' })).toBeTruthy();
});
