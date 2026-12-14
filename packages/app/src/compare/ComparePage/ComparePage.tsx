import type { Library } from '@abacus/data/load/library';

import type { Engine } from '@/engine/connectEngine';
import type { Builds } from '@/shell/builds';
import { RunSection } from '@/shell/RunSection/RunSection';
import { Loading } from '@/ui/Loading/Loading';
import { defined } from '@/ui/props';

import { CompareFight } from '../CompareFight/CompareFight';
import { CompareSheet } from '../CompareSheet/CompareSheet';
import { useComparePage } from './ComparePage.hooks';

export type ComparePageProps = {
  readonly engine: Engine;
  readonly library: Library;
  readonly state: Builds;
  readonly onChange: (state: Builds) => void;
  /** How long a change waits, in ms, before the fights run: 2 s. Tests pass less. */
  readonly fightWait?: number;
};

/** The build's warnings and what it leaves out are its own tab's: the sheet has no results bar. */
const NONE = () => undefined;

/**
 * The Compare tab (ABA-408): the target and how the fights run, which every build shares, then the
 * compared builds side by side. Nothing here changes a build; its head opens its tab.
 */
export const ComparePage = (props: ComparePageProps) => {
  const page = useComparePage(props);
  return (
    <>
      <title>Compare – Cephalon Abacus</title>
      {page.scenario === undefined ? (
        <Loading label="Comparing the builds" />
      ) : (
        <RunSection
          library={props.library}
          scenario={page.scenario}
          onChange={page.handleChange}
          onRerun={page.handleRerun}
          onTargetChange={page.handleTarget}
          onShowWarnings={NONE}
          onShowLeftOut={NONE}
          progress={page.progress}
          isFightOutOfDate={page.isFightOutOfDate}
          hasResults={false}
          {...defined({ reply: page.reply })}
        />
      )}
      <CompareSheet
        builds={page.columns}
        menu={{ ...page.menu, onToggle: page.handleToggle }}
        baseline={page.baseline}
        onBaseline={page.handleBaseline}
        onOpen={page.handleOpen}
        fight={
          <CompareFight
            builds={page.fights}
            end={page.scenario?.duration ?? 0}
            isStale={page.isFightStale}
            isOutOfDate={page.isFightOutOfDate}
          />
        }
      />
    </>
  );
};
