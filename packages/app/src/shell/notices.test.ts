import { expect, it, vi } from 'vitest';

import { evaluateNow, simulateNow } from '@/engine/evaluateNow';
import { library } from '@/testing/library';
import { magnetizeFight } from '@/testing/results';

import { noticesOf, type Shown } from './notices';

const reply = { status: 'evaluated', result: evaluateNow(magnetizeFight, library) } as const;
const fight = simulateNow(magnetizeFight, library);
const noticesOn = (shown: Shown) => noticesOf({ shown, setShown: vi.fn(), reply, fight, library });

it('lists what the numbers assume beside what they leave out, the open one first', () => {
  const { assumed, isLeftOut } = noticesOn('leftOut');
  expect(isLeftOut).toBe(true);
  expect(assumed[0]).toMatchObject({ name: 'outsideFieldTriples', test: 'T-129', isOpen: true });
});

it('keeps them out of the build’s problems', () => {
  expect(noticesOn('problems')).toMatchObject({ assumed: [], isLeftOut: false, hasWarnings: true });
});
