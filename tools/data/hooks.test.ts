import { expect, it } from 'vitest';

import { HOOKS } from '#engine/hooks/registry.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

it('has a hook in the registry for every one the library names (BIBLE §14)', () => {
  const named = [
    ...[...library.weapons.values()].flatMap(({ perkHooks = [] }) => perkHooks),
    ...[...library.modules.values()].flatMap(({ hooks = [] }) => hooks),
  ];
  expect(named.filter((id) => !HOOKS.has(id))).toEqual([]);
});
