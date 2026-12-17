import type { LibraryFile } from './readItems';

export const DAMAGE_TYPES_FILE = 'damageTypes.json';
export const BUCKETS_FILE = 'buckets.json';
export const FACTIONS_FILE = 'factions.json';
export const SCALING_FILE = 'scaling.json';
export const STATUSES_FILE = 'statuses.json';
/** The riven stats' name parts and coefficients (ABA-342), which only the app reads: not required. */
export const RIVENS_FILE = 'rivens.json';

export const REFERENCE_FILES = [
  DAMAGE_TYPES_FILE,
  BUCKETS_FILE,
  FACTIONS_FILE,
  SCALING_FILE,
  STATUSES_FILE,
];

export const WEAPON_FOLDERS = ['weapons'];
export const MODULE_FOLDERS = ['mods', 'arcanes', 'buffs', 'debuffs', 'shards'];
export const ENEMY_FOLDERS = ['enemies'];
export const STANCE_FOLDERS = ['stances'];
export const SET_FOLDERS = ['sets'];

const ITEM_FOLDERS = [
  ...WEAPON_FOLDERS,
  ...MODULE_FOLDERS,
  ...ENEMY_FOLDERS,
  ...STANCE_FOLDERS,
  ...SET_FOLDERS,
];

const PLACES = [...REFERENCE_FILES, RIVENS_FILE, ...ITEM_FOLDERS];

/** A user's items sit in the library's item folders under it: "user/mods/rivens.json". */
export const USER_FOLDER = 'user';

export const isUserFile = (path: string) => path.startsWith(`${USER_FOLDER}/`);

/** A file's folder, or its name when it is at the top. A user's file has its item folder's. */
const placeOf = ({ path }: LibraryFile) => {
  const [first = '', second = ''] = path.split('/');
  return first === USER_FOLDER && ITEM_FOLDERS.includes(second) ? second : first;
};

export const filesAt = (files: readonly LibraryFile[], places: readonly string[]) =>
  files.filter((file) => places.includes(placeOf(file)));

/** Files the loader has no schema for. */
export const straysIn = (files: readonly LibraryFile[]) =>
  files.filter((file) => !PLACES.includes(placeOf(file)));

export const missingFrom = (files: readonly LibraryFile[]) =>
  REFERENCE_FILES.filter((name) => !files.some(({ path }) => path === name));

export const describePlaces = () => PLACES.join(', ');
