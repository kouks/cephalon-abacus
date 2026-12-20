import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { must } from '@abacus/data/assert';
import { type Scenario, scenarioSchema } from '@abacus/data/schema/scenario';

import { evaluateNow } from '@/engine/evaluateNow';
import { GROUP } from '@/testing/group';
import { library } from '@/testing/library';

import { DEFAULT_BUILDS, shownBuild } from '../builds';
import { TargetDialog } from './TargetDialog';

const clem = { ...DEFAULT_BUILDS.shared, build: shownBuild(DEFAULT_BUILDS).build };

const renderDialog = (scenario: Scenario = clem) => {
  const handleChange = vi.fn<(scenario: Scenario) => void>();
  const handleOpenChange = vi.fn<(isOpen: boolean) => void>();
  render(
    <TargetDialog
      library={library}
      scenario={scenario}
      isOpen
      onOpenChange={handleOpenChange}
      onChange={handleChange}
    />,
  );
  return { handleChange, handleOpenChange };
};

/** The scenario Use this target handed on, as the Worker would check and evaluate it. */
const used = (handle: ReturnType<typeof renderDialog>['handleChange']) => {
  const scenario = scenarioSchema.parse(must(handle.mock.lastCall, 'Used')[0]);
  expect(evaluateNow(scenario, library).byAttack.length).toBeGreaterThan(0);
  return scenario;
};

const option = (name: RegExp) => screen.getByRole('option', { name });

it('opens on Clem, its stats, and counts it as a faction', async () => {
  const { handleChange, handleOpenChange } = renderDialog();
  expect(screen.getByRole('radio', { name: /^Clem/ })).toHaveProperty('checked', true);
  expect(screen.getByText('1,000,000')).toBeTruthy();
  expect(screen.getByText('3x damage, and 2x crit damage on a crit')).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: /Counts as faction/ }));
  await userEvent.click(option(/^Grineer$/));
  await userEvent.click(screen.getByRole('button', { name: 'Use this target' }));
  expect(used(handleChange).enemy).toMatchObject({
    id: 'clem-armorless',
    level: 9999,
    faction: 'grineer',
  });
  expect(handleOpenChange).toHaveBeenCalledWith(false);
});

it('picks one enemy by its faction and name, at its own level, and sets it up', async () => {
  const { handleChange } = renderDialog();
  await userEvent.click(screen.getByRole('radio', { name: /^One enemy/ }));
  const use = () => screen.getByRole('button', { name: 'Use this target' });
  expect(use().getAttribute('aria-disabled')).toBe('true');
  await userEvent.click(option(/^Grineer/));
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search enemies' }), 'lancer');
  await userEvent.click(option(/^Lancer$/));
  const setup = screen.getByRole('region', { name: 'Enemy setup' });
  const level = within(setup).getByRole('textbox', { name: 'Level' });
  await userEvent.clear(level);
  await userEvent.type(level, '100{Enter}');
  await userEvent.click(use());
  expect(used(handleChange).enemy).toEqual({
    id: 'lancer',
    level: 100,
    steelPath: false,
    modifiers: [],
  });
});

it('leaves where the shots go to the fight conditions', () => {
  renderDialog();
  expect(screen.queryByRole('region', { name: 'Effort' })).toBeNull();
  expect(screen.getByRole('region', { name: 'Enemy setup' })).toBeTruthy();
});

