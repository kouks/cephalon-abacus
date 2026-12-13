/** Letters alone, in lower case: what OCR reads of a label, without its spaces and stray marks. */
export const lettersOf = (text: string) => text.toLowerCase().replaceAll(/[^a-z]/g, '');

/** How many letters to add, drop or change to make one word the other (Levenshtein): a–z alone. */
const distance = (a: string, b: string) => {
  let row = Array.from({ length: b.length + 1 }, (_, at) => at);
  for (let i = 0; i < a.length; i++) {
    const next = [i + 1];
    for (let j = 0; j < b.length; j++) {
      const change = a.charAt(i) === b.charAt(j) ? 0 : 1;
      next.push(Math.min((row[j + 1] ?? 0) + 1, (next[j] ?? 0) + 1, (row[j] ?? 0) + change));
    }
    row = next;
  }
  return row[b.length] ?? 0;
};

/** OCR misreads a letter in five, at most: a word further off than that is another word. */
const MISREAD = 0.2;

/**
 * The name closest to what was read, by its letters, if it is near enough to be a misreading of it
 * (ABA-109, ABA-110); and whether it was read exactly.
 */
export const closest = <Named extends { readonly name: string }>(
  read: string,
  names: readonly Named[],
): { readonly item: Named; readonly isExact: boolean } | undefined => {
  const letters = lettersOf(read);
  if (letters === '') return undefined;
  const ranked = names
    .map((item) => ({ item, off: distance(letters, lettersOf(item.name)) }))
    .sort((a, b) => a.off - b.off);
  const [best] = ranked;
  if (best === undefined || best.off > Math.max(1, Math.floor(letters.length * MISREAD)))
    return undefined;
  return { item: best.item, isExact: best.off === 0 };
};
