import { shardTextOf } from '../shardText';
import type { ShardCardProps } from './ShardCard';

/** Its crystal, a Tauforged one taller, and its words; none for an empty slot. */
export const useShardCard = ({ mod, emptyLabel }: ShardCardProps) => {
  const shard = mod?.shard;
  if (mod === undefined || shard === undefined) return { text: { bonus: emptyLabel, more: [] } };
  return {
    colour: shard.colour,
    isTauforged: shard.tauforged === true,
    text: shardTextOf(mod),
  };
};
