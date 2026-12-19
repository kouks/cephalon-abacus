import type { Formation } from '@abacus/data/schema/group';

/** The formations a battle group can stand in, as the target dialog lists them. */
export const FORMATION_ROWS: readonly {
  readonly id: Formation;
  readonly name: string;
  readonly description: string;
}[] = [
  { id: 'hallway', name: 'Hallway', description: 'Two abreast, down a corridor' },
  { id: 'spread', name: 'Spread out', description: 'An open room' },
  { id: 'packs', name: 'Packs', description: 'Packs of about 4, set apart' },
  { id: 'huddle', name: 'Huddle', description: 'A tight blob' },
  { id: 'single-file', name: 'Single file', description: 'One behind another' },
];

export const formationName = (id: Formation) =>
  FORMATION_ROWS.find((row) => row.id === id)?.name ?? id;
