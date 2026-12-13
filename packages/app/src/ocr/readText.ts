import langUrl from '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url';
import coreUrl from 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url';
import workerUrl from 'tesseract.js/dist/worker.min.js?url';

/** The app's own copies, absolute, as Tesseract's worker (a blob) fetches them. */
const absolute = (url: string) => new URL(url, location.href).href;

// shortcut: tesseract.js 7.0.0 loads a language given as bytes, then starts with the bytes as its
// name; so the hashed file's URL, with a "?", is the folder it adds "/eng.traineddata.gz" to, a
// query the server ignores. Pass `{ code, data }` once that is fixed.
const LANG_PATH = `${absolute(langUrl)}?`;

// shortcut: the SIMD build alone, which every browser since Safari 16.4 runs; serve the other
// cores if an older one must read.
/**
 * The text in an image, read in the browser by Tesseract (ABA-110, decided 6 Dec 2026): the image
 * never leaves the machine, and Tesseract's engine and English data are the app's own files,
 * fetched the first time a screenshot is read.
 */
export const readText = async (image: Blob): Promise<string> => {
  const { createWorker, OEM } = await import('tesseract.js');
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
    return (await Promise.race([worker.recognize(image), failed.promise])).data.text;
  } finally {
    await worker.terminate();
  }
};
