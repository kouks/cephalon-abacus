import type { Formed } from '@abacus/data/schema/group';

/** 18 Grineer in a hallway for stories and tests: 2 Eximus, 5 heavies and 11 others. */
export const GROUP: Formed = {
  formation: 'hallway',
  count: 18,
  roster: [
    { id: 'heavy-gunner-eximus', count: 2 },
    { id: 'bombard', share: 0.3 },
    { id: 'lancer', share: 0.7 },
  ],
  targeting: { rule: 'value' },
};
