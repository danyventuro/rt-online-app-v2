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
// same failure if it surfaces as a route error instead of this event).
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault(); // stop it from also surfacing as a thrown route error
  window.location.reload();
});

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
]);

const root = createRoot(document.getElementById('root')!);

root.render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);
