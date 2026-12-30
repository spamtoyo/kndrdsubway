// BRAND — name, logo, colours, type and every on-screen word. Change this file to re-skin the game.
export const COLORS = {
  ink: '#1A1A1A', 'ink-soft': '#3D3D3D', cream: '#FBF7F3', paper: '#FFFFFF', line: '#E8E1DA',
  sakura: '#E8899A', 'sakura-light': '#F7CDD3', 'sakura-dark': '#C9677A', 'sakura-text': '#A8485C',
  moss: '#6F7F5C', gold: '#C6A15B', hanko: '#B83A32',
};
export const TYPE = {
  display: "'Saira', 'Arial Narrow', sans-serif",
  ui: "'Inter', system-ui, sans-serif",
  jp: "'Noto Sans JP', 'Hiragino Sans', 'Yu Gothic', sans-serif",
};
export function applyBrand(root = document.documentElement) {
  for (const [k, v] of Object.entries(COLORS)) root.style.setProperty('--' + k, v);
  for (const [k, v] of Object.entries(TYPE)) root.style.setProperty('--f-' + k, v);
}

/* ---------- logo ---------- */
// One five-petal sakura, centred on 0,0. Used by the logo, the bond meter and the coins.
export const PETAL = 'M0-3C-7-9-10-19-5.5-27L0-22.5 5.5-27C10-19 7-9 0-3Z';
export const blossom = (fill, extra = '') => [0, 72, 144, 216, 288].map(a => `<path d="${PETAL}" transform="rotate(${a})" fill="${fill}" ${extra}/>`).join('');
const L = {
  K: 'M0 0h8v15l9.5-15h9.5l-12 19 12.5 21h-9.8l-8-14.4-2.2 3.2v11.2h-8z',
  N: 'M0 0h8l11 24v-24h7.5v40h-8l-10.5-23v23h-8z',
  D: 'M0 0h13q14 0 14 14v12q0 14-14 14h-13zM8 7.5v25h4.5q6.5 0 6.5-7v-11q0-7-6.5-7z',
  R: 'M0 0h15q11.5 0 11.5 12 0 8.5-6 11l7 17h-8.6l-6-15.5h-4.9v15.5h-8zM8 7v11h5.5q5 0 5-5.5t-5-5.5z',
};
export const wordmark = (fill) => [...'KNDRD'].map((c, i) => `<path fill-rule="evenodd" d="${L[c]}" transform="translate(${i * 30.5} 0)" fill="${fill}"/>`).join('');
const NAKA = 'M6 1L1 10M4 7V20M8 6H19V14H8ZM13.5 1V20', MA = 'M1 1V20M1 1H8V8H1M1 4.5H8M19 1V20M19 1H12V8H19M12 4.5H19M6 11H14V19H6ZM6 15H14';
export const SHIELD = 'M100 5C134 5 165 9 193 19C196 96 176 172 100 235C24 172 4 96 7 19C35 9 66 5 100 5Z';
const C = COLORS;
export const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" width="200" height="240" role="img" aria-label="KNDRD">
<path d="${SHIELD}" fill="${C.ink}"/>
<path d="${SHIELD}" fill="${C.sakura}" transform="translate(100 112) scale(.915) translate(-100 -112)"/>
<path d="${SHIELD}" fill="${C.cream}" transform="translate(100 112) scale(.875) translate(-100 -112)"/>
<g transform="translate(100 56) scale(.98)">${blossom(C.sakura, `stroke="${C.ink}" stroke-width="2.2" stroke-linejoin="round"`)}<circle r="3.6" fill="${C.ink}"/></g>
<g transform="translate(31 90) skewX(-12) translate(5.5 0) scale(.955 1)"><g stroke="${C.cream}" stroke-width="5" stroke-linejoin="round">${wordmark(C.ink)}</g>${wordmark(C.ink)}</g>
<path d="M36 139L150 139 148 143.5 40 142ZM47 149L138 149 136 153.5 51 152ZM58 159L126 159 124 163 62 161.6Z" fill="${C.sakura}"/>
<g fill="none" stroke="${C.ink}" stroke-width="2.5" stroke-linecap="square"><path d="${NAKA}" transform="translate(78 171)"/><path d="${MA}" transform="translate(102 171)"/></g></svg>`;

/* ---------- words ---------- */
export const WORDS = {
  title: 'KNDRD: Nakama Run', gameName: 'NAKAMA RUN', watermark: '仲間',
  start: 'RUN TOGETHER', startHint: 'press any key or tap',
  nav: { crew: 'Crew', shop: 'Shop', binder: 'Binder', stamps: 'Stamp Card', sound: 'Sound' },
  on: 'on', off: 'off',
  wallet: { coins: 'mon coins', omamori: 'omamori', daruma: 'daruma' },
  hud: { best: 'best', pause: 'Pause', link: 'Kindred Link', linkReady: 'Link up', linkKey: 'E', daruma: 'Daruma', darumaKey: 'space', coins: 'coins' },
  hints: {
    lane: ['← →', 'swipe', 'change lane'], jump: ['↑', 'swipe up', 'jump'], slide: ['↓', 'swipe down', 'slide'],
    link: ['E', 'tap the blossom', 'take hands'], daruma: ['space', 'double tap', 'roll out a daruma'], plank: ['', '', 'run up the plank'],
  },
  toast: { koi: 'Koi Glider', geta: 'Spring Geta', paw: 'Lucky Paw', foil: 'Foil Rush', daruma: 'Daruma', link: 'Kindred Link', card: 'Holo card found', near: 'Close one', saved: 'Daruma took it', stumble: 'The Sumi is close', mission: 'Stamped' },
  pause: { title: 'Catch your breath', jp: '一休み', resume: 'Keep running', home: 'Leave the run', sound: 'Sound' },
  rescue: { title: 'Take my hand', jp: '手を取って', use: n => `Use ${n} omamori`, have: n => `You have ${n}`, none: 'No omamori left', let: 'Let go' },
  results: { title: 'Run card', best: 'PERSONAL BEST', bestJp: '自己ベスト', score: 'Score', distance: 'Distance', district: 'Reached', coins: 'Coins', link: 'Best link', card: 'Card found', again: 'Run it back', shop: 'Shop', home: 'Home', noLink: 'no link yet', linkCoins: n => `${n} coins`, noCard: 'none this time' },
  stamps: { title: 'Stamp card', jp: '御朱印帳', reward: 'Fill the card for a permanent multiplier', now: m => `Multiplier ×${m}`, cardNo: n => `Card ${n}`, done: '済', full: 'Card complete', fullText: m => `Multiplier is now ×${m}` },
  board: { title: 'This week’s crew', jp: '今週の仲間', you: 'You', note: 'Sample crew. Scores stay on this device.', run: 'Who runs', lead: 'Leads', partner: 'Partner', setLead: 'Set as lead', setPartner: 'Set as partner' },
  binder: { title: 'Binder', jp: '札帳', found: (n, t) => `${n} of ${t} found`, hint: 'Cards are found on the road or earned with full stamp cards.', page: (n, t) => `Page ${n} of ${t}`, prev: 'Previous page', next: 'Next page', unknown: 'Not found yet', rar: ['', 'Paper', 'Foil', 'Full holo'] },
  shop: { title: 'Shop', jp: '商店', crew: 'Crew', charms: 'Charms', upgrades: 'Upgrades', refill: 'Daruma refill', refillText: 'One more to roll beside you.', own: n => `You carry ${n}`, buy: 'Buy', owned: 'Owned', use: 'Use', using: 'In use', max: 'Full', level: (n, s) => `Level ${n} of 5 · ${s} s`, poor: 'Not enough coins yet', free: 'With you from the start' },
  close: 'Close', back: 'Back',
};
