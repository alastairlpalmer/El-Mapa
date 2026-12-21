import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css';
import '@fontsource-variable/caveat/wght.css';
import '@fontsource-variable/fraunces/wght.css';
import '@/ui/tokens.css';
import '@/app/global.css';

const root = document.getElementById('root');
if (!root) throw new Error('Root element #root is missing from index.html');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
