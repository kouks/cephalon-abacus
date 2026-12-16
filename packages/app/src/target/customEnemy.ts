import type { Enemy } from '@abacus/data/schema/enemy';

/** A name as an id's slug: "My Lancer" is my-lancer. */
const slugOf = (name: string) =>
  name
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-|-$/g, '');

/** An enemy of the player's own, as its form holds it. */
export type EnemyDraft = {
  readonly name: string;
  readonly faction: string;
  readonly baseLevel: number;
  readonly health: number;
  readonly shields: number;
  readonly armor: number;
  readonly overguard: number;
  /** A fraction: 0.3 takes 30% less. */
  readonly damageReduction: number;
  readonly head: number;
  readonly headcrit: number;
};

export const NEW_ENEMY: EnemyDraft = {
  name: '',
  faction: 'grineer',
  baseLevel: 1,
  health: 500,
  shields: 0,
  armor: 300,
  overguard: 0,
  damageReduction: 0,
  head: 3,
  headcrit: 2,
};

/** Its stats grow as the wiki's level scaling says, along its faction's curves. */
const SOURCE = 'https://wiki.warframe.com/w/Enemy_Level_Scaling';

/** Why a draft can't be saved yet, if it can't. */
export const draftProblem = ({ name, health, damageReduction }: EnemyDraft) => {
  if (slugOf(name) === '') return 'Name the enemy';
  if (!(health > 0)) return 'An enemy needs health';
  return damageReduction < 1 ? undefined : 'Damage reduction must be under 100%';
};

/** The library's version, and the curves its faction's enemies grow along. */
export type DraftContext = { readonly gameVersion: string; readonly scalingProfile: string };

/** The enemy a draft makes: a user item, its head counting as a weak point, as most heads do. */
export const enemyOfDraft = (
  draft: EnemyDraft,
  { gameVersion, scalingProfile }: DraftContext,
): Enemy => ({
  id: `user:${slugOf(draft.name)}`,
  name: draft.name.trim(),
  source: SOURCE,
  gameVersion,
  faction: draft.faction,
  scalingProfile,
  baseLevel: draft.baseLevel,
  baseHealth: draft.health,
  baseShield: draft.shields,
  baseArmor: draft.armor,
  baseOverguard: draft.overguard,
  bodyParts: [
    { id: 'body', multiplier: 1 },
    {
      id: 'head',
      multiplier: draft.head,
      countsAs: ['head', 'weakPoint'],
      headcrit: draft.headcrit,
    },
  ],
  ...(draft.damageReduction > 0 && { damageReduction: draft.damageReduction }),
});

/** The curves a faction's enemies grow along: its first enemy's, or the wiki's default ones. */
export const scalingOf = (enemies: Iterable<Enemy>, faction: string) => {
  for (const enemy of enemies) if (enemy.faction === faction) return enemy.scalingProfile;
  return 'unaffiliated';
};
