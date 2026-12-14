import { RouterProvider } from 'react-aria-components';
import { Navigate, Route, Routes } from 'react-router';

import { DebugPage } from '@/DebugPage/DebugPage';
import type { Engine } from '@/engine/connectEngine';
import { LandingPage } from '@/landing/LandingPage/LandingPage';
import { BuildScreen } from '@/shell/BuildScreen/BuildScreen';
import { SharedLink } from '@/shell/SharedLink/SharedLink';
import { defined } from '@/ui/props';

import { useApp } from './App.hooks';

export type AppProps = {
  readonly engine: Engine;
};

/**
 * The app's routes, inside a router `main.ts` gives it: the landing page at `/`, the build screen at
 * `/build`, on the weapon the landing page picked, a shared link at `/share`, which opens on the
 * build screen, the debug page at `/debug`, and every other path to `/`. React Aria's links move
 * between them without a reload.
 */
export const App = ({ engine }: AppProps) => {
  const { navigate, useHref, weapon, handleStart } = useApp();
  return (
    <RouterProvider navigate={navigate} useHref={useHref}>
      <Routes>
        <Route
          path="/"
          element={
            <LandingPage
              engine={engine}
              onStart={handleStart}
              onOpen={() => {
                navigate('/build');
              }}
            />
          }
        />
        <Route path="/build" element={<BuildScreen engine={engine} {...defined({ weapon })} />} />
        <Route path="/share" element={<SharedLink engine={engine} />} />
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
