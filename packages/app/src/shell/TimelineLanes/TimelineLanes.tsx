import type { Mark } from '@/graphs/events';
import { LineSeries } from '@/graphs/LineSeries/LineSeries';
import { PlotFrame } from '@/graphs/PlotFrame/PlotFrame';
import { ShortNumber } from '@/graphs/ShortNumber/ShortNumber';
import { StackLane } from '@/graphs/StackLane/StackLane';
import { UptimeRow } from '@/graphs/UptimeRow/UptimeRow';
import { WeaponLane } from '@/graphs/WeaponLane/WeaponLane';
import type { Lanes } from '@/sample/reading';
import { subhead } from '@/ui/Band.css';

import * as styles from './TimelineLanes.css';
import { useTimelineLanes } from './TimelineLanes.hooks';

export type TimelineLanesProps = {
  /** The lanes of the groups on. */
  readonly lanes: Lanes;
  readonly start: number;
  readonly end: number;
  readonly marks: readonly Mark[];
};

/** A group's name, and what its rows add up to where it says. */
const Head = ({ title, words }: { readonly title: string; readonly words?: string }) => (
  <div className={styles.head}>
    <h3 className={subhead}>{title}</h3>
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

const Buffs = ({ buffs, frame }: Pick<Shown, 'buffs'> & { readonly frame: Frame }) =>
  buffs && (
    <>
      <Head title="Buffs" />
      {buffs.map(({ key, label, spans, notches }) => (
        <UptimeRow key={key} {...{ label, spans, notches }} {...frame} />
      ))}
    </>
  );

const Debuffs = ({ debuffs, frame }: Pick<Shown, 'debuffs'> & { readonly frame: Frame }) =>
  debuffs && (
    <>
      <Head title="Enemy debuffs" />
      {debuffs.map(({ key, ...lane }) => (
        <StackLane key={key} {...lane} {...frame} />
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

/** The groups on, each under its head: the weapon, its buffs, the statuses on the enemy, its layers. */
export const TimelineLanes = (props: TimelineLanesProps) => {
  const { weapon, combo, tennokai, buffs, debuffs, layers, frame } = useTimelineLanes(props);
  return (
    <>
      <Weapon weapon={weapon} combo={combo} tennokai={tennokai} frame={frame} />
      <Buffs buffs={buffs} frame={frame} />
      <Debuffs debuffs={debuffs} frame={frame} />
      <Layers layers={layers} frame={frame} />
    </>
  );
};
