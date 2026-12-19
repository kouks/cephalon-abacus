import type { Scenario } from '@abacus/data/schema/scenario';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { countsIn, healthOfKind } from '@/engine/groups';
import { formatDamage } from '@/format/numbers';
import { GROUP } from '@/testing/group';
import { library } from '@/testing/library';
import { lancerFight, resultsOf } from '@/testing/results';

import { TargetSummary } from './TargetSummary';

const renderSummary = (scenario: Scenario, isEvaluated = false) => {
  const handleTargetChange = vi.fn<(next: Scenario) => void>();
  const handleChange = vi.fn();
  const { enemy, effectiveHealth } = resultsOf(scenario).result;
  render(
    <TargetSummary
      scenario={scenario}
      library={library}
      {...(isEvaluated && enemy !== undefined && { enemy })}
      {...(isEvaluated && effectiveHealth !== undefined && { effectiveHealth })}
      onChange={handleChange}
      onTargetChange={handleTargetChange}
    />,
  );
  return { handleTargetChange, handleChange };
};

it('changes the target from its name, by keyboard', async () => {
  const { handleChange } = renderSummary(lancerFight);
  await userEvent.tab();
  const name = screen.getByRole('button', { name: 'Change target, Lancer · level 60' });
  expect(document.activeElement).toBe(name);
  expect(name.textContent).toBe('Lancer · level 60');
  await userEvent.keyboard('{Enter}');
  expect(handleChange).toHaveBeenCalledOnce();
});

it('names a battle group, with its make-up and effective health for stats (ABA-577)', () => {
  const scenario = { ...lancerFight, group: GROUP };
  renderSummary(scenario, true);
  const name = 'Change target, 18 enemies · Hallway · level 60';
  expect(screen.getByRole('button', { name })).toBeTruthy();
  const health = [...countsIn(GROUP.roster, 18)].reduce(
    (sum, [id, count]) => sum + count * (healthOfKind(scenario, id, library) ?? 0),
    0,
  );
  expect(screen.getByLabelText('The group at its level').textContent).toBe(
    `Eximus2Heavy5Others11EHP${formatDamage(health)}`,
  );
  cleanup();
  renderSummary(scenario);
  expect(screen.queryByText('EHP')).toBeNull();
});

it('turns Steel Path on by keyboard, and leaves the rest of the target as it was', async () => {
  const { handleTargetChange } = renderSummary(lancerFight);
  await userEvent.tab();
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('checkbox', { name: 'Steel Path' }));
  await userEvent.keyboard(' ');
  expect(handleTargetChange.mock.lastCall?.[0]).toEqual({
    ...lancerFight,
    enemy: { ...lancerFight.enemy, steelPath: true },
  });
});

it('shows Steel Path checked, not in the words, and turns it off', async () => {
  const { handleTargetChange } = renderSummary({
    ...lancerFight,
    enemy: { ...lancerFight.enemy, steelPath: true },
  });
  expect(screen.getByText('Lancer · level 60')).toBeTruthy();
  const checkbox = screen.getByRole('checkbox', { name: 'Steel Path' });
  expect(checkbox).toHaveProperty('checked', true);
  await userEvent.click(checkbox);
  expect(handleTargetChange.mock.lastCall?.[0].enemy.steelPath).toBe(false);
});

it('shows the enemy’s health and armor at its level once evaluated, more on the Steel Path', () => {
  const statsText = () => screen.getByLabelText('The enemy at its level').textContent;
  renderSummary(lancerFight, true);
  const plain = statsText();
  expect(plain).toMatch(/^Health[\d,.]+Armor[\d,.]+EHP[\d,.]+$/);
  cleanup();
  renderSummary({ ...lancerFight, enemy: { ...lancerFight.enemy, steelPath: true } }, true);
  expect(statsText()).not.toBe(plain);
});

it('shows no stats before the engine has answered', () => {
  renderSummary(lancerFight);
  expect(screen.queryByLabelText('The enemy at its level')).toBeNull();
});
