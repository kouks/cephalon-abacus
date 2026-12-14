import { assignInlineVars } from '@vanilla-extract/dynamic';

import { theme } from '@/theme/Theme.css';

import { paint } from './CompareSheet/CompareSheet.css';

const COLOURS = Object.values(theme.color.build);

/** A compared build's colour, by the place it took among the six (ABA-404). */
export const buildColour = (colour: number) => COLOURS[colour] ?? theme.color.build.blue;

/** The style that paints a build's marks in its colour. */
export const buildPaint = (colour: number) => assignInlineVars({ [paint]: buildColour(colour) });
