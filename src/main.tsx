import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {LanguageProvider} from './i18n';
import './index.css';
import {setupPwa} from './game/pwa';

setupPwa();

createRoot(document.getElementById('root')!).render(
  <LanguageProvider>
    <App />
  </LanguageProvider>,
);
