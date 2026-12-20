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
void bootstrapRemoteStorage().then(renderApp).catch((error: unknown) => {
  rootElement.innerHTML = '';
  const panel = document.createElement('main');
  panel.style.cssText = 'max-width:680px;margin:12vh auto;padding:24px;font:16px/1.7 system-ui;color:#243329;background:#fff;border:1px solid #dce6dc;border-radius:16px';
  const title = document.createElement('h1');
  title.textContent = 'تعذر الاتصال بقاعدة البيانات';
  const message = document.createElement('p');
  message.textContent = error instanceof Error ? error.message : 'تعذر تحميل بيانات الموقع من Supabase.';
  const retry = document.createElement('button');
  retry.textContent = 'إعادة المحاولة';
  retry.style.cssText = 'padding:10px 16px;border:0;border-radius:8px;background:#315c3c;color:#fff;cursor:pointer';
  retry.onclick = () => window.location.reload();
  panel.append(title, message, retry);
  rootElement.append(panel);
});
