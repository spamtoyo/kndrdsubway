import '@fontsource/saira/latin-800-italic.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import { mountGame } from './game/game';
const host = document.getElementById('game')!, fail = (e: unknown) => { console.error(e); const l = document.getElementById('loading'); if (l) l.textContent = 'The runners could not be loaded. Check the connection and reload.'; };
try { const game = mountGame(host); if (import.meta.env.DEV) (window as unknown as { __KNR: unknown }).__KNR = game; if (import.meta.hot) import.meta.hot.dispose(() => game.dispose()); game.ready.then(() => document.getElementById('loading')?.remove(), fail); }
catch (e) { console.error(e); document.getElementById('loading')!.textContent = 'This game needs WebGL. Try a recent browser with hardware acceleration on.'; }
