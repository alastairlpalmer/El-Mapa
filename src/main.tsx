import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { ErrorBoundary } from '@/app/ErrorBoundary';
import { reloadWhenOutdated, watchForNewVersion } from '@/app/outdated';
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css';
import '@fontsource-variable/caveat/wght.css';
import '@fontsource-variable/fraunces/wght.css';
import '@fontsource-variable/oxanium/wght.css';
import '@/ui/tokens.css';
import '@/app/global.css';

const root = document.getElementById('root');
if (!root) throw new Error('Root element #root is missing from index.html');

reloadWhenOutdated();
watchForNewVersion();

createRoot(root).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
