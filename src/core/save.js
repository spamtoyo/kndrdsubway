import { WALLET, YOU_BEST } from '../data/fixtures.js';
import { cardAt, CARD_REWARD } from '../data/missions.js';
import { UPGRADE_COST, DARUMA_REFILL, CREW, DARUMAS, CARDS } from '../data/catalog.js';
const KEY = 'kndrd.nakama-run.v1';
const freshStamp = n => ({ n, progress: cardAt(n).map(m => m.start || 0), done: cardAt(n).map(() => false) });
export const defaults = () => ({
  coins: WALLET.coins, omamori: WALLET.omamori, daruma: WALLET.daruma, best: YOU_BEST, multiplier: 1,
  crew: ['haru', 'kiko'], lead: 'haru', partner: 'kiko', darumas: ['classic'], darumaSkin: 'classic',
  upgrades: { koi: 0, geta: 0, paw: 0, foil: 0, daruma: 0 }, cards: {}, stamp: freshStamp(0), sound: true, seen: {}, runs: 0,
});
const num = (v, d, lo = 0) => Number.isFinite(v) && v >= lo ? Math.floor(v) : d;
// Reads whatever is stored and repairs anything missing or damaged, so an old or odd save can never break the game.
function repair(raw) {
  const d = defaults(); if (!raw || typeof raw !== 'object') return d;
  for (const k of ['coins', 'omamori', 'daruma', 'best', 'runs']) d[k] = num(raw[k], d[k]);
  d.multiplier = num(raw.multiplier, 1, 1);
  const own = (list, all, base) => [...new Set([...base, ...(Array.isArray(list) ? list : [])])].filter(id => all.some(x => x.id === id));
  d.crew = own(raw.crew, CREW, d.crew); d.darumas = own(raw.darumas, DARUMAS, d.darumas);
  if (d.crew.includes(raw.lead)) d.lead = raw.lead;
  if (d.crew.includes(raw.partner)) d.partner = raw.partner;
  if (d.lead === d.partner) { d.lead = 'haru'; d.partner = 'kiko'; }
  if (d.darumas.includes(raw.darumaSkin)) d.darumaSkin = raw.darumaSkin;
  for (const k in d.upgrades) d.upgrades[k] = Math.min(5, num(raw.upgrades?.[k], 0));
  for (const c of CARDS) { const n = num(raw.cards?.[c.id], 0); if (n) d.cards[c.id] = n; }
  if (raw.stamp && Number.isInteger(raw.stamp.n) && raw.stamp.n >= 0) {
    d.stamp = freshStamp(raw.stamp.n);
    d.stamp.progress = d.stamp.progress.map((p, i) => num(raw.stamp.progress?.[i], p));
    d.stamp.done = d.stamp.done.map((_, i) => raw.stamp.done?.[i] === true);
  }
  d.sound = raw.sound !== false;
  if (raw.seen && typeof raw.seen === 'object') for (const k in raw.seen) d.seen[k] = !!raw.seen[k];
  return d;
}
export class Save {
  constructor(store) { try { this.store = store || globalThis.localStorage; } catch { this.store = null; } this.data = this.read(); }
  read() { try { return repair(JSON.parse(this.store.getItem(KEY))); } catch { return defaults(); } }
  write() { try { this.store.setItem(KEY, JSON.stringify(this.data)); } catch { /* private mode: play on without saving */ } }
  spend(n) { if (this.data.coins < n) return false; this.data.coins -= n; return true; }
  buy(kind, id) {
    const d = this.data;
    if (kind === 'refill') { if (!this.spend(DARUMA_REFILL)) return false; d.daruma++; }
    else if (kind === 'upgrade') { const l = d.upgrades[id]; if (l >= 5 || !this.spend(UPGRADE_COST[l])) return false; d.upgrades[id]++; }
    else { const [all, list] = kind === 'crew' ? [CREW, d.crew] : [DARUMAS, d.darumas], it = all.find(x => x.id === id); if (!it || list.includes(id) || !this.spend(it.price)) return false; list.push(id); if (kind === 'daruma') d.darumaSkin = id; }
    this.write(); return true;
  }
  setRole(role, id) { const d = this.data, other = role === 'lead' ? 'partner' : 'lead'; if (!d.crew.includes(id)) return; if (d[other] === id) d[other] = d[role]; d[role] = id; this.write(); }
  addCard(id) { this.data.cards[id] = (this.data.cards[id] || 0) + 1; }
  unfoundCard(r = Math.random) { const left = CARDS.filter(c => !this.data.cards[c.id]); const pool = left.length ? left : CARDS; return pool[Math.floor(r() * pool.length)].id; }
  // Live progress for a mission, given the statistics of the run in hand.
  missionView(stats) {
    const st = this.data.stamp;
    return cardAt(st.n).map((m, i) => { const run = stats?.[m.stat] || 0; const v = m.scope === 'run' ? Math.max(st.progress[i], run) : st.progress[i] + run; return { ...m, value: Math.min(m.goal, Math.floor(v)), done: st.done[i] || v >= m.goal }; });
  }
  // Bank a finished run. Returns what changed, for the results screen.
  finishRun(stats) {
    const d = this.data, before = this.missionView(null), after = this.missionView(stats), out = { newBest: stats.score > d.best, stamped: after.map((m, i) => m.done && !d.stamp.done[i]), missions: after, before, full: false, rewardCard: null };
    d.coins += stats.coins; d.best = Math.max(d.best, stats.score); d.runs++;
    for (const c of stats.cardIds) this.addCard(c);
    // "in one run" goals show the best attempt so far
    after.forEach((m, i) => { d.stamp.progress[i] = m.value; d.stamp.done[i] = m.done; });
    if (d.stamp.done.every(Boolean)) {
      out.full = true; d.multiplier += CARD_REWARD.multiplier; d.omamori += CARD_REWARD.omamori; d.daruma += CARD_REWARD.daruma;
      out.rewardCard = this.unfoundCard(); this.addCard(out.rewardCard); out.multiplier = d.multiplier; out.cardNo = d.stamp.n + 1;
      d.stamp = freshStamp(d.stamp.n + 1);
    }
    this.write(); return out;
  }
}
