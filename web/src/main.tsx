import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@wireframeprompter/editor-ui';
import '@wireframeprompter/editor-ui/styles.css';
import { createBrowserHost } from './browserHost';
import { registerSW } from 'virtual:pwa-register';

const host = createBrowserHost((document) => {
  window.dispatchEvent(
    new CustomEvent('wireframeprompter-import', { detail: document }),
  );
});

registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App host={host} />
  </StrictMode>,
);
