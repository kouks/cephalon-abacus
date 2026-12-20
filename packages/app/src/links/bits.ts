/** Base64url: each character is six bits of a packed link. */
const DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** Numbers written one after another, each in as many bits as it is given. */
export const bitWriter = () => {
  let bits = '';
  const put = (value: number, width: number) => {
    bits += value.toString(2).padStart(width, '0');
  };
  /** A number of any size, usually small: `width` bits at a time, each time saying if more come. */
  const putCount = (value: number, width: number) => {
    const rest = Math.floor(value / 2 ** width);
    put(rest > 0 ? 1 : 0, 1);
    put(value % 2 ** width, width);
    if (rest > 0) putCount(rest, width);
  };
  const text = () =>
    (bits.match(/.{1,6}/g) ?? [])
      .map((six) => DIGITS.charAt(parseInt(six.padEnd(6, '0'), 2)))
      .join('');
  return { put, putCount, text };
};

/** The numbers `bitWriter` wrote, taken in the same order and widths. It throws past the end. */
export const bitReader = (text: string) => {
  const bits = Array.from(text, (char) => {
    const digit = DIGITS.indexOf(char);
    if (digit < 0) throw new Error(`Not a link's character: ${char}`);
    return digit.toString(2).padStart(6, '0');
  }).join('');
  let at = 0;
  const take = (width: number) => {
    if (at + width > bits.length) throw new Error('The link is cut short');
    at += width;
    return parseInt(bits.slice(at - width, at), 2);
  };
  const takeCount = (width: number): number => {
    const hasMore = take(1) === 1;
    const low = take(width);
    return hasMore ? low + takeCount(width) * 2 ** width : low;
  };
  return { take, takeCount };
};

export type BitWriter = ReturnType<typeof bitWriter>;
export type BitReader = ReturnType<typeof bitReader>;
