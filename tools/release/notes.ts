/** `node tools/release/notes.ts <version>`: that version's CHANGELOG.md entry, for its GitHub release. */
import { readFileSync } from 'node:fs';

import { notesOf } from './changelog.ts';

const [version = ''] = process.argv.slice(2);
const notes = notesOf(readFileSync('CHANGELOG.md', 'utf8'), version);

if (notes === undefined) {
  console.error(`CHANGELOG.md has no entry for ${version}.`);
  process.exitCode = 1;
} else console.log(notes);
