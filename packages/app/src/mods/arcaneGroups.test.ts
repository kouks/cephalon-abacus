import { expect, it } from 'vitest';

import { library, moduleOf, weaponOf } from '@/testing/library';

import { arcaneGroupsOf } from './arcaneGroups';

const groupsFor = (search: string, equipped = [moduleOf('primary-deadhead')]) =>
  Object.fromEntries(
    arcaneGroupsOf({
      weapon: weaponOf('felarx'),
      modules: [...library.modules.values()],
      equipped,
      search,
    }).map(({ title, arcanes }) => [title, arcanes.map(({ name }) => name)]),
  );

it('groups the arcanes by what they give, by name in each, without the one on', () => {
  const groups = groupsFor('');
  expect(Object.keys(groups)).toEqual([
    'Damage',
    'Crit',
    'Fire rate and reload',
    'Multishot, statuses and extra hits',
  ]);
  expect(groups['Damage']).toContain('Primary Merciless');
  expect(groups['Damage']).not.toContain('Primary Deadhead');
  expect(groups['Damage']).toEqual([...(groups['Damage'] ?? [])].sort());
  expect(groups['Fire rate and reload']).toContain('Fractalized Reset');
});

it('finds by name and by text, and leaves out a group with none', () => {
  expect(groupsFor(' merci ')).toEqual({ Damage: ['Primary Merciless'] });
  // Merciless's text has "Reload Speed", and so has Shotgun Vendetta's.
  expect(groupsFor('reload')).toMatchObject({
    Damage: expect.arrayContaining(['Primary Merciless']) as unknown,
    'Multishot, statuses and extra hits': ['Shotgun Vendetta'],
  });
  expect(groupsFor('zzz')).toEqual({});
});

it('finds a whole group by a word of its title, not by a part of one', () => {
  const all = groupsFor('');
  expect(groupsFor('crit')['Crit']).toEqual(all['Crit']);
  const title = 'Multishot, statuses and extra hits';
  expect(groupsFor('extra hits')[title]).toEqual(all[title]);
  // "ultishot" is in some texts, but starts no word of the title.
  expect(groupsFor('ultishot')[title]?.length).toBeLessThan(all[title]?.length ?? 0);
});