it('leaves the scenario as it was on Cancel', async () => {
  const { handleChange, handleOpenChange } = renderDialog();
  await userEvent.click(screen.getByRole('radio', { name: /^One enemy/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(handleChange).not.toHaveBeenCalled();
  expect(handleOpenChange).toHaveBeenCalledWith(false);
});

it('offers custom enemies, and says why not yet', () => {
  renderDialog();
  expect(screen.getByRole('radio', { name: /^Custom enemy/ })).toHaveProperty('disabled', true);
});

it('starts Clem without armor, and puts it on and off again by its switch', async () => {
  const { handleChange } = renderDialog();
  expect(screen.getAllByText('None', { selector: 'dd' })).toHaveLength(3);
  await userEvent.click(screen.getByRole('switch', { name: /^Armor/ }));
  expect(screen.getByText('2,700', { selector: 'dd' })).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Use this target' }));
  expect(used(handleChange).enemy).toMatchObject({ id: 'clem', level: 9999, steelPath: true });
  await userEvent.click(screen.getByRole('switch', { name: /^Armor/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Use this target' }));
  expect(used(handleChange).enemy.id).toBe('clem-armorless');
});

it('keeps Clem’s armor on through another kind and back', async () => {
  renderDialog();
  await userEvent.click(screen.getByRole('switch', { name: /^Armor/ }));
  await userEvent.click(screen.getByRole('radio', { name: /^One enemy/ }));
  await userEvent.click(screen.getByRole('radio', { name: /^Clem/ }));
  expect(screen.getByRole('switch', { name: /^Armor/ })).toHaveProperty('checked', true);
});

it('puts shields and Overguard on and off by their switches, each changing only its own (ABA-500)', async () => {
  const { handleChange } = renderDialog();
  const use = async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Use this target' }));
    return used(handleChange).enemy.id;
  };
  await userEvent.click(screen.getByRole('switch', { name: /^Shields/ }));
  expect(screen.getByText('250,000', { selector: 'dd' })).toBeTruthy();
  await userEvent.click(screen.getByRole('switch', { name: /^Overguard/ }));
  expect(screen.getByText('240', { selector: 'dd' })).toBeTruthy();
  expect(await use()).toBe('clem-armorless-shielded-overguarded');
  await userEvent.click(screen.getByRole('switch', { name: /^Armor/ }));
  expect(await use()).toBe('clem-shielded-overguarded');
  await userEvent.click(screen.getByRole('switch', { name: /^Shields/ }));
  expect(await use()).toBe('clem-overguarded');
  expect(screen.getByRole('switch', { name: /^Overguard/ })).toHaveProperty('checked', true);
});

it('picks a battle group that can be fought at once, and sums it up (ABA-594)', async () => {
  const { handleChange } = renderDialog();
  await userEvent.click(screen.getByRole('radio', { name: /^Battle group/ }));
  const summary = '18 enemies · Hallway · 2 Eximus · 5 heavy · 11 others · level 165';
  expect(screen.getByText('18 enemies', { selector: 'p span' }).parentElement?.textContent).toBe(
    summary,
  );
  await userEvent.click(screen.getByRole('radio', { name: /^Packs/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Use this target' }));
  const { group, enemy } = used(handleChange);
  expect(group).toMatchObject({ formation: 'packs', count: 18 });
  expect(enemy).toMatchObject({ id: 'kuva-heavy-gunner-eximus', level: 165, steelPath: false });
});

it('starts a group from a mission, its estimates tagged, until anything it filled in changes (ABA-105)', async () => {
  const { handleChange } = renderDialog();
  await userEvent.click(screen.getByRole('radio', { name: /^Battle group/ }));
  const mission = () => screen.getByRole('button', { name: /Start from a mission$/ });
  expect(mission().textContent).toBe('Pick a mission');
  expect(screen.queryByText('Estimate: no source gives this share')).toBeNull();
  await userEvent.click(mission());
  await userEvent.click(option(/^Void Cascade$/));
  expect(mission().textContent).toBe('Void Cascade');
  const summary = 'Void Cascade · 24 enemies · Packs · 1 Eximus · 6 heavy · 17 others · level 53';
  expect(screen.getByText('Void Cascade', { selector: 'p span' }).parentElement?.textContent).toBe(
    summary,
  );
  expect(screen.getAllByText('Estimate')).toHaveLength(12);
  expect(screen.getByText('Estimate: no source gives this share')).toBeTruthy();
  const enemies = screen.getByRole('textbox', { name: 'Enemies' });
  await userEvent.clear(enemies);
  await userEvent.type(enemies, '25{Enter}');
  expect(mission().textContent).toBe('Pick a mission');
  expect(screen.queryAllByText('Estimate')).toHaveLength(0);
  await userEvent.click(screen.getByRole('button', { name: 'Use this target' }));
  const { group, enemy } = used(handleChange);
  expect(group).toMatchObject({ formation: 'packs', count: 25 });
  expect(enemy).toMatchObject({ id: 'thrax-centurion', level: 53, steelPath: false });
});

it('can’t use a group that doesn’t add up, and says how much to fix in place of its map', async () => {
  renderDialog({ ...clem, group: { ...GROUP, roster: [{ id: 'lancer', count: 4 }] } });
  expect(screen.getByRole('radio', { name: /^Battle group/ })).toHaveProperty('checked', true);
  expect(screen.getByText('1 thing to fix before this group can fight')).toBeTruthy();
  expect(screen.getByText('No layout until the group adds up')).toBeTruthy();
  expect(screen.queryByRole('img')).toBeNull();
  const use = () => screen.getByRole('button', { name: 'Use this target' });
  expect(use().getAttribute('aria-disabled')).toBe('true');
  const enemies = screen.getByRole('textbox', { name: 'Enemies' });
  await userEvent.clear(enemies);
  await userEvent.type(enemies, '4{Enter}');
  expect(screen.getByRole('img', { name: /^4 enemies from above/ })).toBeTruthy();
  expect(use().getAttribute('aria-disabled')).toBeNull();
});

it('goes from a battle group back to one enemy', async () => {
  const { handleChange } = renderDialog({ ...clem, group: GROUP });
  await userEvent.click(screen.getByRole('radio', { name: /^Clem/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Use this target' }));
  expect(used(handleChange)).not.toHaveProperty('group');
});
