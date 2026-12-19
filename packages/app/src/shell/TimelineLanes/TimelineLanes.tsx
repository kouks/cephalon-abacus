import type { ReactNode } from 'react';

import { EnemyLane } from '@/graphs/EnemyLane/EnemyLane';
import type { Mark } from '@/graphs/events';
import { LineSeries } from '@/graphs/LineSeries/LineSeries';
import { PlotFrame } from '@/graphs/PlotFrame/PlotFrame';
import { ShortNumber } from '@/graphs/ShortNumber/ShortNumber';
import { StackLane } from '@/graphs/StackLane/StackLane';
import { UptimeRow } from '@/graphs/UptimeRow/UptimeRow';
import { WeaponLane } from '@/graphs/WeaponLane/WeaponLane';
import type { Lanes } from '@/sample/reading';
import { subhead } from '@/ui/Band.css';
import { Select } from '@/ui/Select/Select';

import * as styles from './TimelineLanes.css';
import { useTimelineLanes } from './TimelineLanes.hooks';

export type TimelineLanesProps = {
  /** The lanes of the groups on. */
  readonly lanes: Lanes;
  readonly start: number;
  readonly end: number;
  readonly marks: readonly Mark[];
  /** Shows the statuses of one enemy of a battle group, or of whoever is the target. */
  readonly onPin?: (enemy: number | undefined) => void;
};

type HeadProps = {
  readonly title: string;
  readonly words?: string | undefined;
  readonly children?: ReactNode;
};

/** A group's name, and what its rows add up to where it says. */
const Head = ({ title, words, children }: HeadProps) => (
  <div className={styles.head}>
    <div className={styles.title}>
      <h3 className={subhead}>{title}</h3>
      {children}
    </div>
    {words !== undefined && <p className={styles.words}>{words}</p>}
  </div>
);

type Shown = ReturnType<typeof useTimelineLanes>;
type Frame = Shown['frame'];

type Lane = NonNullable<Shown['combo']>;

/** A value over the run as a line, what it was at the end beside it: a layer, the combo counter. */
const LineLane = ({ label, side, line, frame }: Lane & { readonly frame: Frame }) => (
  <PlotFrame size="lane" label={label} side={<ShortNumber>{side}</ShortNumber>} {...frame}>
    <LineSeries {...line} {...frame} />
  </PlotFrame>
);

/** The weapon's lane, and under it a melee weapon's combo counter (ABA-385) and Tennokai (ABA-430). */
const Weapon = ({
  weapon,
  combo,
  tennokai,
  frame,
}: Pick<Shown, 'weapon' | 'combo' | 'tennokai'> & { readonly frame: Frame }) =>
  weapon && (
    <>
      <Head title="Weapon" words={weapon.words} />
      <WeaponLane {...weapon} {...frame} />
      {combo && <LineLane {...combo} frame={frame} />}
      {tennokai && <LineLane {...tennokai} frame={frame} />}
    </>
  );

const Enemies = ({ enemies, frame }: Pick<Shown, 'enemies'> & { readonly frame: Frame }) =>
  enemies && (
    <>
      <Head
        title="Enemies"
        words="In the order they died: a line while it lives, a bar while it is the target, its mark where it dies"
      />
      {enemies.map(({ key, ...lane }) => (
        <EnemyLane key={key} {...lane} {...frame} />
      ))}
    </>
  );

const Buffs = ({ buffs, frame }: Pick<Shown, 'buffs'> & { readonly frame: Frame }) =>
  buffs && (
    <>
      <Head title="Buffs" />
      {buffs.map(({ key, label, spans, notches }) => (
        <UptimeRow key={key} {...{ label, spans, notches }} {...frame} />
      ))}
    </>
  );

/** Each status on the enemy; on a group's target, or on the one the Select pins. */
const Debuffs = ({ debuffs }: Pick<Shown, 'debuffs'>) =>
  debuffs && (
    <>
      <Head title="Enemy debuffs" words={debuffs.words}>
        {debuffs.pin && (
          <div className={styles.pin}>
            <Select label="Debuffs on" isLabelHidden size="sm" {...debuffs.pin} />
          </div>
        )}
      </Head>
      {debuffs.lanes.map(({ key, ...lane }) => (
        <StackLane key={key} {...lane} {...debuffs.frame} />
      ))}
    </>
  );

const Layers = ({ layers, frame }: Pick<Shown, 'layers'> & { readonly frame: Frame }) =>
  layers && (
    <>
      <Head title="Layers" words="What each layer had left" />
      {layers.map((lane) => (
        <LineLane key={lane.id} {...lane} frame={frame} />
      ))}
    </>
  );

/** The groups on, each under its head: the weapon, a battle group's enemies, its buffs, the statuses on the enemy, its layers. */
export const TimelineLanes = (props: TimelineLanesProps) => {
  const { weapon, combo, tennokai, enemies, buffs, debuffs, layers, frame } =
    useTimelineLanes(props);
  return (
    <>
      <Weapon weapon={weapon} combo={combo} tennokai={tennokai} frame={frame} />
      <Enemies enemies={enemies} frame={frame} />
      <Buffs buffs={buffs} frame={frame} />
      <Debuffs debuffs={debuffs} />
      <Layers layers={layers} frame={frame} />
    </>
  );
};
