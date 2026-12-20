import { expect, it } from 'vitest';

import { wordsOf } from './words';

const box = (x0: number, x1: number) => ({ x0, y0: 10, x1, y1: 30 });

it('splits a word at a "/", each part over its letters’ share of the box (ABA-372)', () => {
  const line = {
    bbox: box(0, 230),
    words: [
      { text: 'UPGRADES/AKARIUS', bbox: box(0, 160) },
      { text: 'PRIME', bbox: box(180, 230) },
    ],
  };
  expect(wordsOf([{ paragraphs: [{ lines: [line] }] }])).toEqual([
    { text: 'UPGRADES', x: 40, y: 20, height: 20 },
    { text: 'AKARIUS', x: 125, y: 20, height: 20 },
    { text: 'PRIME', x: 205, y: 20, height: 20 },
  ]);
});

it('splits a riven’s name at its hyphen, where the arsenal wraps it (ABA-354)', () => {
  const line = { bbox: box(0, 130), words: [{ text: 'Acri-plagadra', bbox: box(0, 130) }] };
  expect(wordsOf([{ paragraphs: [{ lines: [line] }] }])).toEqual([
    { text: 'Acri', x: 20, y: 20, height: 20 },
    { text: 'plagadra', x: 90, y: 20, height: 20 },
  ]);
});
