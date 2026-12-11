import { int, object, unknown } from 'zod';

import type { Result } from '@abacus/engine';

import type { Graph } from '@/sample/layout';
import { graphsIn } from '@/sample/stored';

import { COMPARE } from './buildTabs';
import type { Builds } from './builds';
import { buildsIn } from './savedBuilds';

/** The engine's API version, which a link records. Typed by the engine's: a new one won't build here. */
export const API_VERSION: Result['apiVersion'] = 5;

/** What a link carries: its builds, target and run settings, and its graphs. */
export type Link = {
  readonly apiVersion: number;
  readonly builds: Builds;
  /** None where they couldn't be read: the player's own stay. */
  readonly graphs: readonly Graph[] | undefined;
};

const linkSchema = object({ apiVersion: int(), builds: unknown(), graphs: unknown() });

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

/** The builds and graphs as a link's hash: JSON, deflated, in base64url. */
export const hashOf = async (builds: Builds, graphs: readonly Graph[]): Promise<string> => {
  const json = new TextEncoder().encode(
    JSON.stringify({ apiVersion: API_VERSION, builds, graphs }),
  );
  return base64url(await streamed(json, new CompressionStream('deflate-raw')));
};

/** What a link's hash carries, or nothing where it can't be read: it may be anything. */
export const linkOf = async (hash: string): Promise<Link | undefined> => {
  try {
    const bytes = await streamed(
      bytesOf(hash.replace(/^#/, '')),
      new DecompressionStream('deflate-raw'),
    );
    const link = linkSchema.safeParse(JSON.parse(new TextDecoder().decode(bytes)));
    const builds = link.success ? buildsIn(link.data.builds) : undefined;
    if (!link.success || builds === undefined) return undefined;
    return { apiVersion: link.data.apiVersion, builds, graphs: graphsIn(link.data.graphs) };
  } catch {
    return undefined;
  }
};

/** A link's build on screen, as numbered after the kept ones, or the first of them. */
const selectedOf = (carried: Builds, renumbered: Builds['builds']) => {
  if (carried.selected === COMPARE) return COMPARE;
  const index = carried.builds.findIndex(({ id }) => id === carried.selected);
  return renumbered[index]?.id ?? renumbered[0]?.id ?? COMPARE;
};

/**
 * A link's builds after the kept ones, numbered on from them so none of the player's is lost, its
 * build on screen, and its target and run settings.
 */
export const besideKept = (kept: Builds | undefined, carried: Builds): Builds => {
  if (kept === undefined) return carried;
  const renumbered = carried.builds.map((build, index) => ({
    ...build,
    id: String(kept.nextId + index),
  }));
  return {
    builds: [...kept.builds, ...renumbered],
    selected: selectedOf(carried, renumbered),
    nextId: kept.nextId + renumbered.length,
    shared: carried.shared,
  };
};
