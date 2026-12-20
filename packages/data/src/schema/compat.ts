import { z } from 'zod';

import { attackTriggerSchema } from './attack';
import { list, object, positive, slugSchema } from './primitives';
import { compatTagSchema, slotSchema, weaponClassSchema } from './weaponClass';

/** The weapons a module fits: its slots, and any one of each of the rest it names. */
export const compatSchema = object({
  slots: z.array(slotSchema).min(1).readonly(),
  classes: list(weaponClassSchema).exactOptional(),
  tags: list(compatTagSchema).exactOptional(),
  /** The weapon families it fits, by a weapon's `family`: a riven fits its weapon and its variants. */
  families: list(slugSchema).exactOptional(),
  /** The weapons it fits, by id, where its page names fewer than a family: Gilded Truth's Burston Prime. */
  weapons: list(slugSchema).exactOptional(),
  /** The weapons of those it would fit that its page says it doesn't: Split Flights' Lenz. */
  exceptWeapons: list(slugSchema).exactOptional(),
  /** The triggers every attack its weapon fires must have: the Cannonades' semi-auto (their pages). */
  triggers: list(attackTriggerSchema).exactOptional(),
  /** The least base magazine its weapon must have, whatever mods make it: Synth Charge's 6. */
  minMagazine: positive.exactOptional(),
  /** The weapons that take it with a smaller one, as the game lets them: Synth Charge's Kulstar. */
  anyMagazine: list(slugSchema).exactOptional(),
});
