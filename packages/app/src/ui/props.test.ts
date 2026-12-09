import { expect, it } from 'vitest';

import { defined } from './props';

it('leaves out the props that have no value', () => {
  expect(defined({ a: 1, b: undefined, c: false, d: '' })).toEqual({ a: 1, c: false, d: '' });
});
