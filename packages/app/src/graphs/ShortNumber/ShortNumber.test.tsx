import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { formatCompact, formatShort } from '@/format/numbers';

import { ShortNumber } from './ShortNumber';
import * as styles from './ShortNumber.css';

const magnitudeOf = (text: string) =>
  render(<ShortNumber>{text}</ShortNumber>).container.querySelector(`.${styles.magnitude}`);

describe('ShortNumber', () => {
  it.each([
    [formatShort(2_685_998_000), 'B'],
    [formatShort(12_345_678), 'M'],
    [formatCompact(58_000), 'K'],
  ])('mutes the magnitude of %s', (text, magnitude) => {
    expect(magnitudeOf(text)?.textContent).toBe(magnitude);
  });

  it.each([formatShort(471_010), '45.3', '0'])('leaves %s alone', (text) => {
    expect(magnitudeOf(text)).toBeNull();
  });

  it('keeps the whole number in the text', () => {
    expect(render(<ShortNumber>2.686B</ShortNumber>).container.textContent).toBe('2.686B');
  });

  it('mutes each magnitude in words, and no letter that only follows a space', () => {
    const { container } = render(<ShortNumber>12.35M direct, 58K DoT, 7 Bleed</ShortNumber>);
    const muted = [...container.querySelectorAll(`.${styles.magnitude}`)];
    expect(muted.map(({ textContent }) => textContent)).toEqual(['M', 'K']);
    expect(container.textContent).toBe('12.35M direct, 58K DoT, 7 Bleed');
  });
});
