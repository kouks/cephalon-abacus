import { expect, it } from 'vitest';

import { firstImage, pasteKeys } from './images';

it('takes the first image, past files that are not', () => {
  const text = new File(['build'], 'build.json', { type: 'application/json' });
  const shot = new File(['png'], 'arsenal.png', { type: 'image/png' });
  expect(firstImage([text, shot])).toBe(shot);
  expect(firstImage([text])).toBeUndefined();
  expect(firstImage(null)).toBeUndefined();
});

it('names the paste keys as the computer does', () => {
  expect(pasteKeys('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5)')).toEqual(['⌘', 'V']);
  expect(pasteKeys('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toEqual(['Ctrl', 'V']);
});
