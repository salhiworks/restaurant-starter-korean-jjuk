/// <reference types="@profitstudio/restaurant-engine/vite-env" />
/// <reference types="vite/client" />
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Black Han Sans (one heavy Korean and Latin display face) sets every name and heading; Gothic A1
// sets what is read at length. Both are OFL. fonts/jjuk-display.woff2 holds the Latin letters and
// the Korean syllables this website uses in one small file; any other syllable the owner types
// comes from the full family (see the top of styles.css), only when it is needed.
import '@fontsource/gothic-a1/latin-500.css';
import '@fontsource/gothic-a1/latin-700.css';
import '@fontsource/gothic-a1/latin-800.css';
import { App } from './App';
import './styles.css';

createRoot(document.getElementById('root') as HTMLElement).render(<StrictMode><App /></StrictMode>);
