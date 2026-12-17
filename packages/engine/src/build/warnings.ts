import type { Trigger } from '@abacus/data/schema/condition';
import type { Layer } from '@abacus/data/schema/damageTypeRule';

import type { EnemyLeftOut, LeftOut } from './leftOut';
import type { StanceWarning } from './stanceWarning';

/** Something about the build that doesn't work as written. The result is still usable. */
export type Warning =
  | { readonly code: 'unknownModule'; readonly moduleId: string }
  | { readonly code: 'duplicateModule'; readonly moduleId: string }
  /** A module that adds the element the build picks, with none picked (Resupply). */
  | { readonly code: 'noElementChosen'; readonly moduleId: string }
  | { readonly code: 'exclusiveGroup'; readonly moduleId: string; readonly keptId: string }
  | {
      readonly code: 'rankAboveMax';
      readonly moduleId: string;
      readonly rank: number;
      readonly max: number;
    }
  | {
      readonly code: 'lockedBucket';
      readonly sourceId: string;
      readonly bucket: string;
      readonly lockedBy: string;
    }
  | {
      readonly code: 'stacksAboveMax';
      readonly sourceId: string;
      readonly trigger: Trigger;
      readonly stacks: number;
      readonly max: number;
    }
  | { readonly code: 'unusedOverride'; readonly sourceId: string; readonly trigger: Trigger }
  | { readonly code: 'unusedElement'; readonly sourceId: string }
  | { readonly code: 'noProgenitor'; readonly weaponId: string }
  | { readonly code: 'unknownAttack'; readonly attackId: string }
  /** A rotation asked of a firing mode that can't swing into a heavy attack (BIBLE §12). */
  | { readonly code: 'noRotation'; readonly attackId: string }
  /** A heavy attack for a melee Incarnon form, on a weapon without one: none (BIBLE §14). */
  | { readonly code: 'noMeleeForm'; readonly weaponId: string }
  /** A zoom level the weapon doesn't have: the hits are as from the hip (ABA-55). */
  | { readonly code: 'unknownZoom'; readonly zoom: number }
  /** A hook the weapon or a module names that the registry lacks (BIBLE §14). */
  | { readonly code: 'unknownHook'; readonly hookId: string }
  | StanceWarning
  | { readonly code: 'unknownPart'; readonly part: string }
  | { readonly code: 'unknownStatus'; readonly status: string }
  /** DoT stacks the scenario put on the enemy of a status whose stacks tick on their own: no pulse. */
  | { readonly code: 'ticksAlone'; readonly status: string }
  | {
      readonly code: 'statusAboveMost';
      readonly status: string;
      readonly stacks: number;
      /** The most the enemy takes: the status's own, or the enemy's cap. */
      readonly most: number;
    }
  | {
      readonly code: 'outOfRange';
      readonly attackId: string;
      readonly range: number;
      readonly distance: number;
    }
  | {
      readonly code: 'missesTarget';
      readonly attackId: string;
      readonly missBy: number;
      /** The widest explosion of the shot, or 0. */
      readonly radius: number;
    }
  | { readonly code: 'missingLayer'; readonly layer: Layer }
  | { readonly code: 'leftOut'; readonly attackId: string; readonly what: LeftOut }
  | { readonly code: 'enemyLeftOut'; readonly enemyId: string; readonly what: EnemyLeftOut };
