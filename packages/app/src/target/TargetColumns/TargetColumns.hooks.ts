import { enemyOptions, factionOptions, isTargetKind, TARGET_KINDS } from '../target';
import type { TargetColumnsProps } from './TargetColumns';

const pickOf = (pick: string | undefined) => (pick === undefined ? {} : { pick });
const selectedOf = (selected: string | undefined) => (selected === undefined ? {} : { selected });

/** For one enemy, its faction's column and its enemy's, which lists the faction's once it is picked. */
const enemyLists = ({ library, picks, onChange }: TargetColumnsProps) => {
  const { faction, enemy } = picks;
  const factionName = faction === undefined ? undefined : library.factions.get(faction)?.name;
  const enemyName = enemy === undefined ? undefined : library.enemies.get(enemy)?.name;
  const factionList = {
    id: 'faction',
    title: 'Faction',
    ...pickOf(factionName),
    list: {
      label: 'Factions',
      options: factionOptions(library),
      ...selectedOf(faction),
      onSelect: (id: string) => onChange({ kind: 'enemy', faction: id }),
    },
  };
  const enemyList = {
    id: 'enemy',
    title: 'Enemy',
    ...pickOf(enemyName),
    list: {
      label: 'Enemies',
      options: faction === undefined ? [] : enemyOptions(library, faction),
      ...selectedOf(enemy),
      onSelect: (id: string) => onChange({ ...picks, enemy: id }),
    },
  };
  return [factionList, enemyList];
};

/** The kind's column, and the lists that follow it. */
export const useTargetColumns = (props: TargetColumnsProps) => {
  const { kind } = props.picks;
  const name = TARGET_KINDS.find(({ id }) => id === kind)?.name;
  return {
    kind: {
      column: { id: 'kind', title: 'Target', ...pickOf(name) },
      value: kind ?? null,
      onChange: (id: string) => {
        if (isTargetKind(id)) props.onChange({ kind: id });
      },
    },
    lists: kind === 'enemy' ? enemyLists(props) : [],
  };
};
