import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import type { Formed } from '@abacus/data/schema/group';
import type { Scenario } from '@abacus/data/schema/scenario';

import { layoutIn } from '@/engine/groups';
import { GROUP } from '@/testing/group';
import { library } from '@/testing/library';
import { lancerFight } from '@/testing/results';

import { withGroup } from '../group';
import { GroupSetup } from './GroupSetup';

const renderSetup = (group: Formed = GROUP, fought: Scenario = lancerFight) => {
  const handleChange = vi.fn<(next: Scenario) => void>();
  render(
    <GroupSetup
      group={group}
      scenario={withGroup(fought, group, library)}
      library={library}
      onChange={handleChange}
      layout={layoutIn(group, { distance: 10 }, library)}
    />,
  );
  return () => handleChange.mock.lastCall?.[0];
};

const type = async (name: string, text: string) => {
  const field = screen.getByRole('textbox', { name });
  await userEvent.clear(field);
  await userEvent.type(field, `${text}{Enter}`);
};

it('sets the level, distance and retarget time of the whole group', async () => {
  const written = renderSetup();
  await type('Level', '165');
  expect(written()).toMatchObject({ enemy: { level: 165 }, group: GROUP });
  await type('Distance (metres)', '25');
  expect(written()).toMatchObject({ distance: 25, group: GROUP });
  await type('Retarget time (seconds)', '0.8');
  expect(written()?.group).toEqual({ ...GROUP, retarget: 0.8 });
});

it('targets by value or by density, whose radius it asks for', async () => {
  const written = renderSetup();
  expect(screen.getByText(/^Eximus, then heavy units, then the rest/)).toBeTruthy();
  expect(screen.queryByRole('textbox', { name: 'Radius (metres)' })).toBeNull();
  await userEvent.click(screen.getByRole('radio', { name: 'Density' }));
  expect(written()?.group?.targeting).toEqual({ rule: 'density', radius: 5 });
});

it('changes the radius, and goes back to value', async () => {
  const written = renderSetup({ ...GROUP, targeting: { rule: 'density', radius: 5 } });
  expect(screen.getByText(/most others within the radius/)).toBeTruthy();
  await type('Radius (metres)', '7');
  expect(written()?.group?.targeting).toEqual({ rule: 'density', radius: 7 });
  await userEvent.click(screen.getByRole('radio', { name: 'Value' }));
  expect(written()?.group?.targeting).toEqual({ rule: 'value' });
});

it('offers the modifiers one of its kinds can carry, then the statuses, and no broken layers', async () => {
  renderSetup();
  expect(screen.queryByRole('checkbox')).toBeNull();
  const [modifier, status] = screen.getAllByRole('button', {
    name: /^Add a|Add a (modifier|status)/,
  });
  expect(status?.textContent).toBe('Pick a status');
  await userEvent.click(modifier ?? document.body);
  expect(screen.getAllByRole('option').map(({ textContent }) => textContent)).toEqual([
    'Entropic Eximus',
    "Guardian Eximus's ward",
    'Bold Venture',
  ]);
});

it('has no distance for a melee weapon, which moves to each target (ABA-620)', () => {
  renderSetup(GROUP, { ...lancerFight, build: { ...lancerFight.build, weaponId: 'praedos' } });
  expect(screen.getByRole('textbox', { name: 'Level' })).toBeTruthy();
  expect(screen.queryByRole('textbox', { name: 'Distance (metres)' })).toBeNull();
});
