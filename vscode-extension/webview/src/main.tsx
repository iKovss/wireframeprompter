import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@wireframeprompter/editor-ui';
import '@wireframeprompter/editor-ui/styles.css';
import { createVsCodeHost } from './vscodeHost';

const host = createVsCodeHost();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App host={host} />
  </StrictMode>,
);
