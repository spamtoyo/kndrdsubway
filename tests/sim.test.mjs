// Plain Node checks: fairness of the generator, the autopilot through four districts, save repair, missions.
import assert from 'node:assert/strict';
import { Sim } from '../src/game/sim.js';
import { Track, posOf } from '../src/game/track.js';
import { Autopilot } from '../src/game/autopilot.js';
import { T, speedAt } from '../src/data/tuning.js';
import { Save, defaults } from '../src/core/save.js';
import { cardAt } from '../src/data/missions.js';

// 1. generator rule: never three lanes of tall blockers at once unless one has a plank up
let checked = 0;
for (let seed = 1; seed <= 200; seed++) {
  const t = new Track(seed); t.extend(6000);
  const tall = t.items.filter(i => i.k.cls === 'tall' && !i.k.moving), planks = t.items.filter(i => i.k.cls === 'plank');
  for (const a of tall) {
    const at = a.s + 0.01, lanes = new Set(tall.filter(b => b.s <= at && b.s + b.len >= at).map(b => b.lane)); checked++;
    if (lanes.size === 3) { const ok = [...lanes].some(l => { let s = at; for (;;) { const c = tall.find(b => b.lane === l && b.s <= s && b.s + b.len >= s - 2.5); if (!c) break; const p = planks.find(p => p.lane === l && Math.abs(p.s + p.len - c.s) < 0.1); if (p) return true; s = c.s - 0.05; } return false; }); assert(ok, `seed ${seed} at ${at}: three tall lanes, no plank`); }
  }
}
console.log(`ok  fairness: ${checked} tall blockers on 200 seeds`);

// 2. autopilot
const target = T.district.length * 4 + 100, seeds = Array.from({ length: +process.env.SEEDS || 12 }, (_, i) => i + 1); let through = 0, worst = 0;
for (const seed of seeds) {
  const sim = new Sim({ seed, daruma: 0 }), ai = new Autopilot(); let t0 = performance.now(), n = 0, c = {};
  while (sim.phase === 'run' && sim.b.s < 6000) { sim.step(ai.act(sim)); n++; for (const e of sim.drain()) { c[e.t] = (c[e.t] || 0) + 1; if (e.t === 'down') c.why = e.why + ':' + e.it.kind; } }
  const ms = (performance.now() - t0) / n; worst = Math.max(worst, ms); if (sim.b.s >= target) through++;
  console.log(`    seed ${seed}: ${sim.b.s | 0} m, score ${sim.stats.score}, coins ${sim.stats.coins}, links ${sim.stats.links}, near ${sim.stats.nearMiss}, glides ${sim.stats.glides}, stumbles ${c.stumble || 0}, ${c.why || 'still running'}, ${ms.toFixed(2)} ms/tick`);
}
assert(through >= 5, `autopilot cleared four districts on only ${through} seeds`);
console.log(`ok  autopilot: ${through}/${seeds.length} seeds through all four districts`);

// 3. same seed, same run
const play = () => { const s = new Sim({ seed: 5 }), a = new Autopilot(); for (let i = 0; i < 1800; i++) s.step(a.act(s)); return JSON.stringify([s.b, s.stats]); };
assert.equal(play(), play()); console.log('ok  deterministic');

// 4. saving
const mem = () => { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; };
let st = mem(), sv = new Save(st); assert.equal(sv.data.coins, 3840);
assert(sv.buy('upgrade', 'koi') && sv.buy('refill') && !sv.buy('crew', 'yuzu')); assert.equal(sv.data.coins, 3240);
const res = sv.finishRun({ score: 20000, coins: 50, links: 3, glides: 1, cardIds: [4] });
assert(res.full && res.newBest && res.stamped.every(Boolean)); assert.equal(sv.data.multiplier, 2);
assert.deepEqual(new Save(st).data, sv.data);
for (const bad of ['{', 'null', '{"coins":"x","upgrades":3,"stamp":{"n":-4},"crew":["ghost"],"lead":"ghost"}']) { const s = mem(); s.setItem('kndrd.nakama-run.v1', bad); assert.deepEqual(new Save(s).data, defaults()); }
assert.equal(new Save({ getItem() { throw 1; }, setItem() { throw 1; } }).data.coins, 3840);
for (let i = 0; i < 40; i++) assert.equal(cardAt(i).length, 3);
console.log('ok  save, shop, missions');
