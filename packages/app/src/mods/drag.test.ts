import { expect, it } from 'vitest';

import { droppedModId, MOD_TYPE } from './drag';

const text = (type: string, value: string) => ({
  kind: 'text' as const,
  types: new Set([type]),
  getText: () => Promise.resolve(value),
});

it('reads the first dragged mod, and nothing else', async () => {
  expect(await droppedModId([text('text/plain', 'hi'), text(MOD_TYPE, 'serration')])).toBe(
    'serration',
  );
  expect(await droppedModId([text('text/plain', 'serration')])).toBeUndefined();
});
