import { EmptyState } from '@/ui/EmptyState/EmptyState';
import { OptionList } from '@/ui/OptionList/OptionList';
import type { Option } from '@/ui/options';
import { SearchField } from '@/ui/SearchField/SearchField';

import * as styles from './SearchList.css';
import { useSearchList } from './SearchList.hooks';

export type SearchListProps = {
  /** What it lists: "Factions". */
  readonly label: string;
  readonly options: readonly Option[];
  readonly selected?: string;
  readonly onSelect: (id: string) => void;
};

/**
 * A list to choose one from, found by name, a step of a walk: a target's faction, then its enemy.
 * It fills its column, edge to edge.
 */
export const SearchList = (props: SearchListProps) => {
  const { search, options, emptyText, handleSearch } = useSearchList(props);
  return (
    <div className={styles.searchList}>
      <div className={styles.search}>
        <SearchField
          label={`Search ${props.label.toLowerCase()}`}
          value={search}
          onChange={handleSearch}
        />
      </div>
      {options.length === 0 ? (
        <div className={styles.empty}>
          <EmptyState title="Nothing found">{emptyText}</EmptyState>
        </div>
      ) : (
        <div className={styles.list}>
          <OptionList
            variant="step"
            label={props.label}
            options={options}
            onSelect={props.onSelect}
            {...(props.selected !== undefined && { selected: props.selected })}
          />
        </div>
      )}
    </div>
  );
};
