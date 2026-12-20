import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { CAN_HOVER, collapsible, IN_OPEN } from '../CardFrame.css';
import { accent, sub } from '../ModCard/ModCard.css';

/** It grows with its card, so what it adds stays at the foot. */
export const face = style({
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  padding: `${theme.space[2]} ${theme.space[2]} 0`,
  textAlign: 'center',
});

/** A name longer than its card is cut to one line while collapsed; the opened card has it whole. */
export const name = style({
  marginTop: '5px',
  maxWidth: '100%',
  fontFamily: theme.font.display,
  fontSize: theme.size.md,
  fontWeight: theme.weight.semibold,
  lineHeight: theme.leading.snug,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
  '@media': {
    [CAN_HOVER]: {
      selectors: {
        [`${collapsible} &`]: {
          overflow: 'hidden',
          whiteSpace: 'nowrap',
          textOverflow: 'ellipsis',
        },
        [IN_OPEN]: { whiteSpace: 'normal' },
      },
    },
  },
});

/** Folded away with its foot, which keeps a long text off a whole card's edge. */
export const text = style({ display: 'block', paddingBottom: theme.space[2] });

export const line = style({
  display: 'block',
  marginTop: '3px',
  fontSize: theme.size.sm,
  lineHeight: theme.leading.snug,
  color: sub,
});

export const trigger = style({
  display: 'block',
  marginTop: '6px',
  fontSize: theme.size.xs,
  fontWeight: theme.weight.semibold,
  lineHeight: 1.25,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
  color: accent,
});
