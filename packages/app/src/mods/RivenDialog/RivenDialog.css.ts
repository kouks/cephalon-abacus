import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

import { collapsedHeight } from '../CardFrame.css';
import { cardHeight, cardWidth } from '../ModCard/ModCard.css';

/** Where Your rivens goes under the form: where the form and its card no longer fit beside it. */
const NARROW = 'screen and (max-width: 56rem)';

/** The form's pane, and the rail of Your rivens at its right, the body's full height. */
export const layout = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) 249px',
  minHeight: '100%',
  '@media': { [NARROW]: { gridTemplateColumns: 'minmax(0, 1fr)' } },
});

export const main = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[5],
  minWidth: 0,
  padding: theme.space[5],
});

export const rail = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[3],
  padding: theme.space[5],
  borderLeft: `1px solid ${theme.color.line.default}`,
  background: theme.color.surface.raised,
  '@media': {
    [NARROW]: { borderLeft: 0, borderTop: `1px solid ${theme.color.line.default}` },
  },
});

/** Export and Import, of equal widths. */
export const transfer = style({
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: theme.space[2],
});

globalStyle(`${transfer} > *`, { width: '100%' });

export const none = style({ margin: 0, color: theme.color.text.secondary });

/** Each riven collapsed, as the mod picker's are, till hover or keyboard focus opens it. */
export const list = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[3],
  vars: { [collapsedHeight]: '6.25rem' },
});

export const riven = style([
  focusRing,
  {
    position: 'relative',
    width: '13rem',
    borderRadius: theme.radius.card,
    vars: { [cardWidth]: '100%', [cardHeight]: '100%' },
  },
]);

export const errors = style({ display: 'flex', flexDirection: 'column', gap: theme.space[1] });

export const error = style({
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  margin: 0,
  color: theme.color.feedback.danger,
  fontSize: theme.size.md,
});
