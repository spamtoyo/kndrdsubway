// The only things kept between visits: best score, lead and settings. The game plays on if storage is unavailable.
import type { LeadId } from './config';
export interface Saved { best: number; lead: LeadId; muted: boolean; reduced: boolean | null; quality: 'high' | 'low'; pads: boolean; runs: number }
const KEY = 'kndrd.nakama-run.first-playable', BASE: Saved = { best: 0, lead: 'a', muted: false, reduced: null, quality: 'high', pads: false, runs: 0 };
export function load(): Saved { try { const r = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<Saved>; const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0); return { best: n(r.best), runs: n(r.runs), lead: r.lead === 'b' ? 'b' : 'a', muted: r.muted === true, reduced: typeof r.reduced === 'boolean' ? r.reduced : null, quality: r.quality === 'low' ? 'low' : 'high', pads: r.pads === true }; } catch { return { ...BASE }; } }
export function save(s: Saved) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ } }
