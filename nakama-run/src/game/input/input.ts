// Keyboard, swipe and on-screen buttons become the same small set of actions. No held state, so nothing can stick on blur.
import { SWIPE } from '../config';
import type { Action } from '../sim/body';
export interface InputTarget { playing(): boolean; act(a: Exclude<Action, ''>): void; swap(): void; pause(): void; enter(): void; blur(): void }
const KEYS: Record<string, Exclude<Action, ''>> = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'U', KeyW: 'U', Space: 'U', ArrowDown: 'D', KeyS: 'D' };
/** Returns a function that removes every listener. */
export function bindInput(surface: HTMLElement, on: InputTarget): () => void {
  const off: (() => void)[] = [], add = <T extends EventTarget>(t: T, n: string, f: (e: never) => void, o?: AddEventListenerOptions) => { t.addEventListener(n, f as EventListener, o); off.push(() => t.removeEventListener(n, f as EventListener, o)); };
  add(window, 'keydown', (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const el = e.target as HTMLElement | null, control = !!el?.closest?.('button,input,select,label,a');
    if (e.code === 'Escape') { if (!e.repeat) on.pause(); e.preventDefault(); return; }
    if (e.code === 'Enter') { if (!control && !e.repeat) on.enter(); return; }
    if (!on.playing()) return; const a = KEYS[e.code]; if (a) { e.preventDefault(); if (!e.repeat) on.act(a); } else if (e.code === 'KeyC' && !e.repeat) on.swap();
  });
  add(window, 'blur', () => { start = null; on.blur(); }); add(document, 'visibilitychange', () => { if (document.hidden) { start = null; on.blur(); } });
  let start: { x: number; y: number; t: number; id: number } | null = null; // one action per gesture; buttons sit above the surface, so their touches never arrive here
  add(surface, 'pointerdown', (e: PointerEvent) => { if (!start) start = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId }; });
  add(surface, 'pointermove', (e: PointerEvent) => { if (!start || start.id !== e.pointerId) return; const dx = e.clientX - start.x, dy = e.clientY - start.y; if (e.timeStamp - start.t > SWIPE.ms) { start = { ...start, x: NaN }; return; } if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE.px || !Number.isFinite(dx)) return; start = { ...start, x: NaN }; if (on.playing()) on.act(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : dy > 0 ? 'D' : 'U'); });
  const end = (e: PointerEvent) => { if (start?.id === e.pointerId) start = null; }; add(window, 'pointerup', end); add(window, 'pointercancel', end); add(surface, 'contextmenu', (e: Event) => e.preventDefault());
  for (const n of ['touchmove', 'gesturestart']) add(surface, n, (e: Event) => { if (e.cancelable) e.preventDefault(); }, { passive: false }); // no rubber-banding or pinch on iOS
  return () => off.forEach((f) => f());
}
