import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Safety shim for restricted environments (like certain iFrames)
// where window.fetch might have a read-only getter.
if (typeof window !== 'undefined') {
  // If global is not defined, map it to window
  if (typeof (window as any).global === 'undefined') {
    (window as any).global = window;
  }
  
  // Try to make fetch writable or provide a no-op setter if it's currently a getter-only property
  try {
    const fetchDescriptor = Object.getOwnPropertyDescriptor(window, 'fetch');
    if (fetchDescriptor && fetchDescriptor.configurable) {
      const originalFetch = window.fetch;
      Object.defineProperty(window, 'fetch', {
        get: () => originalFetch,
        set: () => {
          console.warn("Strategy Platform: Intercepted attempt to redefine window.fetch.");
        },
        configurable: true,
        enumerable: true
      });
    }
  } catch (e) {
    // Fallback if defineProperty fails
    console.warn("Strategy Platform: Environment restriction detected. External libraries attempting to patch fetch may fail.");
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
