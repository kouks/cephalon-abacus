import type { Role } from '@abacus/data/schema/enemy';
import { VALUE_ORDER } from '@abacus/data/schema/group';
import type { GroupLayout } from '@abacus/engine';

/** Each role's mark around the origin, told apart by its shape: a diamond, a square and a dot. */
export const ROLE_PATHS: Readonly<Record<Role, string>> = {
  eximus: 'M0 -5.6L5.6 0L0 5.6L-5.6 0Z',
  heavy: 'M-4.5 -4.5H4.5V4.5H-4.5Z',
  fodder: 'M-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z',
};

/** What so many of a role are called: "2 Eximus", "5 heavy", "11 others". */
const WORDS: Readonly<Record<Role, (count: number) => string>> = {
  eximus: (count) => `${String(count)} Eximus`,
  heavy: (count) => `${String(count)} heavy`,
  fodder: (count) => `${String(count)} ${count === 1 ? 'other' : 'others'}`,
};

/** A layout's enemies by role, in the order they are taken by value, but the roles it has none of. */
export const makeUpOf = ({ enemies }: GroupLayout) =>
  VALUE_ORDER.map((role) => {
    const count = enemies.filter((enemy) => enemy.role === role).length;
    return { role, count, words: WORDS[role](count) };
  }).filter(({ count }) => count > 0);
