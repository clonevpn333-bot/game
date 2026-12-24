// One Last Wheel is a whole game of its own, packed into this page as text. It runs in a frame that fills the screen while the hub rests.
import { el } from '../../core/ui.js'; import { audio, music } from '../../core/audio.js'; import { input } from '../../core/input.js';
const unpack = () => { const s = document.getElementById('olw')?.textContent; return s && s.replaceAll('<\u0001', '<').replace('<html', '<html data-hub="1"'); };
export class LastWheel {
  constructor(app) {
    this.app = app; const html = unpack(); if (!html) { const t = el('<div class="toast">One Last Wheel is not packed into this copy.</div>'); app.ui.appendChild(t); setTimeout(() => t.remove(), 3500); setTimeout(() => app.home()); return; }
    this.shelf = 1; this.html = html; this.on = e => { if (e.source !== this.f?.contentWindow) return; if (e.data?.olw === 'home') this.app.home(); else if (e.data?.olw === 'again') this.open(); }; addEventListener('message', this.on);
    this.covers = true; music.stop?.(.4); audio.duck?.(true); input.playing = true; app.leaveHub(); app.stage.r.setSize(4, 4, false); this.open();
  }
  open() { this.f?.remove(); const f = this.f = document.createElement('iframe'); f.className = 'cartFrame'; f.title = 'One Last Wheel'; f.allow = 'gamepad *; fullscreen *; autoplay *; hid *'; f.srcdoc = this.html; f.onload = () => { f.focus(); f.contentWindow.focus(); }; document.body.appendChild(f); }
  frame() { } resize() { } nav() { }
  dispose() { if (!this.html) return; removeEventListener('message', this.on); this.f?.remove(); this.f = null; this.covers = false; audio.duck?.(false); input.playing = false; this.app.stage.resize(innerWidth, innerHeight); window.focus(); }
}
