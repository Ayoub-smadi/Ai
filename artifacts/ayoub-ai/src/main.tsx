import { bootstrapRemoteStorage } from './lib/remote-storage';
import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from '@/components/error-boundary';
import App from './App';
import './index.css';
const rootElement = document.getElementById('root')!;
function renderApp() {
  createRoot(rootElement, {
    onCaughtError: (error, errorInfo) => console.error(error, errorInfo.componentStack),
  }).render(<ErrorBoundary><App /></ErrorBoundary>);
}
const storageBootstrap = bootstrapRemoteStorage();
const renderFallback = new Promise<void>((resolve) => window.setTimeout(resolve, 2500));
void Promise.race([storageBootstrap, renderFallback]).then(renderApp).catch((error: unknown) => {
  console.error('Remote storage bootstrap failed; rendering the application without remote data.', error);
  renderApp();
});
