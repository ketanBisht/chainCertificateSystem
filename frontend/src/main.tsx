import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Buffer } from 'buffer'
window.Buffer = window.Buffer || Buffer;
globalThis.Buffer = Buffer;
// @ts-ignore
window.global = window;

import './index.css'
import App from './App.tsx'
import { ToastProvider } from './components/ToastContext'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <App />
    </ToastProvider>
  </StrictMode>,
)
