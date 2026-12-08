import './lib/devRaf';
import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/calistoga/400.css';
import '@fontsource-variable/dm-sans/wght.css';
import './styles/tokens.css';
import './styles/global.css';
import './styles/hero.css';
import './styles/sections.css';
import './styles/pages.css';
import App from './app/App';
import { asset } from './lib/assets';

// texturas compartilhadas pelo CSS (resolvidas pela base do Vite)
const rootStyle = document.documentElement.style;
rootStyle.setProperty('--paper-tex', 'url(' + asset('assets/tex/paper.webp') + ')');
rootStyle.setProperty('--stroke-tex', 'url(' + asset('assets/tex/stroke-3.webp') + ')');

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
