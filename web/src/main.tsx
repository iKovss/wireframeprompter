import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource/fira-code/400.css'
import './index.css'
import App from './App.tsx'
import { registerSW } from 'virtual:pwa-register'

if (!window.acquireVsCodeApi) registerSW({ immediate: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
