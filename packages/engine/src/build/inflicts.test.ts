import { expect, it } from 'vitest';

import { inflictedBy } from './inflicts';

const CRYOGENIC = { id: 'cryogenic', name: 'Cryogenic' };
const inflicts = [{ onProc: 'weakened', status: 'freeze', count: 3, source: CRYOGENIC }];

it('inflicts its stacks for each proc of its status, shares too', () => {
  const procs = [
    { status: 'weakened', count: 0.25 },
    { status: 'bleed', count: 1 },
  ];
  expect(inflictedBy(procs, inflicts)).toEqual([
    { status: 'freeze', count: 0.75, source: CRYOGENIC },
  ]);
});

it('inflicts none without its proc, or without modules that inflict', () => {
  expect(inflictedBy([{ status: 'bleed', count: 1 }], inflicts)).toEqual([]);
  expect(inflictedBy([{ status: 'weakened', count: 1 }], [])).toEqual([]);
});
