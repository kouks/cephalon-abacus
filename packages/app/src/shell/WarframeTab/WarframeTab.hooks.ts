import type { MouseEvent } from 'react';

import type { ModuleInstance } from '@abacus/data/schema/scenario';

import { warframeStatsOf } from '@/conditions/warframeStats';

import { withPieces, withWarframe } from '../builds';
import { warframeSetsOf, wearing, wornOf } from '../setPieces';
import {
  emptied,
  isShardSlot,
  NONE,
  SHARD_SLOTS,
  WARFRAME_SLOTS,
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
  const gain = gains.get(mod.id);
  return { mod, rank: instance.rank ?? 0, ...(gain !== undefined && { gain }) };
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
 * Each slot, the shards apart: its options, its module at its rank, and its changes; the sets; the
 * stats' fields.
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
      options: warframeOptionsOf(slot, warframe, library),
      value: mod?.id ?? NONE,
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
    slots: WARFRAME_SLOTS.filter((slot) => !isShardSlot(slot)).map(slotOf),
    shards: SHARD_SLOTS.map(slotOf),
    sets: setsOf({ library, build, gains, onChange }),
    stats: statsOf({ library, build, gains, onChange }),
  };
};
