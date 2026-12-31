import type { Scenario } from '@abacus/data/schema/scenario';

import { Dialog } from '@/ui/Dialog/Dialog';
import * as control from '@/ui/Control.css';
import { NumberField } from '@/ui/NumberField/NumberField';
import { RadioGroup } from '@/ui/RadioGroup/RadioGroup';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';
import { Select } from '@/ui/Select/Select';

import type { MeleeContext } from '../meleeSetup';
import * as styles from './MeleeDialog.css';
import { useMeleeDialog } from './MeleeDialog.hooks';

export type MeleeDialogProps = {
  readonly build: Scenario['build'];
  /** The share of its hits that land on the head. */
  readonly headshots: number;
  readonly context: MeleeContext;
  /** What the build's tab says, beside the title: "A · Gram Prime". */
  readonly buildName: string;
  readonly isOpen: boolean;
  readonly onOpenChange: (isOpen: boolean) => void;
  /** Each change at once: there is no Save. */
  readonly onChange: (build: Scenario['build']) => void;
  readonly onHeadshotsChange: (headshots: number) => void;
};

type Fields = ReturnType<typeof useMeleeDialog>;

/** The attack: segments for up to five firing modes, a Select for more (a glaive's throws). */
const AttackField = ({ attack: { isSelect, ...attack } }: Pick<Fields, 'attack'>) =>
  isSelect ? (
    <Select {...attack} />
  ) : (
    <div className={control.field}>
      <span className={control.label} aria-hidden="true">
        {attack.label}
      </span>
      <SegmentedControl {...attack} />
    </div>
  );

/**
 * A melee weapon's setup in one place (ABA-383): the stance in its slot, the combo the fight starts at
 * and how many hits land on the head on the left; the attack, the stance's combo where it has a choice of them, and when to heavy
 * attack, on Tennokai too with a Tennokai mod, on the right. Each change applies at once.
 */
export const MeleeDialog = (props: MeleeDialogProps) => {
  const fields = useMeleeDialog(props);
  return (
    <Dialog
      title="Melee"
      detail={props.buildName}
      size="wide"
      isFlush
      isOpen={props.isOpen}
      onOpenChange={props.onOpenChange}
    >
      <div className={styles.columns}>
        <div className={styles.setup}>
          <Select {...fields.stance} />
          <div className={styles.start}>
            <NumberField {...fields.start} />
            <NumberField {...fields.headshots} />
          </div>
        </div>
        <div className={styles.swings}>
          <AttackField attack={fields.attack} />
          {fields.combo !== undefined && <RadioGroup {...fields.combo} />}
          {fields.heavy !== undefined && (
            <div className={styles.heavy}>
              <Select {...fields.heavy} />
              {fields.tennokai !== undefined && <Select {...fields.tennokai} />}
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
};
