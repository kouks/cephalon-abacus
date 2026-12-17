import type { Module } from '@abacus/data/schema/module';
import type { ShardColour } from '@abacus/data/schema/shard';

import { DamageText } from '@/damage/DamageText/DamageText';

import * as styles from './ShardCard.css';
import { useShardCard } from './ShardCard.hooks';

export type ShardCardProps = {
  /** The shard in the slot. Absent: an empty slot. */
  readonly mod?: Module | undefined;
  /** What an empty slot says: "No shard". */
  readonly emptyLabel: string;
};

type Drawn = { readonly colour: ShardColour; readonly isTauforged: boolean };

/** A long diamond: a lit facet and a shaded one, a lighter edge; a Tauforged one taller, a line inside. */
const Gem = ({ colour, isTauforged }: Drawn) => {
  const foot = isTauforged ? 83 : 55;
  return (
    <svg
      className={styles.crystal}
      viewBox={`0 0 24 ${String(foot + 1)}`}
      height={isTauforged ? 105 : 70}
      aria-hidden="true"
    >
      <path d={`M12 1 1.5 18 12 ${String(foot)}z`} className={styles.lit[colour]} />
      <path d={`M12 1 22.5 18 12 ${String(foot)}z`} className={styles.shade[colour]} />
      <path
        d={`M12 1 22.5 18 12 ${String(foot)} 1.5 18z`}
        fill="none"
        className={styles.edge[colour]}
        strokeWidth={1.25}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {isTauforged && (
        <path
          d="M12 9.5 17 18.5 12 69 7 18.5z"
          fill="none"
          className={styles.inner[colour]}
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  );
};

/** An empty slot's crystal: its outline, dashed. */
const Outline = () => (
  <svg className={styles.crystal} viewBox="0 0 24 56" height={70} aria-hidden="true">
    <path
      d="M12 1 22.5 18 12 55 1.5 18z"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.25}
      strokeDasharray="3 3"
      strokeLinejoin="round"
      vectorEffect="non-scaling-stroke"
    />
  </svg>
);

/**
 * An Archon Shard in its slot, as the Rack design has it (ABA-230): its crystal in its colour standing
 * on a rule, the bonus's value under it, then the bonus, and what more it says.
 */
export const ShardCard = (props: ShardCardProps) => {
  const { colour, isTauforged = false, text } = useShardCard(props);
  return (
    <div className={styles.card}>
      <div className={styles.stand}>
        {colour === undefined ? <Outline /> : <Gem colour={colour} isTauforged={isTauforged} />}
      </div>
      <div className={styles.rule} />
      {colour === undefined ? (
        <div className={styles.empty}>{text.bonus}</div>
      ) : (
        <>
          {text.value !== undefined && <div className={styles.value}>{text.value}</div>}
          <div className={styles.bonus}>
            <DamageText>{text.bonus}</DamageText>
          </div>
          {text.more.map((line) => (
            <div key={line} className={styles.more}>
              <DamageText>{line}</DamageText>
            </div>
          ))}
        </>
      )}
    </div>
  );
};
