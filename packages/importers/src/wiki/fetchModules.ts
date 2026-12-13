/**
 * `pnpm data:wiki`: saves the wiki's data modules (weapons, mods, arcanes, enemies) as raw Lua in
 * `packages/importers/wiki/`, and the Enemy Body Parts and Riven Mods pages as raw wikitext, which
 * the importers read, so a refresh is a reviewable diff of the wiki's own source.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { SAVED_MODULES, wikiFile, wikiModuleUrl, wikiPage } from './modules';

const folder = path.resolve(import.meta.dirname, '../../wiki');

for (const name of SAVED_MODULES) {
  const response = await fetch(wikiModuleUrl(name), {
    headers: { 'User-Agent': 'cephalon-abacus-importer' },
  });
  if (!response.ok) throw new Error(`${name}: the wiki answered ${String(response.status)}`);
  const file = path.join(folder, wikiFile(name));
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, await response.text());
  console.log(`Saved ${wikiPage(name)}`);
}
