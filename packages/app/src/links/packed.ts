import { record, string, unknown } from 'zod';

import type { Library } from '@abacus/data/load/library';
import type { LibraryFile } from '@abacus/data/load/readItems';

import { envelopesOf, filesIn, withModule } from '@/user/userFiles';

import { bitReader, bitWriter } from './bits';
import { idsOf } from './ids';
import { rivenFrom, rivensApart, rivensSchema } from './rivens';
import { readValue, writeValue } from './values';

/** What a packed link starts with. An older one is base64url, which has no dot. */
const MARK = '3.';

const fieldsSchema = record(string(), unknown());

export const isPacked = (hash: string) => hash.startsWith(MARK);

/**
 * A link's fields and the user's items it carries, packed (ABA-617): its rivens as their stats,
 * then the rest as bits, the library's ids as codes and the words links share as numbers.
 */
export const packed = (
  fields: Readonly<Record<string, unknown>>,
  files: readonly LibraryFile[],
  library: Library,
) => {
  const { rivens, rest } = rivensApart(files, library);
  const carried = rest.length === 0 ? {} : { files: envelopesOf(rest) };
  const bits = bitWriter();
  writeValue(
    rivens.map((each) => each.packed),
    { bits, ids: idsOf(library) },
  );
  const ids = idsOf(
    library,
    rivens.map(({ riven }) => riven),
  );
  // Through JSON first, as a link's fields may be undefined, which no packed value is.
  writeValue(JSON.parse(JSON.stringify({ ...fields, ...carried })), { bits, ids });
  return `${MARK}${bits.text()}`;
};

/** The fields a packed link holds, its rivens made again among its files. It throws on any other. */
export const unpacked = (hash: string, library: Library) => {
  const bits = bitReader(hash.slice(MARK.length));
  const rivens = rivensSchema
    .parse(readValue({ bits, ids: idsOf(library) }))
    .map((each) => rivenFrom(each, library));
  const fields = fieldsSchema.parse(readValue({ bits, ids: idsOf(library, rivens) }));
  const carried = filesIn(JSON.stringify(fields['files'] ?? {}));
  const files = rivens.reduce(
    (all, riven) => (riven === undefined ? all : withModule(all, riven)),
    typeof carried === 'string' ? [] : carried,
  );
  return { ...fields, files: envelopesOf(files) };
};
