import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { NativeAuthRelayView } from './components/NativeAuthRelayView';
import './index.css';

const isNativeAuthRelay =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('native_google_auth') === '1';

if (!isNativeAuthRelay) {
  registerSW({ immediate: true });
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    {isNativeAuthRelay ? <NativeAuthRelayView /> : <App />}
  </ErrorBoundary>
);
