import { DebugPage } from '@/DebugPage/DebugPage';
import type { Engine } from '@/engine/connectEngine';
import { BuildScreen } from '@/shell/BuildScreen/BuildScreen';

export type AppProps = {
  readonly engine: Engine;
  /** The page's path: `/debug` is the debug page, anything else the build screen. */
  readonly path: string;
};

export const App = ({ engine, path }: AppProps) =>
  path === '/debug' ? (
    <main>
      <h1>Cephalon Abacus</h1>
      <DebugPage engine={engine} />
    </main>
  ) : (
    <BuildScreen engine={engine} />
  );
