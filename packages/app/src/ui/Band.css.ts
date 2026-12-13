import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

const RULE = theme.color.line.default;

/** One of the build screen's bands: a frame split by rules into flush parts, not cards in a card. */
export const band = style({
  minWidth: 0,
  border: `1px solid ${RULE}`,
  borderRadius: theme.radius.lg,
  background: theme.color.surface.panel,
});

/** Its children side by side, or wrapped, with a rule between each and between rows. */
export const ruled = style({ overflow: 'hidden' });

// Each child draws a rule outside its start and top edges, over its neighbour's; the container clips
// those along its own edges, however the children wrap.
globalStyle(`${ruled} > *`, { boxShadow: `-1px 0 0 ${RULE}, 0 -1px 0 ${RULE}` });

/** A part's title: small, muted capitals. */
export const subhead = style({
  margin: 0,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.semibold,
  lineHeight: theme.leading.normal,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
});

/** A subhead in a row of flush cards, as tall as the row: a shot's Pellets, and its Ticks. */
export const rowHead = style([
  subhead,
  {
    display: 'flex',
    flex: 'none',
    alignItems: 'center',
    padding: `0 ${theme.space[4]} 0 ${theme.space[5]}`,
    fontFamily: theme.font.display,
  },
]);

/** One that starts a group of flush cards after others, a rule before it: a shot's Ticks. */
export const groupHead = style([rowHead, { borderLeft: `1px solid ${theme.color.line.strong}` }]);
