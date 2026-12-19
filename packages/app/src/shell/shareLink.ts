import { int, object, unknown } from 'zod';

import type { LibraryFile } from '@abacus/data/load/readItems';
import type { Result } from '@abacus/engine';

import type { Graph } from '@/sample/layout';
import { graphsIn } from '@/sample/stored';
import { envelopesOf, filesIn } from '@/user/userFiles';

import { archivedOf, ordered } from './archive';
import type { Builds } from './builds';
import { renumbered } from './compared';
import { comparingIn, comparisonsOf } from './comparisons';
import { asFormatOne, formatTwoOf, rebuilt } from './linkFormat';
import { buildsIn } from './savedBuilds';
import { targetOf, withTarget } from './targets';

/** The engine's API version, which a link records. Typed by the engine's: a new one won't build here. */
export const API_VERSION: Result['apiVersion'] = 5;

/** What a link carries: its builds, target and run settings, its graphs, and the user's items. */
export type Link = {
  readonly apiVersion: number;
  readonly builds: Builds;
  /** None where they couldn't be read: the player's own stay. */
  readonly graphs: readonly Graph[] | undefined;
  /** The user's items its builds use, a riven (ABA-286); none where they couldn't be read. */
  readonly files: readonly LibraryFile[];
};

const linkSchema = object({
  apiVersion: int(),
  builds: unknown(),
  graphs: unknown(),
  files: unknown(),
});

/** A link's files, as an export holds them, or none: a link from before them has none. */
const carriedIn = (files: unknown) => {
  const read = filesIn(JSON.stringify(files ?? {}));
  return typeof read === 'string' ? [] : read;
};

/** The bytes through a compression stream, or out of one. */
const streamed = async (
  bytes: Uint8Array<ArrayBuffer>,
  stream: CompressionStream | DecompressionStream,
) => {
  const writer = stream.writable.getWriter();
  // A damaged link fails the read below; the write's failure is the same one.
  void writer
    .write(bytes)
    .then(() => writer.close())
    .catch(() => undefined);
  return new Uint8Array(await new Response(stream.readable).arrayBuffer());
};

const base64url = (bytes: Uint8Array) =>
  btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');

const bytesOf = (text: string) =>
  Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (char) =>
    char.charCodeAt(0),
  );

/**
 * The build on screen, or on Compare the builds compared (ABA-417), the target and run settings,
 * the graphs and the user's items they use as a link's hash: format 2's JSON, deflated, in
 * base64url (ABA-403).
 */
export const hashOf = async (
  builds: Builds,
  graphs: readonly Graph[],
  files: readonly LibraryFile[] = [],
): Promise<string> => {
  const carried = files.length === 0 ? {} : { files: envelopesOf(files) };
  const json = new TextEncoder().encode(
    JSON.stringify({ ...formatTwoOf(builds, graphs), apiVersion: API_VERSION, ...carried }),
  );
  return base64url(await streamed(json, new CompressionStream('deflate-raw')));
};

/**
 * What a link's hash carries, or nothing where it can't be read: it may be anything. Format 2 is
 * read as format 1, which a link made before it is, and each build gets its modules again.
 */
export const linkOf = async (hash: string): Promise<Link | undefined> => {
  try {
    const bytes = await streamed(
      bytesOf(hash.replace(/^#/, '')),
      new DecompressionStream('deflate-raw'),
    );
    const json: unknown = JSON.parse(new TextDecoder().decode(bytes));
    const link = linkSchema.safeParse(asFormatOne(json));
    const read = link.success ? buildsIn(link.data.builds) : undefined;
    if (!link.success || read === undefined) return undefined;
    const { apiVersion, graphs, files } = link.data;
    const builds = { ...read, builds: read.builds.map(rebuilt) };
    return { apiVersion, builds, graphs: graphsIn(graphs), files: carriedIn(files) };
  } catch {
    return undefined;
  }
};

/** A link's tab on screen, as numbered after the kept ones, or its first build. */
const selectedOf = (carried: Builds, renumbered: Pick<Builds, 'builds' | 'comparisons'>) => {
  const all = [...carried.builds, ...comparisonsOf(carried)];
  const now = [...renumbered.builds, ...comparisonsOf(renumbered)];
  const index = all.findIndex(({ id }) => id === carried.selected);
  return now[index]?.id ?? renumbered.builds[0]?.id ?? carried.selected;
};

/**
 * A link's builds after the kept ones, numbered on from them so none of the player's is lost, its
 * comparison after the kept ones too (ABA-417, ABA-486), its tab on screen, its run settings, and
 * its target as its tabs' own, the player's tabs keeping theirs (ABA-585).
 */
export const besideKept = (kept: Builds | undefined, carried: Builds): Builds => {
  if (kept === undefined) return carried;
  const ids = new Map(carried.builds.map(({ id }, index) => [id, String(kept.nextId + index)]));
  const target = targetOf(carried.shared);
  const builds = carried.builds.map((build) => ({
    target,
    ...build,
    id: ids.get(build.id) ?? build.id,
  }));
  const nextId = kept.nextId + builds.length;
  const comparisons = comparisonsOf(carried).map((each, index) => ({
    target,
    ...each,
    id: `c${String(nextId + index)}`,
    compared: renumbered(comparingIn(carried, each), ids),
  }));
  const all = ordered([...comparisonsOf(kept), ...comparisons], archivedOf(kept));
  return {
    // The player's archive stays theirs; a link carries none (ABA-490).
    builds: ordered([...kept.builds, ...builds], archivedOf(kept)),
    ...(kept.archived !== undefined && { archived: kept.archived }),
    selected: selectedOf(carried, { builds, comparisons }),
    nextId: nextId + comparisons.length,
    shared: withTarget(carried.shared, targetOf(kept.shared)),
    ...(all.length > 0 && { comparisons: all }),
  };
};
