import {
  Label,
  Slider as AriaSlider,
  SliderFill,
  SliderOutput,
  SliderThumb,
  SliderTrack,
} from 'react-aria-components';

import type { Unit } from '@/format/units';

import * as control from '../Control.css';
import type { FieldProps } from '../field';
import * as styles from './Slider.css';
import { useSlider } from './Slider.hooks';

export type SliderProps = Omit<FieldProps, 'errorMessage'> & {
  readonly value?: number;
  readonly defaultValue?: number;
  readonly onChange?: (value: number) => void;
  readonly minValue: number;
  readonly maxValue: number;
  readonly step?: number;
  readonly unit?: Unit;
};

/** A number in a range, its value always shown: ability strength, distance to the target. */
export const Slider = (props: SliderProps) => {
  const { slider, thumb, note, noteId, format } = useSlider(props);
  return (
    <AriaSlider className={styles.root} {...slider}>
      <Label className={control.label}>{props.label}</Label>
      <SliderOutput className={styles.output}>
        {({ state }) => format(state.getThumbValue(0))}
      </SliderOutput>
      <SliderTrack className={styles.track}>
        <SliderFill className={styles.fill} />
        <SliderThumb className={styles.thumb} {...thumb} />
      </SliderTrack>
      {note !== undefined && (
        <span id={noteId} className={`${control.description} ${styles.notes}`}>
          {note}
        </span>
      )}
    </AriaSlider>
  );
};
