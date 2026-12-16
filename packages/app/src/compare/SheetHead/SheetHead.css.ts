import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing, TOUCH } from '@/ui/Control.css';

import { paint } from '../CompareSheet/CompareSheet.css';

const rule = `1px solid ${theme.color.line.default}`;

/** The heads' cells, their top clear of the 3px bar of a build's colour. */
const cell = {
  padding: `calc(${theme.space[3]} + 2px) ${theme.space[5]} ${theme.space[3]}`,
  textAlign: 'left',
  fontWeight: theme.weight.regular,
} as const;

/**
 * The rail's top: the switch, at the foot of the head, on the raised ground, level with the
 * Baseline radios. Its track keeps to its label's last line, so a label that wraps in a narrow
 * rail grows up from the radios' line, not around it.
 */
export const corner = style({
  ...cell,
  verticalAlign: 'bottom',
  background: theme.color.surface.raised,
});

export const cornerParts = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
});

// The switch's row ends on its last line, which with the 2px over its notes puts the track's middle
// 12px over the cell's padding: the radios' 24px row's; on a phone, their 44px row's, 10px higher.
globalStyle(`${cornerParts} label`, {
  alignItems: 'flex-end',
  '@media': {
    [TOUCH]: { paddingBottom: `calc((${theme.control.lg} - ${theme.space[6]}) / 2)` },
  },
});

/** A build's head: a bar of its colour along the top, ruled off from the column before. */
export const head = style({
  ...cell,
  verticalAlign: 'top',
  borderLeft: rule,
  boxShadow: `inset 0 3px 0 ${paint}`,
});

export const headParts = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  minWidth: 0,
});

/** Its name, the button that opens its tab, in the headings' capitals. */
export const name = style([
  focusRing,
  {
    padding: 0,
    border: 0,
    borderRadius: theme.radius.sm,
    background: 'none',
    color: theme.color.text.primary,
    fontFamily: theme.font.display,
    fontSize: theme.size.lg,
    fontWeight: theme.weight.semibold,
    lineHeight: theme.space[6],
    letterSpacing: theme.tracking.caps,
    textTransform: 'uppercase',
    textAlign: 'left',
    cursor: 'pointer',
    selectors: { '&[data-hovered]': { color: theme.color.accent.text } },
    '@media': { [TOUCH]: { minHeight: theme.control.lg } },
  },
]);

/** Its label, on one line. */
export const label = style({
  display: 'block',
  maxWidth: '100%',
  lineHeight: theme.space[5],
  color: theme.color.text.secondary,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const problem = style({ color: theme.color.feedback.danger, fontSize: theme.size.md });

export const detail = style({
  display: 'block',
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
});

/** The Baseline radio: the browser's own, dark as the page is, in the accent. */
export const radio = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.space[2],
  height: theme.space[6],
  marginTop: `calc(${theme.space[1]} + 2px)`,
  color: theme.color.text.secondary,
  fontSize: theme.size.md,
  cursor: 'pointer',
  '@media': { [TOUCH]: { height: theme.control.lg } },
});

export const radioInput = style({
  width: theme.space[4],
  height: theme.space[4],
  margin: 0,
  colorScheme: 'dark',
  accentColor: theme.color.accent.base,
});
