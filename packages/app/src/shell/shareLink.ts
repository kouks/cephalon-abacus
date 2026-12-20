import { int, object, unknown } from 'zod';

import type { Library } from '@abacus/data/load/library';
import type { LibraryFile } from '@abacus/data/load/readItems';
import type { Result } from '@abacus/engine';

import { isPacked, packed, unpacked } from '@/links/packed';
import type { Graph } from '@/sample/layout';
import { graphsIn } from '@/sample/stored';
import { filesIn } from '@/user/userFiles';

import { archivedOf, ordered } from './archive';
import { type Build, type Builds, withSlots } from './builds';
import { renumbered } from './compared';
import { comparingIn, comparisonsOf } from './comparisons';
import { asFormatOne, formatTwoOf } from './linkFormat';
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

const bytesOf = (text: string) =>
  Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (char) =>
    char.charCodeAt(0),
  );

/** The JSON of a link made before they were packed (ABA-617): deflated, in base64url. */
const inflated = async (hash: string): Promise<unknown> => {
  const stream = new DecompressionStream('deflate-raw');
  const writer = stream.writable.getWriter();
  // A damaged link fails the read below; the write's failure is the same one.
  void writer
    .write(bytesOf(hash))
    .then(() => writer.close())
    .catch(() => undefined);
  return JSON.parse(await new Response(stream.readable).text());
};

/** What a link is made of. */
type Shared = {
  readonly builds: Builds;
  readonly graphs: readonly Graph[];
  readonly files?: readonly LibraryFile[];
};

/**
 * The build on screen, or on Compare the builds compared (ABA-417), the target and run settings,
 * the graphs and the user's items they use as a link's hash: what format 2 says of them
 * (ABA-403), packed (ABA-617).
 */
export const hashOf = ({ builds, graphs, files }: Shared, library: Library): string =>
  packed({ ...formatTwoOf(builds, graphs), apiVersion: API_VERSION }, files ?? [], library);

/** A build its weapon's name again, and its modules, where a link left them out. */
const rebuilt = (build: Build, library: Library): Build => {
  const name = library.weapons.get(build.build.weaponId)?.name ?? build.name;
  const named = { ...build, name };
  return build.build.modules.length === 0 ? withSlots(named, build.slots) : named;
};

/**
 * What a link's hash carries, or nothing where it can't be read: it may be anything. A packed link
 * and format 2 are read as format 1, which a link made before them is, and each build gets its
 * modules again.
 */
export const linkOf = async (address: string, library: Library): Promise<Link | undefined> => {
  const hash = address.replace(/^#/, '');
  try {
    const json = isPacked(hash) ? unpacked(hash, library) : await inflated(hash);
    const link = linkSchema.safeParse(asFormatOne(json));
    const read = link.success ? buildsIn(link.data.builds) : undefined;
    if (!link.success || read === undefined) return undefined;
    const { apiVersion, graphs, files } = link.data;
    const builds = { ...read, builds: read.builds.map((build) => rebuilt(build, library)) };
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
