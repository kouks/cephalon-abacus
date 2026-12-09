import { expect, it } from 'vitest';

import { droppedMod, MOD_TYPE, RANK_TYPE, SLOT_TYPE } from './drag';

const text = (values: Readonly<Record<string, string>>) => ({
  kind: 'text' as const,
  types: new Set(Object.keys(values)),
  getText: (type: string) => Promise.resolve(values[type] ?? ''),
});

it('reads the first dragged mod, and nothing else', async () => {
  expect(
    await droppedMod([text({ 'text/plain': 'hi' }), text({ [MOD_TYPE]: 'serration' })]),
  ).toEqual({ id: 'serration', rank: undefined });
  expect(await droppedMod([text({ 'text/plain': 'serration' })])).toBeUndefined();
});

it('reads the rank the picker chose', async () => {
  expect(await droppedMod([text({ [MOD_TYPE]: 'serration', [RANK_TYPE]: '7' })])).toEqual({
    id: 'serration',
    rank: 7,
  });
});

it('reads the slot a mod was dragged from', async () => {
  expect(await droppedMod([text({ [MOD_TYPE]: 'serration', [SLOT_TYPE]: '3' })])).toEqual({
    id: 'serration',
    rank: undefined,
    from: '3',
  });
});
