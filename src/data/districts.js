// DISTRICTS — world colours, props and the obstacle mix. Order here is the order you run through.
// sky: [top, middle, horizon] · light/shade multiply every surface · mist is the distance fade.
// tall/low/bar are weighted obstacle names from render/props.js.
// rows: scenery beside the road. `every` metres, `x` from the centre, `pick` a prop (null = gap).
export const DISTRICTS = [
  { id: 'shotengai', name: 'Shotengai', jp: '商店街',
    sky: ['#7FA6B8', '#F3C9A6', '#FBE3CF'], mist: '#F6DDD3', light: '#FFF4E2', mid: '#E9C7B8', shade: '#A98A98', cloud: '#FFF3E8',
    sun: { az: -0.62, el: 0.3, size: 0.07, color: '#FFF6DF' }, stars: 0, glow: 0.55, lift: 0, fog: [34, 150], accent: '#E8899A',
    ground: { road: '#E6D6C6', line: '#C6B0A0', side: '#D3BFB0', extra: '#F2E6DA' },
    tall: { truck: 5, float: 4, vending: 4 }, low: { crates: 5, fence: 2, cat: 3 }, bar: { noren: 6, banner: 3 }, moving: { scooter: 3, keivan: 2 },
    rows: [
      { every: 9.2, x: 6.1, pick: ['shopA', 'shopB', 'shopC', 'shopD'], tints: ['#F2E4D2', '#E9C9B4', '#D9B7A6', '#C9BBA6', '#F0D6CF'] },
      { every: 7.7, x: 5.0, pick: ['vendSide', 'planter', 'bike', null, 'signboard', 'crateStack', null], tints: ['#FFFFFF'] },
      { every: 27.6, x: 5.2, pick: ['pole'], tints: ['#FFFFFF'], side: 1 },
    ],
    over: [ { every: 18.4, pick: ['lanternString', 'arcade', 'lanternString', 'flagString'] } ] },
  { id: 'garden', name: 'Zen Garden', jp: '禅庭',
    sky: ['#6B7FA6', '#E3A6A8', '#F9D2BE'], mist: '#EFC9C6', light: '#FFE9D6', mid: '#D9ACAE', shade: '#8C7793', cloud: '#F9D9CF',
    sun: { az: 0.5, el: 0.17, size: 0.09, color: '#FFE3C2' }, stars: 0, glow: 0.7, lift: 0.04, fog: [30, 145], accent: '#6F7F5C',
    ground: { road: '#F0E6D6', line: '#D3C3AF', side: '#8A986E', extra: '#A6A09D' },
    tall: { truck: 2, float: 3, vending: 2, boulder: 6 }, low: { fence: 6, crates: 1, cat: 3 }, bar: { banner: 4, beam: 3, noren: 1 }, moving: { scooter: 1 },
    rows: [
      { every: 8.5, x: 7.4, pick: ['pine', 'sakura', 'stoneLantern', 'pond', 'sakura', 'pine', 'teahouse'], tints: ['#FFFFFF'] },
      { every: 5.3, x: 5.1, pick: ['moss', 'rocks', null, 'stoneLantern', 'moss', 'bambooRail'], tints: ['#FFFFFF'] },
      { every: 13, x: 14, pick: ['bamboo', 'sakura', 'pine', 'bamboo'], tints: ['#FFFFFF'] },
    ],
    over: [ { every: 96, pick: ['redBridge'] } ] },
  { id: 'touge', name: 'Touge', jp: '峠道',
    sky: ['#161A33', '#39355E', '#8A6484'], mist: '#75597A', light: '#BFC4EE', mid: '#7F7FB0', shade: '#474468', cloud: '#5B4F78',
    sun: { az: 0.42, el: 0.36, size: 0.05, color: '#FBF7F3' }, stars: 1, glow: 1, lift: 0.3, fog: [30, 140], accent: '#C9677A',
    ground: { road: '#6A6780', line: '#F3E9DD', side: '#4C5160', extra: '#565368' },
    tall: { truck: 4, tuner: 6, vending: 1 }, low: { fence: 4, crates: 3, cat: 1 }, bar: { banner: 5, beam: 1 }, moving: { keivan: 4, scooter: 3 },
    rows: [
      { every: 4, x: 4.7, pick: ['guardrail'], tints: ['#FFFFFF'], side: 1 },
      { every: 7, x: 6.4, pick: ['cliff'], tints: ['#FFFFFF'], side: -1 },
      { every: 16, x: 5.0, pick: ['chevron', 'mirror', 'tunerSide'], tints: ['#C9677A', '#E8E1DA', '#6F7F5C', '#8C8FB8'], side: 1, tx: { tunerSide: 6.8 } },
      { every: 24, x: 4.8, pick: ['roadLamp'], tints: ['#FFFFFF'], side: -1 },
      { every: 6.2, x: 9.5, pick: ['cedar', 'cedar', 'sakura', 'cedar'], tints: ['#FFFFFF'] },
    ],
    over: [] },
  { id: 'shrine', name: 'Shrine Steps', jp: '社の石段',
    sky: ['#1C1A38', '#4C3D66', '#B27F97'], mist: '#A07A95', light: '#D6D2F2', mid: '#9A8DB8', shade: '#584F76', cloud: '#7A6286',
    sun: { az: 0.03, el: 0.2, size: 0.2, color: '#FBF0E6' }, stars: 0.7, glow: 1, lift: 0.26, fog: [32, 150], accent: '#F7CDD3',
    ground: { road: '#8F889C', line: '#6E677F', side: '#596052', extra: '#A79FB2' },
    tall: { float: 5, truck: 1, vending: 2, boulder: 3 }, low: { fence: 5, crates: 2, cat: 3 }, bar: { beam: 7, banner: 2, noren: 1 }, moving: { scooter: 1 },
    rows: [
      { every: 8, x: 5.3, pick: ['toro', 'foxfire', 'toro', 'fox'], tints: ['#FFFFFF'] },
      { every: 6.5, x: 8.8, pick: ['cedar', 'sakura', 'cedar', 'cedar'], tints: ['#FFFFFF'] },
      { every: 11, x: 6.6, pick: ['foxfire', null, 'ema'], tints: ['#FFFFFF'] },
    ],
    over: [ { every: 16, pick: ['torii'] } ] },
];
