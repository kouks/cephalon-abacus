import { theme } from '@/theme/Theme.css';

const COLOURS = Object.values(theme.color.build);

/** A compared build's colour, by the place it took among the six (ABA-404). */
export const buildColour = (colour: number) => COLOURS[colour] ?? theme.color.build.blue;
