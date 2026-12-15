import * as control from '../Control.css';
import { Switch, type SwitchProps } from '../Switch/Switch';
import * as styles from './SwitchField.css';

/** A switch laid out as a field: its label above, and On or Off beside it in the box row. */
export const SwitchField = (props: SwitchProps) => (
  <div className={control.field}>
    <span className={control.label} aria-hidden="true">
      {props.label}
    </span>
    <div className={styles.box}>
      <Switch {...props} isLabelHidden states={props.states ?? { on: 'On', off: 'Off' }} />
    </div>
  </div>
);
