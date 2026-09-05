import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Outlet, RouterProvider, createBrowserRouter } from 'react-router';

import App from './app';
import { routesSection } from './routes/sections';
import { ErrorBoundary } from './routes/components';

// ----------------------------------------------------------------------
// A deploy that lands while a tab is still open leaves that tab holding
// `index.html` references to JS chunk filenames (content-hashed) that no
// longer exist on the server once the new build overwrites them — the next
// route-level `lazy(() => import(...))` then fails with "Failed to fetch
// dynamically imported module". Vite's client fires this event for exactly
// that case; reload once to pick up the new `index.html` (which points at
// the chunks that actually exist now) instead of leaving the user stuck on
// the raw error screen (routes/components/error-boundary.tsx handles the
// same failure if it surfaces as a route error instead of this event, and
// shares this same guard key).
//
// Guard is load-bearing, not cosmetic: warga open share links (laporan-
// keuangan/laporan-tunggakan-iuran, each its own lazy chunk — routes/
// sections/share.tsx) from WhatsApp on mobile data, where a chunk fetch can
// fail from plain network flakiness, not just a stale deploy. Without this
// guard, EVERY such hiccup forced an immediate unconditional reload — a hard
// reload wipes SuspenseOutlet's `revealed` (in-memory only, "refresh = gate
// again" by design), so a warga who had already entered the RT password saw
// themselves bounced straight back to the password screen just from tapping
// into Keuangan/Iuran on a weak connection — indistinguishable from a real
// auto-logout bug. A second failure right after the one guarded reload means
// something other than staleness (dead deploy, offline, actually broken
// asset) — surface the real error instead of reloading forever.
const CHUNK_RELOAD_GUARD_KEY = 'rtonline.chunk-reload-attempted';
window.addEventListener('vite:preloadError', (event) => {
  if (sessionStorage.getItem(CHUNK_RELOAD_GUARD_KEY)) return; // already tried once — let the error propagate to ErrorBoundary
  event.preventDefault(); // suppress the route error only on the first attempt
  sessionStorage.setItem(CHUNK_RELOAD_GUARD_KEY, '1');
  window.location.reload();
});

// '/info/' -> '/info'; '/' -> '/' (react-router menolak basename kosong).
const BASE_PATH = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

const router = createBrowserRouter([
  {
    Component: () => (
      <App>
        <Outlet />
      </App>
    ),
    errorElement: <ErrorBoundary />,
    children: routesSection,
  },
], { basename: BASE_PATH });

const root = createRoot(document.getElementById('root')!);

root.render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);
