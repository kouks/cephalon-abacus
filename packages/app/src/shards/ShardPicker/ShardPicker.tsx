import { Autocomplete, Button, Label, Popover, Select, SelectValue } from 'react-aria-components';

import * as control from '@/ui/Control.css';
import { EmptyState } from '@/ui/EmptyState/EmptyState';
import { Icon } from '@/ui/Icon/Icon';
import { OptionList } from '@/ui/OptionList/OptionList';
import { SearchField } from '@/ui/SearchField/SearchField';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';
import * as select from '@/ui/Select/Select.css';

import { ShardGem } from '../ShardGem/ShardGem';
import { colourName, type Shard, type Strength, STRENGTHS, strengthOf } from '../shardOptions';
import * as styles from './ShardPicker.css';
import { useShardPicker } from './ShardPicker.hooks';

export type ShardPickerProps = {
  /** "Shard 1". */
  readonly label: string;
  /** Every shard there is. */
  readonly shards: readonly Shard[];
  /** The shard in the slot; none in an empty one. */
  readonly value: Shard | undefined;
  /** The strength the list opens on (`startingStrength`). */
  readonly strength: Strength;
  /** A shard's id, or None's, which empties the slot. */
  readonly onChange: (id: string) => void;
};

/** The slot's shard: its gem and colour, its whole name for screen readers; "None" for none. */
const Value = ({ shard }: { readonly shard: Shard | undefined }) =>
  shard === undefined ? (
    'None'
  ) : (
    <>
      <ShardGem colour={shard.shard.colour} isTauforged={strengthOf(shard) === 'tauforged'} />
      <span aria-hidden="true" className={styles.colour}>
        {colourName(shard.shard.colour)}
      </span>
      <span className={control.hidden}>{shard.name}</span>
    </>
  );

/**
 * An Archon Shard's slot (ABA-555): a field of its shard's colour, opening on a search, a switch of
 * strength and a list of that strength's shards by colour, each its bonus and value. The field shows
 * the slot's shard itself, as a shard of the other strength isn't in the list.
 */
export const ShardPicker = (props: ShardPickerProps) => {
  const picker = useShardPicker(props);
  return (
    <Select className={control.field} {...picker.select}>
      <Label className={control.label}>{props.label}</Label>
      <Button className={`${control.focusRing} ${select.trigger.md}`}>
        <SelectValue className={styles.value}>
          <Value shard={props.value} />
        </SelectValue>
        <Icon name="chevronDown" />
      </Button>
      <Popover className={styles.popover} placement="bottom start" offset={4} maxHeight={480}>
        <Autocomplete {...picker.autocomplete}>
          <div className={styles.head}>
            <SearchField label="Find a shard" placeholder="Bonus or colour" autoFocus />
            <SegmentedControl label="Strength" options={STRENGTHS} {...picker.strength} />
          </div>
          <div className={styles.list}>
            <OptionList
              options={picker.options}
              emptyState={<EmptyState title="Nothing found">{picker.emptyText}</EmptyState>}
            />
          </div>
        </Autocomplete>
      </Popover>
    </Select>
  );
};
