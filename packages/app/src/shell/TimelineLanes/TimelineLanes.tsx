import type { Mark } from '@/graphs/events';
import { LineSeries } from '@/graphs/LineSeries/LineSeries';
import { PlotFrame } from '@/graphs/PlotFrame/PlotFrame';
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

/** A group's name, and how to read its rows. */
const Head = ({ title, words }: { readonly title: string; readonly words: string }) => (
  <div className={styles.head}>
    <h3 className={subhead}>{title}</h3>
    <p className={styles.words}>{words}</p>
  </div>
);

type Shown = ReturnType<typeof useTimelineLanes>;
type Frame = Shown['frame'];

const Weapon = ({ weapon, frame }: Pick<Shown, 'weapon'> & { readonly frame: Frame }) =>
  weapon && (
    <>
      <Head title="Weapon" words={weapon.words} />
      <WeaponLane {...weapon} {...frame} />
    </>
  );

const Buffs = ({ buffs, frame }: Pick<Shown, 'buffs'> & { readonly frame: Frame }) =>
  buffs && (
    <>
      <Head
        title="Buffs"
        words="A band while it is up, its stacks on it, a notch where it is refreshed"
      />
      {buffs.map(({ key, label, spans, notches }) => (
        <UptimeRow key={key} {...{ label, spans, notches }} {...frame} />
      ))}
    </>
  );

const Debuffs = ({ debuffs, frame }: Pick<Shown, 'debuffs'> & { readonly frame: Frame }) =>
  debuffs && (
    <>
      <Head
        title="Enemy debuffs"
        words="A mark where a proc lands, the stacks as steps with their count"
      />
      {debuffs.map(({ key, ...lane }) => (
        <StackLane key={key} {...lane} {...frame} />
      ))}
    </>
  );

const Layers = ({ layers, frame }: Pick<Shown, 'layers'> & { readonly frame: Frame }) =>
  layers && (
    <>
      <Head title="Layers" words="What each layer had left" />
      {layers.map(({ id, label, side, line }) => (
        <PlotFrame key={id} size="lane" label={label} side={side} {...frame}>
          <LineSeries {...line} {...frame} />
        </PlotFrame>
      ))}
    </>
  );

/** The groups on, each under its head: the weapon, its buffs, the statuses on the enemy, its layers. */
export const TimelineLanes = (props: TimelineLanesProps) => {
  const { weapon, buffs, debuffs, layers, frame } = useTimelineLanes(props);
  return (
    <>
      <Weapon weapon={weapon} frame={frame} />
      <Buffs buffs={buffs} frame={frame} />
      <Debuffs debuffs={debuffs} frame={frame} />
      <Layers layers={layers} frame={frame} />
    </>
  );
};
