/** Why a build's stance swings no combo, or how its combo is timed (BIBLE §12). */
export type StanceWarning =
  | { readonly code: 'unknownStance'; readonly stanceId: string }
  | { readonly code: 'otherClassStance'; readonly stanceId: string; readonly stanceClass: string }
  | { readonly code: 'noStanceCombo'; readonly stanceId: string; readonly combo: string }
  /** A combo with an attack but the normal one, which swings alone (ABA-374). */
  | {
      readonly code: 'comboNeedsNormalAttack';
      readonly stanceId: string;
      readonly attackId: string;
    }
  | { readonly code: 'untimedCombo'; readonly stanceId: string; readonly combo: string }
  | { readonly code: 'approximateComboTime'; readonly stanceId: string; readonly combo: string };
