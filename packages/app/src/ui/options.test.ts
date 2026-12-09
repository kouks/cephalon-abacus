import { expect, it } from 'vitest';

import { sectionsOf } from './options';

it('lists options under their sections, those with none first', () => {
  const options = [
    { id: 'serration', label: 'Serration', section: 'Damage' },
    { id: 'none', label: 'No mod' },
    { id: 'split', label: 'Split Chamber', section: 'Multishot' },
    { id: 'heavy', label: 'Heavy Caliber', section: 'Damage' },
  ];
  expect(sectionsOf(options)).toEqual([
    { options: [options[1]] },
    { name: 'Damage', options: [options[0], options[3]] },
    { name: 'Multishot', options: [options[2]] },
  ]);
});
