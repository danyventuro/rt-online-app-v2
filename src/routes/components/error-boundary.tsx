import type { Theme, CSSObject } from '@mui/material/styles';

import { useEffect } from 'react';
import { useRouteError, isRouteErrorResponse } from 'react-router';

import GlobalStyles from '@mui/material/GlobalStyles';

// ----------------------------------------------------------------------
// A deploy landing while this tab is open leaves it holding stale JS chunk
// filenames — main.tsx's `vite:preloadError` listener catches the common
// case, this is the fallback for a dynamic import failing some other way
// (also matches main.tsx's own comment on why this happens). Reload once
// (sessionStorage guard, not a counter — a second failure after a fresh
// reload means something else is wrong, not staleness, so it should show
// the real error instead of looping).
const CHUNK_ERROR_RE =
  /Failed to fetch dynamically imported module|Importing a module script failed/;
const RELOAD_GUARD_KEY = 'rtonline.chunk-reload-attempted';

function isChunkLoadError(error: unknown): error is Error {
  return error instanceof Error && CHUNK_ERROR_RE.test(error.message);
}

export function ErrorBoundary() {
  const error = useRouteError();
  const isChunkError = isChunkLoadError(error);
  const alreadyAttempted =
    typeof window !== 'undefined' && Boolean(sessionStorage.getItem(RELOAD_GUARD_KEY));

  useEffect(() => {
    if (!isChunkError) return;
    if (alreadyAttempted) return; // already tried once this session, don't loop
    sessionStorage.setItem(RELOAD_GUARD_KEY, '1');
    window.location.reload();
  }, [isChunkError, alreadyAttempted]);

  if (isChunkError && !alreadyAttempted) return null; // reloading — nothing worth painting

  return (
    <>
      {inputGlobalStyles()}

      <div className={errorBoundaryClasses.root}>
        <div className={errorBoundaryClasses.container}>
          {renderErrorMessage(error, isChunkError)}
          {isChunkError && (
            // Self-contained button string: ErrorBoundary sits at root router level outside
            // I18nProvider to guarantee resilience when providers fail to mount.
            <button
              type="button"
              onClick={() => {
                sessionStorage.removeItem(RELOAD_GUARD_KEY);
                window.location.reload();
              }}
              style={{
                marginTop: 16,
                padding: '8px 16px',
                borderRadius: 6,
                backgroundColor: 'var(--info-color)',
                color: '#000',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 'bold',
                alignSelf: 'flex-start',
              }}
            >
              Muat Ulang Halaman
            </button>
          )}
        </div>
      </div>
    </>
  );
}

// ----------------------------------------------------------------------

function parseStackTrace(stack?: string) {
  if (!stack) return { filePath: null, functionName: null };

  const filePathMatch = stack.match(/\/src\/[^?]+/);
  const functionNameMatch = stack.match(/at (\S+)/);

  return {
    filePath: filePathMatch ? filePathMatch[0] : null,
    functionName: functionNameMatch ? functionNameMatch[1] : null,
  };
}

function renderErrorMessage(error: any, isChunkError?: boolean) {
  if (isChunkError) {
    return (
      <>
        <h1 className={errorBoundaryClasses.title}>Gagal Memuat Halaman</h1>
        <p className={errorBoundaryClasses.message}>
          Koneksi internet terganggu atau modul aplikasi telah diperbarui. Silakan tekan tombol di
          bawah untuk memuat ulang.
        </p>
      </>
    );
  }

  if (isRouteErrorResponse(error)) {
    return (
      <>
        <h1 className={errorBoundaryClasses.title}>
          {error.status}: {error.statusText}
        </h1>
        <p className={errorBoundaryClasses.message}>{error.data}</p>
      </>
    );
  }

  if (error instanceof Error) {
    const { filePath, functionName } = parseStackTrace(error.stack);

    return (
      <>
        <h1 className={errorBoundaryClasses.title}>Unexpected Application Error!</h1>
        <p className={errorBoundaryClasses.message}>
          {error.name}: {error.message}
        </p>
        <pre className={errorBoundaryClasses.details}>{error.stack}</pre>
        {(filePath || functionName) && (
          <p className={errorBoundaryClasses.filePath}>
            {filePath} ({functionName})
          </p>
        )}
      </>
    );
  }

  return <h1 className={errorBoundaryClasses.title}>Unknown Error</h1>;
}

// ----------------------------------------------------------------------

const errorBoundaryClasses = {
  root: 'error-boundary-root',
  container: 'error-boundary-container',
  title: 'error-boundary-title',
  details: 'error-boundary-details',
  message: 'error-boundary-message',
  filePath: 'error-boundary-file-path',
};

const cssVars: CSSObject = {
  '--info-color': '#2dd9da',
  '--warning-color': '#e2aa53',
  '--error-color': '#ff5555',
  '--error-background': '#2a1e1e',
  '--details-background': '#111111',
  '--root-background': '#2c2c2e',
  '--container-background': '#1c1c1e',
  '--font-stack-monospace':
    '"SFMono-Regular", Consolas, "Liberation Mono", Menlo, Courier, monospace',
  '--font-stack-sans':
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol"',
};

const rootStyles = (): CSSObject => ({
  display: 'flex',
  flex: '1 1 auto',
  alignItems: 'center',
  padding: '10vh 15px 0',
  flexDirection: 'column',
  fontFamily: 'var(--font-stack-sans)',
});

const contentStyles = (): CSSObject => ({
  gap: 24,
  padding: 20,
  width: '100%',
  maxWidth: 960,
  display: 'flex',
  borderRadius: 8,
  flexDirection: 'column',
  backgroundColor: 'var(--container-background)',
});

const titleStyles = (theme: Theme): CSSObject => ({
  margin: 0,
  lineHeight: 1.2,
  fontSize: theme.typography.pxToRem(20),
  fontWeight: theme.typography.fontWeightBold,
});

const messageStyles = (theme: Theme): CSSObject => ({
  margin: 0,
  lineHeight: 1.5,
  padding: '12px 16px',
  whiteSpace: 'pre-wrap',
  color: 'var(--error-color)',
  fontSize: theme.typography.pxToRem(14),
  fontFamily: 'var(--font-stack-monospace)',
  backgroundColor: 'var(--error-background)',
  borderLeft: '2px solid var(--error-color)',
  fontWeight: theme.typography.fontWeightBold,
});

const detailsStyles = (): CSSObject => ({
  margin: 0,
  padding: 16,
  lineHeight: 1.5,
  overflow: 'auto',
  borderRadius: 'inherit',
  color: 'var(--warning-color)',
  backgroundColor: 'var(--details-background)',
});

const filePathStyles = (): CSSObject => ({
  marginTop: 0,
  color: 'var(--info-color)',
});

const inputGlobalStyles = () => (
  <GlobalStyles
    styles={(theme) => ({
      body: {
        ...cssVars,
        margin: 0,
        color: 'white',
        backgroundColor: 'var(--root-background)',
        [`& .${errorBoundaryClasses.root}`]: rootStyles(),
        [`& .${errorBoundaryClasses.container}`]: contentStyles(),
        [`& .${errorBoundaryClasses.title}`]: titleStyles(theme),
        [`& .${errorBoundaryClasses.message}`]: messageStyles(theme),
        [`& .${errorBoundaryClasses.filePath}`]: filePathStyles(),
        [`& .${errorBoundaryClasses.details}`]: detailsStyles(),
      },
    })}
  />
);
