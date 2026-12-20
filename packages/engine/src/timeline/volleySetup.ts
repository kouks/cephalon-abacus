import type { Source } from '@/build/types';

import type { Strike } from './strikes';

/**
 * A volley the firing mode's kills charge (BIBLE §18, ABA-645): its shot and what that sets off, the
 * kills that fill its gauge, and how many enemies within how many metres it fires at.
 */
export type Volley = {
  readonly strikes: readonly Strike[];
  readonly source: Source;
  readonly kills: number;
  readonly targets: number;
  readonly range: number;
};

/** A firing mode's volley, where its weapon has one: the Sepulcrum's missiles. */
export type VolleySetup = { readonly volley?: Volley };

/** The kills toward the volley's gauge since it last fired. Absent: none. */
export type VolleyState = { readonly volleyKills?: number };
