import { ID_BITS } from './ids';
import { at, COUNT_BITS, type From, id, type Kind, letters, number } from './scalars';
import { text, type To, word, WORD_BITS } from './scalars';
import { KEYS } from './words';

type Fields = Readonly<Record<string, unknown>>;

const isRecord = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * A module as a slot or a list of buffs has it: its id, and a bit for whether it is at its highest
 * rank or has none written. Any other rank, or an ability strength, makes it an object like another.
 */
const module: Kind = {
  write: (value, { bits, ids }) => {
    if (!isRecord(value) || typeof value['moduleId'] !== 'string') return undefined;
    const code = ids.codeOf(value['moduleId']);
    const isHighest = value['rank'] === ids.maxRankOf(value['moduleId']);
    const isWhole = Object.keys(value).length === (isHighest ? 2 : 1);
    if (code === undefined || !isWhole) return undefined;
    return () => {
      bits.put(isHighest ? 1 : 0, 1);
      bits.put(code, ID_BITS);
    };
  },
  read: ({ bits, ids }) => {
    const isHighest = bits.take(1) === 1;
    const moduleId = ids.idAt(bits.take(ID_BITS));
    return isHighest ? { moduleId, rank: ids.maxRankOf(moduleId) } : { moduleId };
  },
};

const list: Kind = {
  write: (value, to) => {
    if (!Array.isArray(value)) return undefined;
    return () => {
      to.bits.putCount(value.length, COUNT_BITS);
      for (const each of value) writeValue(each, to);
    };
  },
  read: (from) => Array.from({ length: from.bits.takeCount(COUNT_BITS) }, () => readValue(from)),
};

const places = new Map(KEYS.map((key, place) => [key, place]));

/** A key is its place from 1, or 0 and then itself. */
const writeKey = (key: string, to: To) => {
  const place = places.get(key);
  to.bits.putCount(place === undefined ? 0 : place + 1, WORD_BITS);
  if (place === undefined) writeValue(key, to);
};

const readKey = (from: From) => {
  const place = from.bits.takeCount(WORD_BITS);
  return String(place === 0 ? readValue(from) : at(KEYS, place - 1));
};

/** A weapon's eight slots: where an object's keys start with them all, as a full build's, they go unwritten. */
const SLOTS = ['0', '1', '2', '3', '4', '5', '6', '7'];

const object: Kind = {
  write: (value, to) => {
    if (!isRecord(value)) return undefined;
    return () => {
      const entries = Object.entries(value);
      const hasSlots = SLOTS.every((slot, place) => entries[place]?.[0] === slot);
      to.bits.put(hasSlots ? 1 : 0, 1);
      const keyed = hasSlots ? entries.slice(SLOTS.length) : entries;
      to.bits.putCount(keyed.length, COUNT_BITS);
      if (hasSlots) for (const slot of SLOTS) writeValue(value[slot], to);
      for (const [key, each] of keyed) {
        writeKey(key, to);
        writeValue(each, to);
      }
    };
  },
  read: (from) => {
    const slots = from.bits.take(1) === 1 ? SLOTS : [];
    const length = from.bits.takeCount(COUNT_BITS);
    return Object.fromEntries<unknown>([
      ...slots.map((slot) => [slot, readValue(from)] as const),
      ...Array.from({ length }, () => [readKey(from), readValue(from)] as const),
    ]);
  },
};

/** The kinds, the first that can writing a value, after its place here in three bits: frozen. */
const KINDS: readonly Kind[] = [word, id, module, number, letters, text, list, object];
const KIND_BITS = 3;

/** Writes a JSON value, which `readValue` reads again with the same library. */
export const writeValue = (value: unknown, to: To): void => {
  for (const [place, kind] of KINDS.entries()) {
    const write = kind.write(value, to);
    if (write === undefined) continue;
    to.bits.put(place, KIND_BITS);
    write();
    return;
  }
  throw new Error(`Not a JSON value: ${typeof value}`);
};

/** Reads the next value, or throws where the bits hold none. */
export const readValue = (from: From): unknown => KINDS[from.bits.take(KIND_BITS)]?.read(from);
