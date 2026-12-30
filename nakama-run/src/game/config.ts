// All tuning values, palette, dimensions and district definitions. Metres, seconds, world up +Y, forward -Z.
export const TICK = 1 / 60;
export const PALETTE = {
  ink: '#1A1A1A', inkSoft: '#3D3D3D', cream: '#FBF7F3', white: '#FFFFFF', line: '#E8E1DA',
  sakura: '#E8899A', sakuraPale: '#F7CDD3', sakuraDark: '#C9677A', moss: '#6F7F5C', gold: '#C6A15B', hanko: '#B83A32',
} as const;

export const ROAD = { lane: 2.4, width: 7.2 };
export const SPEED = { start: 8, per: 0.5 / 200, cap: 16 };
export const RUNNER = {
  height: 1.55, halfW: 0.32, tall: 1.42, halfD: 0.29,
  slideH: 0.6, slideHalfD: 0.45, slideTime: 0.72,
  laneTime: 0.2, jumpV: 9, gravity: 30, buffer: 0.12, coyote: 0.08,
  stepUp: 0.3,
};
export const CHASE = { steps: 2, immune: 1.25, recoverMetres: 120, rescueProtect: 2, rescueTime: 0.9, rescueSpeed: 0.35, stumbleTime: 0.55, stumbleSpeed: 0.62 };
export const LINK = { full: 20, claspTime: 1.3 };
export const POWER = { koi: 5, geta: 6, paw: 7, getaJump: 1.25, pawReach: 3, foilReach: 18, glideY: 3.5 };
export const SCORE = { coin: 10, card: 100, delivery: 500 };
export const PARTNER = { back: 1.7, /** steps out of the lead's line of sight when trailing, still inside the lane */ aside: 0.8, blend: 0.34, look: 1.7 };
export const PICKUP = { coin: 0.42, other: 0.55, height: 0.9 };
export const TRACK = {
  chunk: 30, district: 300, lap: 1200, ahead: 120, behind: 14,
  // seconds of open road between decisions, eased from the slowest to the fastest speed
  gapSlow: 1.95, gapFast: 1.5, minDecision: 1.4, minSight: 2,
  deliveryAt: 1190, // inside the clear shrine approach (1,170-1,200)
};
export const CAMERA = { back: 4.9, up: 2.75, ahead: 5, fov: 53, follow: 0.28 };
export const SWIPE = { px: 24, ms: 350 };
/** What each quality level draws. `near` is where distance models take over, `ahead` how far the street is drawn. */
export const DETAIL = {
  desktop: { pixelRatio: 1.5, near: 60, shadow: 60, ahead: 118, liteRunners: false },
  phone: { pixelRatio: 1.5, near: 28, shadow: 26, ahead: 106, liteRunners: true },
  low: { pixelRatio: 1, near: 20, shadow: 0, ahead: 88, liteRunners: true },
};
export const RENDER = { pixelRatio: 1.5, lowPixelRatio: 1, petals: 90, petalsLow: 24 };
export const speedAt = (s: number) => Math.min(SPEED.cap, SPEED.start + Math.max(0, s) * SPEED.per);
export const laneX = (l: number) => l * ROAD.lane;

export type DistrictId = 'shopping' | 'garden' | 'mountain' | 'shrine';
export interface District {
  id: DistrictId; name: string; jp: string;
  sky: [string, string, string]; mist: string; light: string; mid: string; shade: string; cloud: string;
  sun: { az: number; el: number; size: number; color: string }; stars: number; glow: number; lift: number; fog: [number, number];
  bend: number;
  /** weighted obstacle patterns, see world/generator.ts */
  mix: Record<string, number>;
  low: string[]; bar: string[];
  /** stretches kept free of hazards, in metres from the district start (garden bridges) */
  open?: [number, number][];
}
export const DISTRICTS: District[] = [
  { id: 'shopping', name: 'Shopping street', jp: '商店街',
    sky: ['#A97FCB', '#FFA68F', '#FFD688'], mist: '#FBC4B0', light: '#FFF6E4', mid: '#F8D2B8', shade: '#B48A9C', cloud: '#FFC3B4',
    sun: { az: -0.27, el: 0.125, size: 0.045, color: '#FFFBE6' }, stars: 0, glow: 0.7, lift: 0.1, fog: [36, 125], bend: 0,
    mix: { low: 5, bar: 2, wall: 2, truck: 2, float: 1.2, daruma: 1, traffic: 0.6 }, low: ['hurdle', 'hurdle', 'crates'], bar: ['noren'] },
  { id: 'garden', name: 'Zen garden', jp: '禅庭',
    sky: ['#8E8FC2', '#EDA6AE', '#FBD5B8'], mist: '#F1C4C2', light: '#FFF1E2', mid: '#E2BFBC', shade: '#96829F', cloud: '#FBD3CC',
    sun: { az: 0.34, el: 0.1, size: 0.06, color: '#FFE9C8' }, stars: 0, glow: 0.75, lift: 0.12, fog: [34, 125], bend: 0.35,
    mix: { low: 7, bar: 1.5, wall: 1, float: 1.2, daruma: 1.6 }, low: ['hurdle', 'crates', 'hurdle'], bar: ['banner', 'noren'], open: [[84, 112], [186, 214]] },
  { id: 'mountain', name: 'Mountain road', jp: '峠道',
    sky: ['#1A1D3C', '#3C3A68', '#83628C'], mist: '#6A5680', light: '#C6CBF2', mid: '#8B8DBE', shade: '#514F78', cloud: '#565080',
    sun: { az: 0.3, el: 0.2, size: 0.05, color: '#FBF7F3' }, stars: 1, glow: 1, lift: 0.42, fog: [34, 125], bend: 1,
    mix: { tuner: 5, traffic: 4, low: 2.5, bar: 1.5, truck: 2 }, low: ['hurdle', 'crates'], bar: ['banner'] },
  { id: 'shrine', name: 'Shrine steps', jp: '神社',
    sky: ['#24214A', '#5A4678', '#C58BA0'], mist: '#B287A4', light: '#E0DAF6', mid: '#A698C4', shade: '#625784', cloud: '#836A92',
    sun: { az: 0.0, el: 0.19, size: 0.15, color: '#FBF3E6' }, stars: 0.6, glow: 1, lift: 0.34, fog: [34, 125], bend: 0.25,
    mix: { bar: 4, low: 4, daruma: 3, float: 1.5, wall: 1.2 }, low: ['crates', 'hurdle'], bar: ['banner', 'noren'] },
];
export const districtAt = (s: number) => Math.floor(Math.max(0, s) / TRACK.district) % DISTRICTS.length;
export const lapOf = (s: number) => Math.floor(Math.max(0, s) / TRACK.lap);

export type LeadId = 'a' | 'b';
export const LEADS: Record<LeadId, { name: string; line: string }> = {
  a: { name: 'Runner A', line: 'Cap, cream hoodie, dark cargos' },
  b: { name: 'Runner B', line: 'Glasses, bomber, satchel' },
};
