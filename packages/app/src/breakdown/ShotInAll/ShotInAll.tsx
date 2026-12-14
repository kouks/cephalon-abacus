import type { HitTrace } from '@abacus/engine';

import type { AttackWords } from '@/format/attackWords';
import { DamageText } from '@/damage/DamageText/DamageText';
import { DamageTypeIcon } from '@/damage/DamageTypeIcon/DamageTypeIcon';
import type { NameOf } from '@/format/warnings';
import type { shotSummaryOf } from '@/sample/shotSummary';

import * as styles from './ShotInAll.css';
import { useShotInAll } from './ShotInAll.hooks';

export type ShotInAllProps = {
  /** Its pellets' traces. */
  readonly pellets: readonly HitTrace[];
  /** The extra hits it made. */
  readonly extras?: readonly HitTrace[];
  readonly nameOf: NameOf;
  /** The shot in all, as its panel has it: its damage, and each type's, in its colour. */
  readonly summary: ReturnType<typeof shotSummaryOf>;
  /** The weapon's words for its shots and pellets: a melee weapon's swings and hits (ABA-384). */
  readonly words: AttackWords;
};

type InAll = ReturnType<typeof useShotInAll>;

const Dash = () => <span className={styles.none}>–</span>;

/** What the pellets set off: each status, its procs, and the DoT they tick, if they do. */
const SetOff = ({ rows }: { readonly rows: InAll['setOff'] }) => (
  <table className={styles.small} aria-label="Procs and the DoTs they start">
    <thead>
      <tr>
        <th scope="col">Status</th>
        <th scope="col">Tick</th>
        <th scope="col">Ticks</th>
        <th scope="col">In all</th>
      </tr>
    </thead>
    <tbody>
      {rows.map(({ status, procs, ...dot }) => (
        <tr key={status}>
          <th scope="row">
            <DamageText>{status}</DamageText> <span className={styles.procs}>{procs}</span>
          </th>
          <td>{dot.tick ?? <Dash />}</td>
          <td>{dot.ticks ?? <Dash />}</td>
          <td>{dot.all ?? <Dash />}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

/** The shot's damage by type, as a bar and a table. */
const Types = ({ types, label }: Pick<InAll, 'types'> & { readonly label: string }) => (
  <>
    <div className={styles.bar} aria-hidden>
      {types.map(({ id, value, color }) => (
        <span key={id} style={{ width: `${String(value * 100)}%`, background: color }} />
      ))}
    </div>
    <table className={styles.small} aria-label={label}>
      <thead>
        <tr>
          <th scope="col">Type</th>
          <th scope="col">Damage</th>
          <th scope="col">Share</th>
        </tr>
      </thead>
      <tbody>
        {types.map(({ id, label, color, amount, share }) => (
          <tr key={id}>
            <th scope="row">
              <span className={styles.swatch} style={{ background: color }} aria-hidden />
              <DamageTypeIcon type={id} />
              {label}
            </th>
            <td>{amount}</td>
            <td className={styles.share}>{share}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </>
);

/** The enemy and the buffs as the shot fired. */
const Fired = ({ fired, buffs }: Pick<InAll, 'fired' | 'buffs'>) => (
  <>
    <dl className={styles.fired}>
      {fired.map(({ term, value }) => (
        <div key={term} className={styles.term}>
          <dt>{term}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
    {buffs.length > 0 && (
      <ul className={styles.chips} aria-label="Buffs as it fired">
        {buffs.map(({ name, stacks, isMet }) => (
          <li key={name} className={isMet ? styles.met : styles.chip}>
            {name} <span className={styles.stacks}>{stacks}</span>
          </li>
        ))}
      </ul>
    )}
  </>
);

/** The shot in all: its damage, by type, what it set off, the enemy and buffs as it fired, its extra hits. */
export const ShotInAll = (props: ShotInAllProps) => {
  const inAll = useShotInAll(props);
  return (
    <aside className={styles.aside} aria-labelledby={inAll.asideId}>
      <h3 id={inAll.asideId} className={styles.asideHead}>
        The shot in all
      </h3>
      <p className={styles.part}>
        <span className={styles.total}>{inAll.total}</span> {inAll.words}
      </p>
      <section className={styles.part} aria-label="By damage type">
        <h4 className={styles.subhead}>By damage type</h4>
        <Types types={inAll.types} label={inAll.typesLabel} />
      </section>
      {inAll.setOff.length > 0 && (
        <section className={styles.part} aria-label="What it set off">
          <h4 className={styles.subhead}>What it set off</h4>
          <SetOff rows={inAll.setOff} />
        </section>
      )}
      <section className={styles.part} aria-label="As it fired">
        <h4 className={styles.subhead}>As it fired</h4>
        <Fired fired={inAll.fired} buffs={inAll.buffs} />
      </section>
      {inAll.extras.length > 0 && (
        <section className={styles.part} aria-label="Extra hits">
          <h4 className={styles.subhead}>Extra hits</h4>
          <ul className={styles.extras}>
            {inAll.extras.map(([name, damage]) => (
              <li key={name}>
                {name} <span className={styles.share}>{damage}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </aside>
  );
};
