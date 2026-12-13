/** A word OCR read, and where: its centre, and its line's height, in the image's pixels. */
export type ReadWord = {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly height: number;
};

type Box = { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number };

type Line = {
  readonly bbox: Box;
  readonly words: readonly { readonly text: string; readonly bbox: Box }[];
};

/** Tesseract's blocks, as much of them as says where each word is. */
export type Blocks = readonly {
  readonly paragraphs: readonly { readonly lines: readonly Line[] }[];
}[];

const lineWords = ({ bbox: line, words }: Line): readonly ReadWord[] =>
  words.map(({ text, bbox }) => ({
    text,
    x: (bbox.x0 + bbox.x1) / 2,
    y: (bbox.y0 + bbox.y1) / 2,
    height: line.y1 - line.y0,
  }));

/** Each word Tesseract read, where it is (ABA-109). */
export const wordsOf = (blocks: Blocks | null): readonly ReadWord[] =>
  (blocks ?? []).flatMap(({ paragraphs }) =>
    paragraphs.flatMap(({ lines }) => lines.flatMap(lineWords)),
  );
