import { isLeftOut, sentenceOf } from '@/format/warnings';

import type { NoticesProps } from './Notices';

/** The build's problems first, then what the engine leaves out; the same warning once. */
export const useNotices = ({ warnings, nameOf }: NoticesProps) => {
  const unique = [...new Map(warnings.map((warning) => [JSON.stringify(warning), warning]))];
  const notices = unique.map(([key, warning]) => ({
    key,
    code: warning.code,
    sentence: sentenceOf(warning, nameOf),
    isLeftOut: isLeftOut(warning),
  }));
  return {
    problems: notices.filter((notice) => !notice.isLeftOut),
    leftOut: notices.filter((notice) => notice.isLeftOut),
    isEmpty: notices.length === 0,
  };
};
