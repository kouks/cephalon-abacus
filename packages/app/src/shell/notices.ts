import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import type { Reply } from '@/engine/protocol';
import { namesIn } from '@/format/names';
import { listedWarnings } from '@/format/warnings';
import { assumedIn } from '@/results/results';

/** The build's problems, or what the numbers leave out. */
export type Shown = 'problems' | 'leftOut';

type NoticesOptions = {
  readonly shown: Shown | undefined;
  readonly setShown: (shown: Shown | undefined) => void;
  readonly reply: Reply | undefined;
  readonly fight?: SimulationResult | undefined;
  readonly library: Library | undefined;
};

type Listed = Pick<NoticesOptions, 'reply' | 'fight'> & { readonly isLeftOutShown: boolean };

/** The warnings of the kind the dialog shows, and with what is left out, what the numbers assume. */
const listed = ({ reply, fight, isLeftOutShown }: Listed) => {
  if (reply?.status !== 'evaluated') return { warnings: [], assumed: [] };
  const { result } = reply;
  return {
    warnings: listedWarnings(result.warnings)[isLeftOutShown ? 'leftOut' : 'problems'],
    assumed: isLeftOutShown ? assumedIn(result, fight) : [],
  };
};

/**
 * The notices dialog, the warnings it lists, what the numbers assume beside what they leave out,
 * and the buttons that open it on either.
 */
export const noticesOf = ({ shown, setShown, reply, fight, library }: NoticesOptions) => {
  const isLeftOutShown = shown === 'leftOut';
  const { warnings, assumed } = listed({ reply, fight, isLeftOutShown });
  return {
    dialog: {
      isOpen: shown !== undefined,
      title: isLeftOutShown ? 'Left out of the numbers' : 'Check the build',
      onOpenChange: () => {
        setShown(undefined);
      },
    },
    warnings,
    /** Only what is left out has nothing to list when the build reads open assumptions alone. */
    hasWarnings: !isLeftOutShown || warnings.length > 0,
    assumed,
    isLeftOut: isLeftOutShown,
    nameOf: library === undefined ? undefined : namesIn(library),
    handleShowWarnings: () => {
      setShown('problems');
    },
    handleShowLeftOut: () => {
      setShown('leftOut');
    },
  };
};
