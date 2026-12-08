/**
 * `pnpm data:wiki`: saves the wiki's weapon data modules as raw Lua in `packages/importers/wiki/`,
 * which the importers read, so a refresh is a reviewable diff of the wiki's own source.
 */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

import { WIKI_MODULES, wikiModuleUrl } from './modules';

const folder = path.resolve(import.meta.dirname, '../../wiki');

for (const name of WIKI_MODULES) {
  const response = await fetch(wikiModuleUrl(name), {
    headers: { 'User-Agent': 'cephalon-abacus-importer' },
  });
  if (!response.ok) throw new Error(`${name}: the wiki answered ${String(response.status)}`);
  await writeFile(path.join(folder, `${name}.lua`), await response.text());
  console.log(`Saved Module:Weapons/data/${name}`);
}
