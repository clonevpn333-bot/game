// Real DOM focus driven by arrows, stick or pointer. Spatial navigation picks the nearest control in that direction.
import { input } from './input.js'; import { audio } from './audio.js';
export const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const vis = e => e.offsetParent !== null && !e.disabled && getComputedStyle(e).visibility !== 'hidden';
export function navScope(root, { onBack, onKey, first, wrap = true, scroll } = {}) {
  const list = () => [...root.querySelectorAll('button,[data-f],input')].filter(vis), sound = () => audio.play('tick', { vol: .5 });
  const focus = e => { if (!e) return; e.focus({ preventScroll: true }); (e.closest('[data-scroll]') || scroll) && e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
  const off = input.onNav((n, ev) => {
    if (onKey?.(n, ev)) return true; const cur = root.contains(document.activeElement) ? document.activeElement : null; if (n === 'back') { if (onBack) { onBack(); return true; } return false; } if (n === 'ok') { if (cur) { if (cur.tagName === 'INPUT' && cur.type === 'text') { cur.blur(); return true; } audio.start(); cur.click(); } else focus(first?.() || list()[0]); return true; }
    if (!['up', 'down', 'left', 'right'].includes(n)) return false; if (!cur) { focus(first?.() || list()[0]); return true; } if (cur.adjust && (n === 'left' || n === 'right')) { cur.adjust(n === 'right' ? 1 : -1); sound(); return true; }
    const a = cur.getBoundingClientRect(), cx = a.left + a.width / 2, cy = a.top + a.height / 2; let best = null, bd = 1e9; for (const e of list()) { if (e === cur) continue; const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; let m, p; if (n === 'up' || n === 'down') { m = n === 'down' ? b.top + 2 - a.bottom + Math.min(a.height, b.height) * .5 : a.top + 2 - b.bottom + Math.min(a.height, b.height) * .5; if ((n === 'down' ? y - cy : cy - y) < 4 || m < 0) continue; p = Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right)) + Math.abs(x - cx) * .15; } else { m = n === 'right' ? x - cx : cx - x; if (m < 4) continue; p = Math.max(0, Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom)) * 3 + Math.abs(y - cy) * .5; if (Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom) > 30) p += 400; } const d = Math.max(0, m) + p * 2; if (d < bd) { bd = d; best = e; } } if (best) { focus(best); sound(); } return true;
  });
  const over = e => { const b = e.target.closest('button,[data-f]'); if (b && root.contains(b) && vis(b) && document.activeElement !== b && document.activeElement?.type !== 'text') b.focus({ preventScroll: true }); }; const mv = e => { if (e.movementX || e.movementY) over(e); }; root.addEventListener('pointermove', mv); const ck = () => { audio.start(); audio.play('blip', { vol: .6 }); }; root.addEventListener('click', ck, true);
  if (first !== null) requestAnimationFrame(() => { if (root.isConnected && !root.contains(document.activeElement)) focus(typeof first === 'function' ? first() : list()[0]); });
  return { focus, list, dispose() { off(); root.removeEventListener('pointermove', mv); root.removeEventListener('click', ck, true); } };
}
