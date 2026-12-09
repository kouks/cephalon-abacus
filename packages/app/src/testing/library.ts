import { must } from '@abacus/data/assert';
import { loadLibrary } from '@abacus/data/load/loadLibrary';

import { libraryFiles } from '@/engine/libraryFiles';

/** The library as it was built into the app, for stories and tests: real items, never made up. */
const loaded = loadLibrary(libraryFiles);
if (!loaded.ok) throw new Error('The library is invalid: run `pnpm data:validate`');

export const library = loaded.library;

export const moduleOf = (id: string) => must(library.modules.get(id), `No module "${id}"`);

export const weaponOf = (id: string) => must(library.weapons.get(id), `No weapon "${id}"`);
