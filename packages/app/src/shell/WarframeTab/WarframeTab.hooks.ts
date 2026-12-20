import type { MouseEvent } from 'react';

import type { ModuleInstance } from '@abacus/data/schema/scenario';

import { warframeStatsOf } from '@/conditions/warframeStats';
import { type Shard, shardsOf, startingStrength } from '@/shards/shardOptions';

import { withPieces, withWarframe } from '../builds';
import { warframeSetsOf, wearing, wornOf } from '../setPieces';
import {
  emptied,
  isShardSlot,
  MOD_SLOTS,
  NONE,
  SHARD_SLOTS,
  type WarframeLayout,
  type WarframeSlot,
  warframeOptionsOf,
} from '../warframe';
import type { WarframeTabProps } from './WarframeTab';

const LABELS: Readonly<Record<WarframeSlot, string>> = {
  aura: 'Aura',
  arcane1: 'Arcane 1',
  arcane2: 'Arcane 2',
  shard1: 'Shard 1',
  shard2: 'Shard 2',
  shard3: 'Shard 3',
  shard4: 'Shard 4',
  shard5: 'Shard 5',
};

const emptyOf = (slot: WarframeSlot) => {
  if (isShardSlot(slot)) return 'No shard';
  return slot === 'aura' ? 'No aura' : 'No arcane';
};

/** The module in a slot at its rank, with what it adds where that is known. */
const equippedOf = (
  instance: ModuleInstance | undefined,
  { library, gains }: Pick<WarframeTabProps, 'library' | 'gains'>,
) => {
  const mod = instance === undefined ? undefined : library.modules.get(instance.moduleId);
  if (instance === undefined || mod === undefined) return undefined;
  const gain = gains.byId.get(mod.id);
  const isGainPending = gains.isPending === true;
  return { mod, rank: instance.rank ?? 0, ...(gain !== undefined && { gain }), isGainPending };
};

/** A stepper for each set the Warframe can wear pieces of, up to its pieces (ABA-531). */
const setsOf = ({ library, build, onChange }: WarframeTabProps) => {
  const pieces = build.pieces ?? [];
  return warframeSetsOf(library).map((set) => ({
    key: set.id,
    label: set.name,
    value: wornOf(pieces, set),
    maxValue: set.pieces.length,
    onChange: (count: number) => {
      onChange(withPieces(build, wearing(pieces, set, count)));
    },
  }));
};

/**
 * The shards' slots: every shard, the slot's, and the strength its list opens on, the slot's shard's
 * or the first other slot's (ABA-555).
 */
const shardSlotsOf = (warframe: WarframeLayout, library: WarframeTabProps['library']) => {
  const shards = shardsOf(library);
  const inSlot = (slot: WarframeSlot) => shards.find(({ id }) => id === warframe[slot]?.moduleId);
  const others = SHARD_SLOTS.flatMap((slot) => inSlot(slot) ?? []);
  return SHARD_SLOTS.map((slot) => {
    const value: Shard | undefined = inSlot(slot);
    return { slot, shards, value, strength: startingStrength(value, others) };
  });
};

/** The stats' fields, which write into the build. */
const statsOf = ({ library, build, onChange }: WarframeTabProps) =>
  warframeStatsOf({
    library,
    build: build.build,
    onChange: (next) => {
      onChange({ ...build, build: next });
    },
  });

/**
 * Each slot, the shards apart: its module at its rank, and its changes, an aura's or arcane's options,
 * and a shard's for its picker; the sets; the stats' fields.
 */
export const useWarframeTab = ({ library, build, gains, onChange }: WarframeTabProps) => {
  const warframe = build.warframe ?? {};
  const put = (slot: WarframeSlot, moduleId: string, rank: number) => {
    onChange(withWarframe(build, { ...warframe, [slot]: { moduleId, rank } }));
  };
  const slotOf = (slot: WarframeSlot) => {
    const equipped = equippedOf(warframe[slot], { library, gains });
    const mod = equipped?.mod;
    return {
      slot,
      label: LABELS[slot],
      emptyLabel: emptyOf(slot),
      equipped,
      onChange: (id: string) => {
        if (id === NONE) onChange(withWarframe(build, emptied(warframe, slot)));
        else put(slot, id, library.modules.get(id)?.rank?.max ?? 0);
      },
      handleContextMenu: (event: MouseEvent) => {
        event.preventDefault();
        onChange(withWarframe(build, emptied(warframe, slot)));
      },
      onRankChange: (rank: number) => {
        if (mod !== undefined) put(slot, mod.id, rank);
      },
    };
  };
  return {
    slots: MOD_SLOTS.map((slot) => {
      const each = slotOf(slot);
      const options = warframeOptionsOf(slot, warframe, library);
      const isArcane = slot !== 'aura';
      return { ...each, isArcane, options, value: each.equipped?.mod.id ?? NONE };
    }),
    shards: shardSlotsOf(warframe, library).map((shard) => ({ ...slotOf(shard.slot), ...shard })),
    sets: setsOf({ library, build, gains, onChange }),
    stats: statsOf({ library, build, gains, onChange }),
  };
};
