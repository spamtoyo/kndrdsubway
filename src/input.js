// INPUT — keys, swipe and taps become five verbs: L R U D plus link / daruma / pause / any.
const KEYS = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'U', KeyW: 'U', ArrowDown: 'D', KeyS: 'D' };
export function bindInput(el, on) {
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const inBtn = e.target.closest?.('button,a,input,[tabindex="0"]');
    if (KEYS[e.code]) { if (on.playing()) { e.preventDefault(); if (!e.repeat) on.act(KEYS[e.code]); return; } }
    if (on.playing()) { if (e.code === 'KeyE' && !e.repeat) return on.link(); if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) on.daruma(); return; } }
    if (e.code === 'Escape' || e.code === 'KeyP') { if (on.escape()) { e.preventDefault(); return; } }
    if (e.repeat || ['Tab', 'Shift', 'Escape', 'CapsLock'].includes(e.key) || (inBtn && (e.key === 'Enter' || e.key === ' '))) return; on.any(e);
  });
  let s = null, lastTap = 0;
  el.addEventListener('pointerdown', e => { s = { x: e.clientX, y: e.clientY, id: e.pointerId, used: false }; });
  el.addEventListener('pointermove', e => { if (!s || s.used || e.pointerId !== s.id || !on.playing()) return; const dx = e.clientX - s.x, dy = e.clientY - s.y, th = 24; if (Math.max(Math.abs(dx), Math.abs(dy)) < th) return; on.act(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U')); s.used = true; });
  const up = e => { if (!s || e.pointerId !== s.id) return; const tap = !s.used && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 14; s = null; if (!tap) return; const now = performance.now(); if (on.playing()) { if (now - lastTap < 300) { on.daruma(); lastTap = 0; } else lastTap = now; } else on.any(e); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', () => { s = null; }); el.addEventListener('contextmenu', e => e.preventDefault());
}
