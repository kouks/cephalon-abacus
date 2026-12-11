import { RouterProvider } from 'react-aria-components';
import { Navigate, Route, Routes, useHref } from 'react-router';

import { DebugPage } from '@/DebugPage/DebugPage';
import type { Engine } from '@/engine/connectEngine';
import { BuildScreen } from '@/shell/BuildScreen/BuildScreen';

import { useApp } from './App.hooks';

export type AppProps = {
  readonly engine: Engine;
};

/**
 * The app's routes, inside a router `main.ts` gives it: the build screen at `/build`, the debug page
 * at `/debug`, and every other path to `/`. React Aria's links move between them without a reload.
 */
export const App = ({ engine }: AppProps) => {
  const { navigate } = useApp();
  return (
    <RouterProvider navigate={navigate} useHref={useHref}>
      <Routes>
        <Route path="/" element={<Navigate to="/build" replace />} />
        <Route path="/build" element={<BuildScreen engine={engine} />} />
        <Route
          path="/debug"
          element={
            <main>
              <h1>Cephalon Abacus</h1>
              <DebugPage engine={engine} />
            </main>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </RouterProvider>
  );
};
