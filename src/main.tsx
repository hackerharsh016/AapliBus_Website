import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './index.css';

// Register offline service worker (gracefully ignored in unsupported environments)
try {
  registerSW({ immediate: true });
} catch {
  // Ignore SW registration errors in non-browser or native WebView contexts
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
