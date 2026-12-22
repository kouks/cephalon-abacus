import { RouterProvider } from 'react-aria-components';
import { Navigate, Route, Routes } from 'react-router';

import { DebugPage } from '@/DebugPage/DebugPage';
import type { Engine } from '@/engine/connectEngine';
import { GuideIndex } from '@/guides/GuideIndex/GuideIndex';
import { GuidePage } from '@/guides/GuidePage/GuidePage';
import { GUIDES } from '@/guides/guides';
import { LandingPage } from '@/landing/LandingPage/LandingPage';
import { BuildScreen } from '@/shell/BuildScreen/BuildScreen';
import { SharedLink } from '@/shell/SharedLink/SharedLink';
import { defined } from '@/ui/props';

import { useApp } from './App.hooks';

export type AppProps = {
  readonly engine: Engine;
};

/** Each guide's route, its page keyed by it, so one guide's state never carries to the next. */
const GUIDE_ROUTES = GUIDES.map((guide) => (
  <Route
    key={guide.slug}
    path={`/guides/${guide.slug}`}
    element={<GuidePage key={guide.slug} guide={guide} />}
  />
));

/**
 * The app's routes, inside a router `main.ts` gives it: the landing page at `/`, the build screen at
 * `/build`, on the weapon the landing page picked, a shared link at `/share`, which opens on the
 * build screen, the debug page at `/debug`, the guides at `/guides` and each at `/guides/<slug>`,
 * and every other path to `/`. React Aria's links move between them without a reload, but to a
 * guide's, which the build serves whole (`useApp`).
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
        <Route path="/guides" element={<GuideIndex />} />
        {GUIDE_ROUTES}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </RouterProvider>
  );
};
