import { formatError } from '@abacus/data/load/libraryError';
import { loadLibrary } from '@abacus/data/load/loadLibrary';

import { handleRequest } from './handleRequest';
import { libraryFiles } from './libraryFiles';
import type { Port, Request, Response } from './protocol';
import { userLibraryOf } from './userLibrary';

const loaded = loadLibrary(libraryFiles);
if (!loaded.ok) throw new Error(loaded.errors.map(formatError).join('\n'));

/** The library's items, and the user's once they come (ABA-351). */
let { library } = loaded;

const page: Port<Request, Response> = self;

page.addEventListener('message', ({ data }) => {
  if (data.kind === 'user') {
    const reply = userLibraryOf(libraryFiles, data.files);
    if (reply.status === 'loaded') library = reply.library;
    page.postMessage({ kind: 'user', id: data.id, reply });
    return;
  }
  const onProgress = (done: number, total: number) => {
    page.postMessage({ kind: 'progress', id: data.id, done, total });
  };
  page.postMessage(handleRequest(data, library, onProgress));
});
