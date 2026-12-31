import type { ProcContext } from './registry';

/** The statuses Harmony's heavy attacks collapse (its wiki page): Blast isn't among them. */
const COLLAPSED = ['bleed', 'ignite', 'poison', 'tesla-chain', 'gas-cloud'];

/**
 * Harmony (its page, ABA-660): a heavy attack deals every tick left of these statuses on the enemy
 * at once, those it has just inflicted too, and ends their stacks.
 * shortcut: the cap Update 37 put on it is left out, as no source gives its number.
 */
export const harmony = ({ attackTags }: Pick<ProcContext, 'attackTags'>): readonly string[] =>
  attackTags.has('heavy') ? COLLAPSED : [];
