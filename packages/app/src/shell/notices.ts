import type { Library } from '@abacus/data/load/library';

import type { Reply } from '@/engine/protocol';
import { namesIn } from '@/format/names';
import { isLeftOut } from '@/format/warnings';

/** The build's problems, or what the numbers leave out. */
export type Shown = 'problems' | 'leftOut';

type NoticesOptions = {
  readonly shown: Shown | undefined;
  readonly setShown: (shown: Shown | undefined) => void;
  readonly reply: Reply | undefined;
  readonly library: Library | undefined;
};

/** The notices dialog, the warnings it lists, and the buttons that open it on either. */
export const noticesOf = ({ shown, setShown, reply, library }: NoticesOptions) => {
  const warnings = reply?.status === 'evaluated' ? reply.result.warnings : [];
  return {
    dialog: {
      isOpen: shown !== undefined,
      title: shown === 'leftOut' ? 'Left out of the numbers' : 'Check the build',
      onOpenChange: () => {
        setShown(undefined);
      },
    },
    warnings: warnings.filter((warning) => isLeftOut(warning) === (shown === 'leftOut')),
    nameOf: library === undefined ? undefined : namesIn(library),
    handleShowWarnings: () => {
      setShown('problems');
    },
    handleShowLeftOut: () => {
      setShown('leftOut');
    },
  };
};
