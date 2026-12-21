import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/ui/tokens.css';
import '@/app/global.css';
import { ScenePreview } from '@/scenes/ScenePreview';

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <ScenePreview />
    </StrictMode>,
  );
}
