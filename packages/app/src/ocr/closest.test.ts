import { expect, it } from 'vitest';

import { closest } from './closest';

const names = [{ name: 'Primed Ravage' }, { name: 'Ravage' }, { name: 'Point Strike' }];

it('finds the name read, exactly or a letter in five off, and no further', () => {
  expect(closest('Primed Ravage', names)).toEqual({ item: names[0], isExact: true });
  expect(closest('Prlmed Ravaqe', names)).toEqual({ item: names[0], isExact: false });
  expect(closest('RAVAGE', names)?.item).toBe(names[1]);
  expect(closest('Serration', names)).toBeUndefined();
  expect(closest('—', names)).toBeUndefined();
});

it('takes the start of one name alone as it, five letters or more, where the rest was cut off', () => {
  expect(closest('Point Str', names)).toEqual({ item: names[2], isExact: false });
  expect(closest('Point', names)).toEqual({ item: names[2], isExact: false });
  expect(closest('Prim', names)).toBeUndefined();
  expect(closest('Ravag', [...names, { name: 'Ravager' }])?.item).toBe(names[1]);
});
