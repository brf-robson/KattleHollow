import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {LanguageProvider} from './i18n';
import './index.css';
import {setupPwa} from './game/pwa';

setupPwa();

// index.html already explained that this device can't run the 3D scene (no WebGL 2).
if (!(window as { __kattlehollowUnsupported?: boolean }).__kattlehollowUnsupported) {
  createRoot(document.getElementById('root')!).render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
}
