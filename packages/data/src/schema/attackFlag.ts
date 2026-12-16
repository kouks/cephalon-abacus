import { z } from 'zod';

/** What sets an attack apart, which the engine's rules read and effects filter on (BIBLE §4). */
export const attackFlagSchema = z.enum([
  'canHeadshot',
  'canCrit',
  'isAoE',
  'ignoresGunCO',
  'noFactionMods',
  'mergeMultishotHits',
  /** The weapon reloads after each shot, whatever the magazine holds: a spear throw (ABA-436). */
  'reloadsAfter',
  /** A melee heavy attack or heavy slam: × the combo multiplier, and it spends the combo (BIBLE §12). */
  'heavy',
  /** An Incarnon form's: what its perks filter on. The engine sets it on the form's attacks. */
  'incarnon',
  /** A heavy attack on a Tennokai opportunity, which keeps the combo (BIBLE §12). The engine sets it. */
  'tennokai',
  /** A melee slide attack: what Maiming Strike's critical chance reaches (ABA-502). */
  'slide',
  /** A melee slam or heavy slam: what Seismic Wave's damage reaches (ABA-502). */
  'slam',
  /** A glaive's bounce explosion, which Volatile Rebound's chance sets off (ABA-442). */
  'bounce',
  /** A heavy attack the combo multiplier doesn't reach, though it spends it: Argo & Vel's (ABA-471). */
  'noCombo',
  /** An attack a Warframe augment gives its exalted weapon: Concentrated Arrow's (ABA-529). */
  'augment',
]);
