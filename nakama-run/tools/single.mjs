// Builds the game into one self-contained HTML file for hosts that only take a single page.
import { mkdirSync, writeFileSync } from 'node:fs';
import { build } from 'vite';
const r = await build({ logLevel: 'error', build: { write: false, assetsInlineLimit: 1e8, cssCodeSplit: false, modulePreload: false, rolldownOptions: { output: { codeSplitting: false } } } }), out = (Array.isArray(r) ? r[0] : r).output, js = out.filter((o) => o.type === 'chunk'), css = out.filter((o) => o.fileName.endsWith('.css')), page = out.find((o) => o.fileName === 'index.html');
if (js.length !== 1) throw new Error(`expected one script, got ${js.length}`);
let html = String(page.source).replace(/<script type="module"[^>]*><\/script>/g, '').replace(/<link rel="stylesheet"[^>]*>/g, '');
html = html.replace('</head>', () => `<style>${css.map((c) => c.source).join('\n')}</style>\n</head>`).replace('</body>', () => `<script type="module">${js[0].code.replace(/<\/script/gi, '<\\/script')}</script>\n</body>`);
mkdirSync('dist-single', { recursive: true }); writeFileSync('dist-single/index.html', html); console.log(`dist-single/index.html ${(html.length / 1048576).toFixed(1)} MB`);
