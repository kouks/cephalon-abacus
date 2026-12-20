import langUrl from '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url';
import coreUrl from 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url';
import workerUrl from 'tesseract.js/dist/worker.min.js?url';

import { must } from '@abacus/data/assert';

import { inkOf, scaleOf } from './ink';
import { type ReadWord, wordsOf } from './words';

/** The app's own copies, absolute, as Tesseract's worker (a blob) fetches them. */
const absolute = (url: string) => new URL(url, location.href).href;

// shortcut: tesseract.js 7.0.0 loads a language given as bytes, then starts with the bytes as its
// name; so the hashed file's URL, with a "?", is the folder it adds "/eng.traineddata.gz" to, a
// query the server ignores. Pass `{ code, data }` once that is fixed.
const LANG_PATH = `${absolute(langUrl)}?`;

/** The image larger where it is small, its text black on white, as Tesseract reads best. */
const prepared = async (image: Blob): Promise<Blob> => {
  const bitmap = await createImageBitmap(image);
  const scale = scaleOf(bitmap.width, bitmap.height);
  const [width, height] = [bitmap.width, bitmap.height].map((side) => Math.round(side * scale));
  const canvas = new OffscreenCanvas(width ?? 1, height ?? 1);
  const context = must(canvas.getContext('2d'), 'A canvas draws in 2D');
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  // shortcut: on the main thread, about 0.5 s for a 4000 px screenshot; move it to a worker if
  // the page stalls.
  inkOf(pixels.data, pixels.width);
  context.putImageData(pixels, 0, 0);
  return canvas.convertToBlob();
};

// shortcut: the SIMD build alone, which every browser since Safari 16.4 runs; serve the other
// cores if an older one must read.
/**
 * An image read in the browser by Tesseract (ABA-110, decided 6 Dec 2026): the image never leaves
 * the machine, and Tesseract's engine and English data are the app's own files, fetched the first
 * time a screenshot is read. It looks for text scattered over the image, as a card's or the
 * arsenal's is, line by line; with `blocks`, where each word is too.
 */
const recognized = async (image: Blob, blocks: boolean) => {
  const { createWorker, OEM, PSM } = await import('tesseract.js');
  // Tesseract tells its errorHandler where the engine fails, and never settles its promise.
  const failed = Promise.withResolvers<never>();
  const options = {
    workerPath: absolute(workerUrl),
    corePath: absolute(coreUrl),
    langPath: LANG_PATH,
    cacheMethod: 'none',
    errorHandler: (error: unknown) => {
      failed.reject(new Error(String(error)));
    },
  };
  const worker = await Promise.race([createWorker('eng', OEM.LSTM_ONLY, options), failed.promise]);
  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    const read = worker.recognize(await prepared(image), {}, { text: true, blocks });
    return (await Promise.race([read, failed.promise])).data;
  } finally {
    await worker.terminate();
  }
};

/** The text in an image, a line of it to a line. */
export const readText = async (image: Blob): Promise<string> =>
  (await recognized(image, false)).text;

/** Each word in an image, and where it is (ABA-109). */
export const readWords = async (image: Blob): Promise<readonly ReadWord[]> =>
  wordsOf((await recognized(image, true)).blocks);
