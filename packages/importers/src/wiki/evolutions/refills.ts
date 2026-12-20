import type { When } from './conditions';

const REFILL = /^(?:Instant Reload|restore (\d+) rounds? in the magazine from ammo pool)$/i;

const numberIn = (text: string | undefined, name: string, per = 1) =>
  text === undefined ? {} : { [name]: Number(text) / per };

/**
 * Rounds put back in the magazine on a trigger, as likely as its chance (ABA-559). Absent: the
 * sentence isn't of them.
 */
export const refillOf = (body: string, { trigger }: When, chance: string | undefined) => {
  const found = REFILL.exec(body);
  return found === null || trigger === undefined
    ? undefined
    : { trigger, ...numberIn(chance, 'chance', 100), ...numberIn(found[1], 'rounds') };
};
