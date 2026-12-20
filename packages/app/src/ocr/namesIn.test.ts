import { expect, it } from 'vitest';

import { namesIn } from './namesIn';

/** A word at its centre, on a line 20 px high. */
const word = (text: string, x: number, y: number) => ({ text, x, y, height: 20 });

const names = [
  { name: 'Primed Target Cracker' },
  { name: 'Target Cracker' },
  { name: 'Primed Heated Charge' },
  { name: 'Galvanized Diffusion' },
  { name: 'Primed Steady Hands' },
  { name: 'Steady Hands' },
];

const summary = (found: ReturnType<typeof namesIn>) =>
  found.map(({ item, isExact }) => `${item.name}${isExact ? '' : ' ?'}`);

it('finds a name wrapped over two lines, the longest first, with a misread letter marked', () => {
  const read = [
    word('Galvanized', 335, 152),
    word('Diffusion', 430, 152),
    word('Primed', 560, 140),
    word('Target', 650, 140),
    word('Crackcr', 605, 165),
  ];
  const found = namesIn(read, names);
  expect(summary(found)).toEqual(['Primed Target Cracker ?', 'Galvanized Diffusion']);
  expect(found[0]).toMatchObject({ x: 605, height: 20 });
});

it('takes no word from the card beside a name: a name’s words run right, or a line down', () => {
  const read = [
    word('Target', 400, 150),
    word('Cracker', 400, 175),
    word('Primed', 575, 150),
    word('Heated', 660, 150),
    word('Charge', 620, 175),
  ];
  expect(summary(namesIn(read, names))).toEqual(['Primed Heated Charge', 'Target Cracker']);
});

it('wraps a name under its own words, not a card to the side', () => {
  const read = [
    word('Primed', 520, 100),
    word('Steady', 600, 100),
    word('Hands', 680, 100),
    word('Primed', 300, 120),
    word('Heated', 380, 120),
    word('Charge', 340, 144),
  ];
  expect(summary(namesIn(read, names))).toEqual(['Primed Heated Charge', 'Primed Steady Hands']);
});

it('finds nothing in noise, and each name once per set of words', () => {
  expect(namesIn([word('—', 10, 10), word('ee', 30, 10)], names)).toEqual([]);
  const twice = [word('Target', 100, 100), word('Cracker', 180, 100)];
  expect(summary(namesIn(twice, names))).toEqual(['Target Cracker']);
});

it('takes the closest words that spell a name, not the first (ABA-354)', () => {
  const read = [
    { ...word('Primed', 500, 100), height: 60 },
    word('Primed', 300, 160),
    word('Heated', 380, 160),
    word('Charge', 340, 200),
    word('Steady', 580, 100),
    word('Hands', 660, 100),
  ];
  expect(summary(namesIn(read, names))).toEqual(['Primed Heated Charge', 'Primed Steady Hands']);
});

it('allows a letter in five off in the whole name, not in each of its words (ABA-354)', () => {
  const coda = [{ name: 'Coda Mire' }];
  expect(namesIn([word('ConA', 100, 100), word('mite', 180, 100)], coda)).toEqual([]);
  expect(summary(namesIn([word('Coda', 100, 100), word('mite', 180, 100)], coda))).toEqual([
    'Coda Mire ?',
  ]);
});
