import type { Library } from '@abacus/data/load/library';
import type { Enemy } from '@abacus/data/schema/enemy';

import type { Option } from '@/ui/options';

/** The library's own target that rarely dies (ABA-186): a kind of target of its own. */
export const CLEM = 'clem';

/** Clem without armor, which its column's switch moves to (ABA-248). */
export const CLEM_ARMORLESS = 'clem-armorless';

/** The layers Clem's column switches on and off, each a Clem of its own in the library (ABA-500). */
export type ClemLayers = {
  readonly armor: boolean;
  readonly shields: boolean;
  readonly overguard: boolean;
};

/** The Clem with these layers: "clem", "clem-armorless", … "clem-armorless-shielded-overguarded". */
export const clemOf = ({ armor, shields, overguard }: ClemLayers) =>
  [CLEM, !armor && 'armorless', shields && 'shielded', overguard && 'overguarded']
    .filter((part) => part !== false)
    .join('-');

/** The layers a Clem has, by its id. */
export const layersOf = (id: string): ClemLayers => ({
  armor: !id.includes('-armorless'),
  shields: id.includes('-shielded'),
  overguard: id.includes('-overguarded'),
});

const BOTH = [false, true] as const;

const CLEMS = new Set(
  BOTH.flatMap((armor) =>
    BOTH.flatMap((shields) => BOTH.map((overguard) => clemOf({ armor, shields, overguard }))),
  ),
);

export const isClem = (id: string) => CLEMS.has(id);

/** What a target can be: the dialog's first column. */
export const TARGET_KINDS = [
  { id: 'clem', name: 'Clem', description: 'One dummy that rarely dies. Pure DPS.' },
  { id: 'enemy', name: 'One enemy', description: 'Any enemy from the game, at any level.' },
  {
    id: 'group',
    name: 'Battle group',
    description: 'Several enemies at once.',
    disabledReason: 'Coming later: fights against several enemies at once',
  },
  {
    id: 'custom',
    name: 'Custom enemy',
    description: 'Your own stats, saved for reuse.',
    disabledReason: 'Coming next: saving enemies of your own',
  },
] as const;

export type TargetKind = (typeof TARGET_KINDS)[number]['id'];

/** Every faction with an enemy but Clem, in the library's order, with how many enemies it has. */
export const factionOptions = ({ factions, enemies }: Library): readonly Option[] => {
  const counts = new Map<string, number>();
  for (const { id, faction } of enemies.values()) {
    if (!isClem(id)) counts.set(faction, (counts.get(faction) ?? 0) + 1);
  }
  return [...factions.values()].flatMap(({ id, name }) => {
    const count = counts.get(id);
    return count === undefined ? [] : [{ id, label: name, badge: String(count) }];
  });
};

const badgeOf = ({ flags = [] }: Enemy) => {
  if (flags.includes('boss')) return 'Boss';
  return flags.includes('eximus') ? 'Eximus' : undefined;
};

/** A faction's enemies, by name, an Eximus or a boss with its badge. */
export const enemyOptions = ({ enemies }: Library, factionId: string): readonly Option[] =>
  [...enemies.values()]
    .filter(({ faction }) => faction === factionId)
    .map((enemy) => {
      const badge = badgeOf(enemy);
      return { id: enemy.id, label: enemy.name, ...(badge !== undefined && { badge }) };
    })
    .sort((a, b) => a.label.localeCompare(b.label));

/** What the dialog's columns have picked so far. */
export type TargetPicks = {
  readonly kind?: TargetKind;
  readonly faction?: string;
  readonly enemy?: string;
};

export const isTargetKind = (id: string): id is TargetKind =>
  TARGET_KINDS.some((kind) => kind.id === id);
